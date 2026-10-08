ALTER TABLE public.listings DROP CONSTRAINT IF EXISTS listings_refund_status_check;
ALTER TABLE public.listings ADD CONSTRAINT listings_refund_status_check
  CHECK (refund_status IN ('none','refund_pending','requested','processing','refunded','failed'));

CREATE TABLE public.listing_refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL,
  listing_type text NOT NULL,
  listing_title text NOT NULL,
  original_fee integer NOT NULL,
  original_payment_proof text,
  original_payment_date timestamptz,
  rejected_at timestamptz,
  rejection_reason text,
  amount integer NOT NULL,
  bank text NOT NULL,
  account_name text NOT NULL,
  account_number text NOT NULL,
  user_note text,
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','processing','refunded','failed')),
  reference text,
  admin_notes text,
  processed_at timestamptz,
  processed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX listing_refunds_one_active ON public.listing_refunds(listing_id) WHERE status IN ('requested','processing','refunded');
CREATE INDEX listing_refunds_user_idx ON public.listing_refunds(user_id, created_at DESC);

GRANT SELECT ON public.listing_refunds TO authenticated;
GRANT ALL ON public.listing_refunds TO service_role;
ALTER TABLE public.listing_refunds ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own refunds" ON public.listing_refunds FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins see all refunds" ON public.listing_refunds FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- Owners cannot self-approve or change moderation/payment fields; only RPCs (flag) or admins may.
CREATE OR REPLACE FUNCTION public.protect_listing_admin_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin')
     AND coalesce(current_setting('campuslink.listing_rpc', true), '') <> '1' THEN
    NEW.refund_status := OLD.refund_status; NEW.refund_amount := OLD.refund_amount;
    NEW.refund_reference := OLD.refund_reference; NEW.refund_notes := OLD.refund_notes;
    NEW.refund_date := OLD.refund_date; NEW.refund_by := OLD.refund_by;
    NEW.refund_initiated_at := OLD.refund_initiated_at;
    NEW.rejected_by := OLD.rejected_by;
    NEW.status := OLD.status;
    NEW.rejection_reason := OLD.rejection_reason;
    NEW.activated_at := OLD.activated_at;
    NEW.expires_at := OLD.expires_at;
    NEW.payment_approved_at := CASE WHEN NEW.payment_approved_at IS NULL THEN NULL ELSE OLD.payment_approved_at END;
    IF NEW.payment_status IS DISTINCT FROM OLD.payment_status AND NEW.payment_status <> 'pending_review' THEN
      NEW.payment_status := OLD.payment_status;
    END IF;
  END IF;
  RETURN NEW;
END; $$;

