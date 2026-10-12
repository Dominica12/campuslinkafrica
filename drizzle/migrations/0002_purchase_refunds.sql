ALTER TABLE public.purchases
  ADD COLUMN IF NOT EXISTS payment_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_duplicate boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS rejection_category text,
  ADD COLUMN IF NOT EXISTS refund_status text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS refund_reason text,
  ADD COLUMN IF NOT EXISTS refund_date timestamptz,
  ADD COLUMN IF NOT EXISTS access_revoked boolean NOT NULL DEFAULT false;

UPDATE public.purchases SET payment_verified = true WHERE status IN ('approved','completed');

ALTER TABLE public.purchases ADD CONSTRAINT purchases_refund_status_check
  CHECK (refund_status IN ('none','eligible','requested','under_review','approved','processing','refunded','failed','rejected'));

CREATE TABLE public.purchase_refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_id uuid REFERENCES public.purchases(id) ON DELETE SET NULL,
  user_id uuid NOT NULL,
  item_type text NOT NULL,
  item_title text NOT NULL,
  seller_name text NOT NULL DEFAULT '',
  original_amount integer NOT NULL,
  payment_date timestamptz,
  receipt_date timestamptz,
  is_duplicate boolean NOT NULL DEFAULT false,
  reason text,
  amount integer NOT NULL,
  bank text NOT NULL,
  account_name text NOT NULL,
  account_number text NOT NULL,
  user_note text,
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','under_review','approved','processing','refunded','failed','rejected')),
  reference text,
  admin_notes text,
  processed_at timestamptz,
  processed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.purchase_refunds TO authenticated;