CREATE OR REPLACE FUNCTION public.resubmit_listing(_listing_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l public.listings;
BEGIN
  SELECT * INTO l FROM public.listings WHERE id = _listing_id FOR UPDATE;
  IF l.id IS NULL OR l.user_id <> auth.uid() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF l.status <> 'rejected' THEN RAISE EXCEPTION 'Only rejected listings can be resubmitted'; END IF;
  IF l.refund_status IN ('requested','processing','refunded','refund_pending') THEN
    RAISE EXCEPTION 'This listing fee has been refunded or a refund is in progress';
  END IF;
  IF l.payment_proof_path IS NULL THEN RAISE EXCEPTION 'No listing payment found'; END IF;
  PERFORM set_config('campuslink.listing_rpc', '1', true);
  UPDATE public.listings SET status = 'pending', payment_status = 'pending_review',
    rejection_reason = NULL, payment_submitted_at = now()
  WHERE id = _listing_id;
  PERFORM set_config('campuslink.listing_rpc', '', true);
  INSERT INTO public.notifications(user_id, type, title, body, link)
  VALUES (l.user_id, 'listing_moderation', 'Your Listing Has Been Resubmitted',
    'Your corrected listing "' || l.title || '" has been submitted and is awaiting Admin review. You were not charged again.', '/my-listings');
END; $$;

CREATE OR REPLACE FUNCTION public.request_listing_refund(_listing_id uuid, _bank text, _account_name text, _account_number text, _note text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l public.listings; _id uuid;
BEGIN
  SELECT * INTO l FROM public.listings WHERE id = _listing_id FOR UPDATE;
  IF l.id IS NULL OR l.user_id <> auth.uid() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF l.status <> 'rejected' THEN RAISE EXCEPTION 'Only rejected listings can be refunded'; END IF;
  IF l.payment_proof_path IS NULL THEN RAISE EXCEPTION 'No listing payment found'; END IF;
  IF EXISTS (SELECT 1 FROM public.listing_refunds WHERE listing_id = _listing_id AND status IN ('requested','processing','refunded')) THEN
    RAISE EXCEPTION 'A refund already exists for this listing';
  END IF;
  IF coalesce(btrim(_bank),'') = '' OR coalesce(btrim(_account_name),'') = '' OR btrim(coalesce(_account_number,'')) !~ '^[0-9]{10}$' THEN
    RAISE EXCEPTION 'Invalid bank details';
  END IF;
  INSERT INTO public.listing_refunds(listing_id, user_id, listing_type, listing_title, original_fee, original_payment_proof,
    original_payment_date, rejected_at, rejection_reason, amount, bank, account_name, account_number, user_note)
  VALUES (l.id, l.user_id, l.type, l.title, l.listing_fee, l.payment_proof_path, coalesce(l.payment_approved_at, l.payment_submitted_at),
    l.rejected_at, l.rejection_reason, l.listing_fee, btrim(_bank), btrim(_account_name), btrim(_account_number), nullif(btrim(coalesce(_note,'')),''))
  RETURNING id INTO _id;
  PERFORM set_config('campuslink.listing_rpc', '1', true);
  UPDATE public.listings SET refund_status = 'requested', refund_amount = l.listing_fee, refund_initiated_at = now() WHERE id = l.id;
  PERFORM set_config('campuslink.listing_rpc', '', true);
  INSERT INTO public.notifications(user_id, type, title, body, link)
  VALUES (l.user_id, 'listing_refund', 'Refund Request Received',
    'Your refund request for the rejected listing "' || l.title || '" has been received and is awaiting processing. The refund will be sent to the bank account you provided, not your CampusLink wallet.', '/my-listings');
  RETURN _id;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_update_listing_refund(_refund_id uuid, _status text, _reference text, _notes text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.listing_refunds; _body text; _title text;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO r FROM public.listing_refunds WHERE id = _refund_id FOR UPDATE;
  IF r.id IS NULL THEN RAISE EXCEPTION 'Refund not found'; END IF;
  IF r.status IN ('refunded','failed') THEN RAISE EXCEPTION 'Refund already finalised'; END IF;
  IF _status NOT IN ('processing','refunded','failed') THEN RAISE EXCEPTION 'Invalid status'; END IF;
  IF _status = 'refunded' AND coalesce(btrim(_reference),'') = '' THEN RAISE EXCEPTION 'Transfer reference required'; END IF;

  UPDATE public.listing_refunds SET status = _status,
    reference = coalesce(nullif(btrim(coalesce(_reference,'')),''), reference),
    admin_notes = coalesce(nullif(btrim(coalesce(_notes,'')),''), admin_notes),
    processed_at = CASE WHEN _status IN ('refunded','failed') THEN now() ELSE processed_at END,
    processed_by = auth.uid(), updated_at = now()
  WHERE id = r.id;

  UPDATE public.listings SET refund_status = _status,
    refund_reference = CASE WHEN _status = 'refunded' THEN btrim(_reference) ELSE refund_reference END,
    refund_date = CASE WHEN _status = 'refunded' THEN now() ELSE refund_date END,
    refund_by = auth.uid(), refund_notes = coalesce(nullif(btrim(coalesce(_notes,'')),''), refund_notes)
  WHERE id = r.listing_id;

  IF _status = 'processing' THEN
    _title := 'Your Refund Is Being Processed';
    _body := 'Your listing refund for "' || r.listing_title || '" is currently being processed.';
  ELSIF _status = 'refunded' THEN
    _title := 'Your Listing Refund Has Been Processed';
    _body := 'Your ₦' || to_char(r.amount, 'FM999,999,999') || ' refund for your rejected ' ||
      CASE WHEN r.listing_type = 'roommate' THEN 'Roommate' ELSE 'Accommodation' END ||
      ' listing has been processed and sent to the bank account details you provided. Please check your bank account to confirm that the refund has been received.';
  ELSE
    _title := 'Refund Issue';
    _body := 'There was a problem with your refund for "' || r.listing_title || '".' ||
      coalesce(' Note: ' || nullif(btrim(coalesce(_notes,'')),''), '') || ' You may submit a new refund request with corrected bank details.';
  END IF;
  INSERT INTO public.notifications(user_id, type, title, body, link) VALUES (r.user_id, 'listing_refund', _title, _body, '/my-listings');
END; $$;

REVOKE EXECUTE ON FUNCTION public.resubmit_listing(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.request_listing_refund(uuid,text,text,text,text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_update_listing_refund(uuid,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.resubmit_listing(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.request_listing_refund(uuid,text,text,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_listing_refund(uuid,text,text,text) TO authenticated;