GRANT ALL ON public.purchase_refunds TO service_role;
ALTER TABLE public.purchase_refunds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners view own purchase refunds" ON public.purchase_refunds FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins view purchase refunds" ON public.purchase_refunds FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Admin rejects a receipt; records whether money was actually received
CREATE OR REPLACE FUNCTION public.admin_reject_purchase(_purchase_id uuid, _category text, _reason text, _payment_received boolean, _duplicate boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.purchases; _r text; _body text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO p FROM public.purchases WHERE id = _purchase_id FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Purchase not found'; END IF;
  IF p.status <> 'pending' THEN RAISE EXCEPTION 'Only pending payments can be rejected'; END IF;
  IF coalesce(btrim(_category),'') = '' THEN RAISE EXCEPTION 'Rejection reason required'; END IF;
  _r := btrim(_category) || coalesce(': ' || nullif(btrim(coalesce(_reason,'')),''), '');
  UPDATE public.purchases SET status = 'rejected', rejected_reason = _r, rejection_category = btrim(_category),
    payment_verified = coalesce(_payment_received,false), is_duplicate = coalesce(_duplicate,false),
    refund_status = CASE WHEN coalesce(_payment_received,false) THEN 'eligible' ELSE 'none' END,
    refund_reason = CASE WHEN coalesce(_payment_received,false) THEN _r ELSE NULL END
  WHERE id = p.id;
  _body := 'Your payment receipt for ' || p.pq_course || ' could not be approved. Reason: ' || _r || '.';
  IF coalesce(_payment_received,false) THEN
    _body := _body || ' We confirmed your payment was received, so you can request a refund to your bank account from My Purchases.';
  END IF;
  INSERT INTO public.notifications(user_id,type,title,body,link) VALUES (p.user_id,'purchase_refund','Payment Receipt Rejected',_body,'/my-purchases');
END; $$;

-- Admin marks a verified payment as refundable (content unavailable, cannot fulfil, etc.)
CREATE OR REPLACE FUNCTION public.admin_flag_purchase_refund(_purchase_id uuid, _reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.purchases;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO p FROM public.purchases WHERE id = _purchase_id FOR UPDATE;
  IF p.id IS NULL THEN RAISE EXCEPTION 'Purchase not found'; END IF;
  IF coalesce(btrim(_reason),'') = '' THEN RAISE EXCEPTION 'Reason required'; END IF;
  IF p.refund_status NOT IN ('none','failed','rejected') THEN RAISE EXCEPTION 'A refund is already in progress or completed'; END IF;
  UPDATE public.purchases SET refund_status = 'eligible', refund_reason = btrim(_reason), payment_verified = true WHERE id = p.id;
  INSERT INTO public.notifications(user_id,type,title,body,link) VALUES (p.user_id,'purchase_refund','Refund Available',
    'Your payment of ₦' || to_char(p.price,'FM999,999,999') || ' for ' || p.pq_course || ' is eligible for a refund. Reason: ' || btrim(_reason) || '. Open My Purchases and tap Request Refund to provide your bank details.','/my-purchases');
END; $$;

CREATE OR REPLACE FUNCTION public.request_purchase_refund(_purchase_id uuid, _bank text, _account_name text, _account_number text, _note text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.purchases; _id uuid; _seller text;
BEGIN
  SELECT * INTO p FROM public.purchases WHERE id = _purchase_id FOR UPDATE;
  IF p.id IS NULL OR p.user_id <> auth.uid() THEN RAISE EXCEPTION 'Purchase not found'; END IF;
  IF NOT p.payment_verified OR p.refund_status NOT IN ('eligible','failed') THEN RAISE EXCEPTION 'This payment is not eligible for a refund'; END IF;
  IF coalesce(btrim(_bank),'') = '' OR coalesce(btrim(_account_name),'') = '' THEN RAISE EXCEPTION 'Bank details required'; END IF;
  IF btrim(coalesce(_account_number,'')) !~ '^[0-9]{10}$' THEN RAISE EXCEPTION 'Account number must be 10 digits'; END IF;
  _seller := p.uploader_name;
  INSERT INTO public.purchase_refunds(purchase_id,user_id,item_type,item_title,seller_name,original_amount,payment_date,receipt_date,is_duplicate,reason,amount,bank,account_name,account_number,user_note)
  VALUES (p.id,p.user_id,p.item_type,p.pq_course,coalesce(_seller,''),p.price,coalesce(p.approved_at,p.created_at),p.created_at,p.is_duplicate,p.refund_reason,p.price,
    btrim(_bank),btrim(_account_name),btrim(_account_number),nullif(btrim(coalesce(_note,'')),''))
  RETURNING id INTO _id;
  UPDATE public.purchases SET refund_status = 'requested' WHERE id = p.id;
  INSERT INTO public.notifications(user_id,type,title,body,link) VALUES (p.user_id,'purchase_refund','Refund Request Received',
    'Your refund request for ' || p.pq_course || ' has been received and is awaiting review.','/my-purchases');
  RETURN _id;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_update_purchase_refund(_refund_id uuid, _status text, _reference text, _notes text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.purchase_refunds; p public.purchases; _title text; _body text; _revoke boolean;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO r FROM public.purchase_refunds WHERE id = _refund_id FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'Refund not found'; END IF;
  IF r.status IN ('refunded','failed','rejected') THEN RAISE EXCEPTION 'Refund already finalised'; END IF;
  IF _status NOT IN ('under_review','approved','processing','refunded','failed','rejected') THEN RAISE EXCEPTION 'Invalid status'; END IF;
  IF _status = 'refunded' AND coalesce(btrim(_reference),'') = '' THEN RAISE EXCEPTION 'Transfer reference required'; END IF;

  UPDATE public.purchase_refunds SET status = _status,
    reference = coalesce(nullif(btrim(coalesce(_reference,'')),''), reference),
    admin_notes = coalesce(nullif(btrim(coalesce(_notes,'')),''), admin_notes),
    processed_at = CASE WHEN _status IN ('refunded','failed','rejected') THEN now() ELSE processed_at END,
    processed_by = auth.uid(), updated_at = now()
  WHERE id = r.id;

  SELECT * INTO p FROM public.purchases WHERE id = r.purchase_id FOR UPDATE;
  IF p.id IS NOT NULL THEN
    _revoke := _status = 'refunded' AND NOT p.is_duplicate AND p.status IN ('approved','completed');
    UPDATE public.purchases SET refund_status = _status,
      refund_date = CASE WHEN _status = 'refunded' THEN now() ELSE refund_date END,
      access_revoked = access_revoked OR _revoke
    WHERE id = p.id;
    IF _revoke THEN
      -- reverse the seller's earning for this specific sale
      UPDATE public.transactions SET status = 'failed', item = item || ' (refunded)' WHERE txn_ref = 'sale:' || p.id::text AND status <> 'failed';
    END IF;
  END IF;

  IF _status IN ('under_review','approved') THEN
    _title := 'Refund Under Review'; _body := 'Your refund request for ' || r.item_title || ' is being reviewed.';
  ELSIF _status = 'processing' THEN
    _title := 'Refund Being Processed'; _body := 'Your refund for ' || r.item_title || ' is being processed.';
  ELSIF _status = 'refunded' THEN
    _title := 'Payment Refund Processed';
    _body := 'Your ₦' || to_char(r.amount,'FM999,999,999') || ' refund for ' || r.item_title || ' has been processed and sent to the bank account details you provided. Please check your bank account to confirm that the refund has been received.';
  ELSIF _status = 'rejected' THEN
    _title := 'Refund Request Declined'; _body := 'Your refund request for ' || r.item_title || ' was declined.' || coalesce(' Note: ' || nullif(btrim(coalesce(_notes,'')),''), '');
  ELSE
    _title := 'Refund Issue'; _body := 'There was a problem sending your refund for ' || r.item_title || '.' || coalesce(' Note: ' || nullif(btrim(coalesce(_notes,'')),''), '') || ' You may submit a new request with corrected bank details.';
  END IF;
  INSERT INTO public.notifications(user_id,type,title,body,link) VALUES (r.user_id,'purchase_refund',_title,_body,'/my-purchases');
END; $$;

REVOKE ALL ON FUNCTION public.admin_reject_purchase(uuid,text,text,boolean,boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_flag_purchase_refund(uuid,text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.request_purchase_refund(uuid,text,text,text,text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_update_purchase_refund(uuid,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_reject_purchase(uuid,text,text,boolean,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_flag_purchase_refund(uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.request_purchase_refund(uuid,text,text,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_purchase_refund(uuid,text,text,text) TO authenticated;

-- Refunded sales no longer count as seller earnings; balance never goes negative
CREATE OR REPLACE FUNCTION public.wallet_summary_for(_target_user_id uuid)
 RETURNS TABLE(total_earnings numeric, total_withdrawn numeric, pending_withdrawals numeric, available_balance numeric)
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  _caller uuid := auth.uid();
  _pq_earn numeric := 0;
  _mat_earn numeric := 0;
  _paid numeric := 0;
  _pending numeric := 0;
BEGIN
  IF _caller IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _target_user_id IS NULL THEN RAISE EXCEPTION 'Invalid user'; END IF;
  IF _target_user_id <> _caller AND NOT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _caller AND role = 'admin'::public.app_role
  ) THEN RAISE EXCEPTION 'Not authorized'; END IF;

  SELECT coalesce(sum(round(p.price::numeric * 0.8)), 0) INTO _pq_earn
  FROM public.purchases p JOIN public.past_questions pq ON pq.id = p.pq_id
  WHERE pq.user_id = _target_user_id AND p.item_type = 'past_question'
    AND p.status IN ('approved','completed') AND p.refund_status <> 'refunded';

  SELECT coalesce(sum(round(p.price::numeric * 0.65)), 0) INTO _mat_earn
  FROM public.purchases p JOIN public.materials m ON m.id = p.material_id
  WHERE m.user_id = _target_user_id AND p.item_type = 'material'
    AND p.status IN ('approved','completed') AND p.refund_status <> 'refunded';

  SELECT coalesce(sum(amount), 0) INTO _paid FROM public.withdrawals WHERE user_id = _target_user_id AND status = 'paid';
  SELECT coalesce(sum(amount), 0) INTO _pending FROM public.withdrawals WHERE user_id = _target_user_id AND status IN ('pending','approved');

  total_earnings := _pq_earn + _mat_earn;
  total_withdrawn := _paid;
  pending_withdrawals := _pending;
  available_balance := greatest(0, (_pq_earn + _mat_earn) - _paid);
  RETURN NEXT;
END;
$function$;