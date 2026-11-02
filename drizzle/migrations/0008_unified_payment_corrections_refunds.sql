ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS payment_reference text, ADD COLUMN IF NOT EXISTS receipt_submitted_at timestamptz, ADD COLUMN IF NOT EXISTS refund_eligibility_reason text;
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS payment_reference text, ADD COLUMN IF NOT EXISTS payment_verified boolean NOT NULL DEFAULT false, ADD COLUMN IF NOT EXISTS refund_eligibility_reason text;
ALTER TABLE public.exam_orders ADD COLUMN IF NOT EXISTS refund_status text NOT NULL DEFAULT 'none', ADD COLUMN IF NOT EXISTS refund_eligibility_reason text;
ALTER TABLE public.purchase_refunds ADD COLUMN IF NOT EXISTS exam_order_id uuid REFERENCES public.exam_orders(id) ON DELETE SET NULL, ADD COLUMN IF NOT EXISTS student_reason text;
ALTER TABLE public.listing_refunds ADD COLUMN IF NOT EXISTS student_reason text;
ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS refund_amount numeric NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS refund_reference text, ADD COLUMN IF NOT EXISTS refunded_at timestamptz;
ALTER TABLE public.listing_refunds DROP CONSTRAINT listing_refunds_status_check;
ALTER TABLE public.listing_refunds ADD CONSTRAINT listing_refunds_status_check CHECK (status IN ('requested','under_review','approved','processing','refunded','failed','rejected'));
ALTER TABLE public.listings DROP CONSTRAINT listings_refund_status_check;
ALTER TABLE public.listings ADD CONSTRAINT listings_refund_status_check CHECK (refund_status IN ('none','eligible','refund_pending','requested','under_review','approved','processing','refunded','failed','rejected'));
CREATE TABLE public.payment_audit_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), payment_kind text NOT NULL CHECK(payment_kind IN ('listing','purchase','exam')), payment_id uuid NOT NULL, user_id uuid NOT NULL, actor uuid, event text NOT NULL, details jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.payment_audit_events TO authenticated;
GRANT ALL ON public.payment_audit_events TO service_role;
ALTER TABLE public.payment_audit_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner and admin read payment history" ON public.payment_audit_events FOR SELECT TO authenticated USING(user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE INDEX payment_audit_payment_idx ON public.payment_audit_events(payment_kind,payment_id,created_at);
CREATE OR REPLACE FUNCTION public.payment_verified_for(_kind text, _id uuid) RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE ok boolean; BEGIN
IF auth.uid() IS NULL THEN RETURN false; END IF;
IF _kind='purchase' THEN SELECT payment_verified OR status IN ('approved','completed') INTO ok FROM public.purchases WHERE id=_id AND (user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
ELSIF _kind='listing' THEN SELECT payment_verified OR payment_approved_at IS NOT NULL INTO ok FROM public.listings WHERE id=_id AND (user_id=auth.uid() OR public.has_role(auth.uid(),'admin'));
ELSIF _kind='exam' THEN SELECT confirmed_at IS NOT NULL AND payment_status NOT IN ('awaiting_payment','receipt_submitted','rejected','cancelled') INTO ok FROM public.exam_orders WHERE id=_id AND (user_id=auth.uid() OR public.has_role(auth.uid(),'admin')); END IF;
RETURN coalesce(ok,false); END; $$;
CREATE OR REPLACE FUNCTION public.guard_payment_fields() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE admin boolean := public.has_role(auth.uid(),'admin'); internal boolean := coalesce(current_setting('campuslink.payment_rpc',true),'')='1';
BEGIN
IF TG_TABLE_NAME='purchases' THEN
IF TG_OP='INSERT' AND auth.uid() IS NOT NULL AND NOT admin THEN
NEW.payment_verified:=false; NEW.refund_status:='none'; NEW.refund_reason:=NULL; NEW.refund_eligibility_reason:=NULL; NEW.refund_date:=NULL; NEW.access_revoked:=false; NEW.is_duplicate:=false; NEW.approved_at:=NULL; NEW.download_token:=NULL;
ELSIF TG_OP='UPDATE' THEN
IF NOT admin AND NOT internal AND auth.uid() IS NOT NULL THEN RAISE EXCEPTION 'Use the payment correction action'; END IF;
IF NEW.refund_status IS DISTINCT FROM OLD.refund_status AND NOT internal THEN RAISE EXCEPTION 'Use refund management'; END IF;
IF NEW.status IN ('approved','completed') AND OLD.status NOT IN ('approved','completed') THEN
IF OLD.refund_status IN ('requested','under_review','approved','processing','refunded') THEN RAISE EXCEPTION 'Refund in progress or completed'; END IF;
NEW.payment_verified:=true;
END IF;
END IF;
ELSIF TG_TABLE_NAME='listings' THEN
IF TG_OP='INSERT' AND auth.uid() IS NOT NULL AND NOT admin THEN
NEW.payment_verified:=false; NEW.refund_eligibility_reason:=NULL; NEW.refund_status:='none'; NEW.payment_approved_at:=NULL; NEW.status:='pending'; NEW.activated_at:=NULL; NEW.expires_at:=NULL;
ELSIF TG_OP='UPDATE' THEN
IF NEW.refund_status IS DISTINCT FROM OLD.refund_status AND NOT internal AND coalesce(current_setting('campuslink.listing_rpc',true),'')<>'1' THEN RAISE EXCEPTION 'Use refund management'; END IF;
IF NOT admin AND NOT internal THEN NEW.payment_verified:=OLD.payment_verified; NEW.refund_eligibility_reason:=OLD.refund_eligibility_reason; NEW.payment_reference:=OLD.payment_reference; END IF;
IF NEW.payment_proof_path IS DISTINCT FROM OLD.payment_proof_path AND NOT internal THEN
IF OLD.refund_status IN ('requested','under_review','approved','processing','refunded','refund_pending') THEN RAISE EXCEPTION 'Refund in progress or completed'; END IF;
IF OLD.payment_verified OR OLD.payment_approved_at IS NOT NULL THEN
IF OLD.expires_at IS NULL OR OLD.expires_at > now()+interval '3 days' THEN RAISE EXCEPTION 'Verified receipt cannot be replaced'; END IF;
NEW.payment_verified:=false; NEW.refund_eligibility_reason:=NULL;
END IF;
END IF;
IF NEW.status='approved' AND OLD.status<>'approved' AND OLD.refund_status IN ('requested','under_review','approved','processing','refunded','refund_pending') THEN RAISE EXCEPTION 'Refund in progress or completed'; END IF;
IF NEW.payment_status='approved' AND OLD.payment_status<>'approved' THEN
IF OLD.refund_status IN ('requested','under_review','approved','processing','refunded','refund_pending') THEN RAISE EXCEPTION 'Refund in progress or completed'; END IF;
NEW.payment_verified:=true;
END IF;
END IF;
END IF;
RETURN NEW; END; $$;
CREATE TRIGGER z_guard_purchase_payment BEFORE INSERT OR UPDATE ON public.purchases FOR EACH ROW EXECUTE FUNCTION public.guard_payment_fields();
CREATE TRIGGER z_guard_listing_payment BEFORE INSERT OR UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.guard_payment_fields();
CREATE OR REPLACE FUNCTION public.audit_payment_changes() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE k text; oldrow jsonb := '{}'::jsonb; newrow jsonb:=to_jsonb(NEW); prior text; current_path text; uid uuid; link text;
BEGIN
k:=CASE TG_TABLE_NAME WHEN 'purchases' THEN 'purchase' WHEN 'listings' THEN 'listing' ELSE 'exam' END;
uid:=NEW.user_id; link:=CASE k WHEN 'purchase' THEN '/my-purchases' WHEN 'listing' THEN '/my-listings' ELSE '/exam-orders' END;
IF TG_OP='UPDATE' THEN oldrow:=to_jsonb(OLD); END IF;
prior:=CASE k WHEN 'purchase' THEN oldrow->>'proof_path' WHEN 'listing' THEN oldrow->>'payment_proof_path' ELSE oldrow->>'receipt_path' END;
current_path:=CASE k WHEN 'purchase' THEN newrow->>'proof_path' WHEN 'listing' THEN newrow->>'payment_proof_path' ELSE newrow->>'receipt_path' END;
IF current_path IS DISTINCT FROM prior AND current_path IS NOT NULL THEN
INSERT INTO public.payment_audit_events(payment_kind,payment_id,user_id,actor,event,details) VALUES(k,NEW.id,uid,auth.uid(),CASE WHEN prior IS NULL THEN 'receipt_submitted' ELSE 'receipt_replaced' END,jsonb_build_object('previous_receipt',prior,'receipt_path',current_path,'previous_reference',oldrow->>'payment_reference','reference',newrow->>'payment_reference','previous_submitted_at',coalesce(oldrow->>'receipt_submitted_at',oldrow->>'payment_submitted_at',oldrow->>'receipt_uploaded_at',oldrow->>'created_at')));
IF TG_OP='UPDATE' THEN
INSERT INTO public.notifications(user_id,type,title,body,link) SELECT user_id,'payment_correction','Receipt submitted for verification','A receipt was submitted for an existing '||k||' payment. Review its payment history.',CASE k WHEN 'purchase' THEN '/admin/payments' WHEN 'listing' THEN '/admin/listing-payments' ELSE '/admin/exam-orders' END FROM public.user_roles WHERE role='admin';
END IF;
END IF;
IF TG_OP='UPDATE' AND (newrow->>'payment_status' IS DISTINCT FROM oldrow->>'payment_status' OR (k='purchase' AND newrow->>'status' IS DISTINCT FROM oldrow->>'status')) THEN
INSERT INTO public.payment_audit_events(payment_kind,payment_id,user_id,actor,event,details) VALUES(k,NEW.id,uid,auth.uid(),'verification_updated',jsonb_build_object('status',coalesce(newrow->>'payment_status',newrow->>'status'),'reason',coalesce(newrow->>'rejection_reason',newrow->>'rejected_reason')));
INSERT INTO public.notifications(user_id,type,title,body,link) VALUES(uid,'payment_verification','Payment verification updated','Your payment status is now '||coalesce(newrow->>'payment_status',newrow->>'status')||coalesce('. '||coalesce(newrow->>'rejection_reason',newrow->>'rejected_reason'),''),link);
END IF;
RETURN NEW; END; $$;
CREATE TRIGGER audit_purchase_payment AFTER INSERT OR UPDATE ON public.purchases FOR EACH ROW EXECUTE FUNCTION public.audit_payment_changes();
CREATE TRIGGER audit_listing_payment AFTER INSERT OR UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.audit_payment_changes();
CREATE TRIGGER audit_exam_payment AFTER INSERT OR UPDATE ON public.exam_orders FOR EACH ROW EXECUTE FUNCTION public.audit_payment_changes();
CREATE OR REPLACE FUNCTION public.correct_payment_receipt(_kind text,_id uuid,_receipt_path text,_reference text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.purchases; l public.listings; o public.exam_orders; BEGIN
IF auth.uid() IS NULL OR public.is_suspended(auth.uid()) THEN RAISE EXCEPTION 'Not allowed'; END IF;
IF split_part(_receipt_path,'/',1)<>auth.uid()::text OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='payment-proofs' AND name=_receipt_path) THEN RAISE EXCEPTION 'Upload a valid receipt first'; END IF;
PERFORM set_config('campuslink.payment_rpc','1',true);
IF _kind='purchase' THEN
SELECT * INTO p FROM public.purchases WHERE id=_id FOR UPDATE;
IF p.id IS NULL OR p.user_id<>auth.uid() OR p.status NOT IN ('pending','rejected') OR p.payment_verified OR p.refund_status NOT IN ('none','rejected','failed') THEN RAISE EXCEPTION 'Receipt cannot be changed'; END IF;
UPDATE public.purchases SET proof_path=_receipt_path,payment_reference=nullif(btrim(_reference),''),receipt_submitted_at=now(),status='pending',rejected_reason=NULL,rejection_category=NULL WHERE id=_id;
ELSIF _kind='listing' THEN
SELECT * INTO l FROM public.listings WHERE id=_id FOR UPDATE;
IF l.id IS NULL OR l.user_id<>auth.uid() OR l.payment_verified OR l.payment_approved_at IS NOT NULL OR l.payment_status NOT IN ('unpaid','pending_review','rejected') OR l.refund_status NOT IN ('none','rejected','failed') THEN RAISE EXCEPTION 'Receipt cannot be changed'; END IF;
PERFORM set_config('campuslink.listing_rpc','1',true);
UPDATE public.listings SET payment_proof_path=_receipt_path,payment_reference=nullif(btrim(_reference),''),payment_submitted_at=now(),payment_status='pending_review',status='pending',rejection_reason=NULL WHERE id=_id;
PERFORM set_config('campuslink.listing_rpc','',true);
ELSIF _kind='exam' THEN
SELECT * INTO o FROM public.exam_orders WHERE id=_id FOR UPDATE;
IF o.id IS NULL OR o.user_id<>auth.uid() OR o.confirmed_at IS NOT NULL OR o.payment_status NOT IN ('awaiting_payment','receipt_submitted','rejected') OR o.refund_status NOT IN ('none','rejected','failed') THEN RAISE EXCEPTION 'Receipt cannot be changed'; END IF;
UPDATE public.exam_orders SET receipt_path=_receipt_path,payment_reference=nullif(btrim(_reference),''),receipt_uploaded_at=now(),payment_status='receipt_submitted',rejection_reason=NULL,updated_at=now() WHERE id=_id;
INSERT INTO public.exam_order_events(order_id,event,actor,note) VALUES(_id,'receipt_uploaded',auth.uid(),'Receipt submitted; previous receipts retained in payment audit');
ELSE RAISE EXCEPTION 'Invalid payment type'; END IF;
PERFORM set_config('campuslink.payment_rpc','',true);
END; $$;
CREATE OR REPLACE FUNCTION public.submit_exam_receipt(_order_id uuid,_receipt_path text,_reference text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN PERFORM public.correct_payment_receipt('exam',_order_id,_receipt_path,_reference); END; $$;
CREATE OR REPLACE FUNCTION public.admin_authorise_payment_refund(_kind text,_id uuid,_reason text,_confirmed boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid; s text; BEGIN
IF NOT public.has_role(auth.uid(),'admin') OR NOT _confirmed OR length(btrim(coalesce(_reason,'')))<5 THEN RAISE EXCEPTION 'Confirm independently verified payment and provide a fulfilment issue or policy exception'; END IF;
PERFORM set_config('campuslink.payment_rpc','1',true);
IF _kind='purchase' THEN
SELECT user_id,refund_status INTO uid,s FROM public.purchases WHERE id=_id FOR UPDATE;
IF uid IS NULL OR s NOT IN ('none','failed','rejected') THEN RAISE EXCEPTION 'Refund already available, active or completed'; END IF;
UPDATE public.purchases SET payment_verified=true,refund_status='eligible',refund_reason=btrim(_reason),refund_eligibility_reason=btrim(_reason) WHERE id=_id;
ELSIF _kind='listing' THEN
SELECT user_id,refund_status INTO uid,s FROM public.listings WHERE id=_id FOR UPDATE;
IF uid IS NULL OR s NOT IN ('none','failed','rejected') THEN RAISE EXCEPTION 'Refund already available, active or completed'; END IF;
UPDATE public.listings SET payment_verified=true,refund_status='eligible',refund_eligibility_reason=btrim(_reason) WHERE id=_id;
ELSIF _kind='exam' THEN
SELECT user_id,refund_status INTO uid,s FROM public.exam_orders WHERE id=_id FOR UPDATE;
IF uid IS NULL OR s NOT IN ('none','failed','rejected') OR NOT public.payment_verified_for('exam',_id) THEN RAISE EXCEPTION 'Confirm exam payment first'; END IF;
UPDATE public.exam_orders SET refund_status='eligible',refund_eligibility_reason=btrim(_reason),updated_at=now() WHERE id=_id;
ELSE RAISE EXCEPTION 'Invalid payment type'; END IF;
INSERT INTO public.payment_audit_events(payment_kind,payment_id,user_id,actor,event,details) VALUES(_kind,_id,uid,auth.uid(),'refund_authorised',jsonb_build_object('reason',btrim(_reason),'payment_independently_verified',true));
INSERT INTO public.notifications(user_id,type,title,body,link) VALUES(uid,'payment_refund','Refund available',btrim(_reason)||'. You may request a bank refund.',CASE _kind WHEN 'purchase' THEN '/my-purchases' WHEN 'listing' THEN '/my-listings' ELSE '/exam-orders/'||_id::text END);
PERFORM set_config('campuslink.payment_rpc','',true);
END; $$;
CREATE OR REPLACE FUNCTION public.admin_flag_purchase_refund(_purchase_id uuid,_reason text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN RAISE EXCEPTION 'Use the refund authorisation action and independently confirm payment'; END; $$;
CREATE OR REPLACE FUNCTION public.admin_reject_purchase(_purchase_id uuid,_category text,_reason text,_payment_received boolean,_duplicate boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.purchases; r text; BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
SELECT * INTO p FROM public.purchases WHERE id=_purchase_id FOR UPDATE;
IF p.id IS NULL OR p.status<>'pending' OR p.refund_status IN ('requested','under_review','approved','processing','refunded') THEN RAISE EXCEPTION 'Only pending receipts without an active refund can be rejected'; END IF;
IF coalesce(btrim(_category),'')='' THEN RAISE EXCEPTION 'Reason required'; END IF;
r:=btrim(_category)||coalesce(': '||nullif(btrim(_reason),''),'');
PERFORM set_config('campuslink.payment_rpc','1',true);
UPDATE public.purchases SET status='rejected',rejected_reason=r,rejection_category=btrim(_category),payment_verified=p.payment_verified OR coalesce(_payment_received,false),is_duplicate=coalesce(_duplicate,false) WHERE id=p.id;
PERFORM set_config('campuslink.payment_rpc','',true);
END; $$;
CREATE OR REPLACE FUNCTION public.request_payment_refund(_kind text,_id uuid,_bank text,_account_name text,_account_number text,_reason text,_note text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.purchases; l public.listings; o public.exam_orders; rid uuid; uid uuid; title text; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
IF btrim(coalesce(_bank,''))='' OR btrim(coalesce(_account_name,''))='' OR btrim(coalesce(_account_number,''))!~'^[0-9]{10}$' OR length(btrim(coalesce(_reason,'')))<5 THEN RAISE EXCEPTION 'Bank details and a refund reason are required'; END IF;
PERFORM set_config('campuslink.payment_rpc','1',true);
IF _kind='purchase' THEN
SELECT * INTO p FROM public.purchases WHERE id=_id FOR UPDATE;
IF p.id IS NULL OR p.user_id<>auth.uid() OR NOT public.payment_verified_for(_kind,_id) OR p.refund_eligibility_reason IS NULL OR p.refund_status NOT IN ('eligible','failed') OR EXISTS(SELECT 1 FROM public.purchase_refunds WHERE purchase_id=_id AND status IN ('requested','under_review','approved','processing','refunded')) THEN RAISE EXCEPTION 'Payment is not eligible or a refund already exists'; END IF;
uid:=p.user_id; title:=p.pq_course;
INSERT INTO public.purchase_refunds(purchase_id,user_id,item_type,item_title,seller_name,original_amount,payment_date,receipt_date,is_duplicate,reason,amount,bank,account_name,account_number,user_note,student_reason) VALUES(p.id,uid,p.item_type,title,p.uploader_name,p.price,coalesce(p.approved_at,p.created_at),p.created_at,p.is_duplicate,p.refund_eligibility_reason,p.price,btrim(_bank),btrim(_account_name),btrim(_account_number),nullif(btrim(_note),''),btrim(_reason)) RETURNING id INTO rid;
UPDATE public.purchases SET refund_status='requested' WHERE id=_id;
ELSIF _kind='listing' THEN
SELECT * INTO l FROM public.listings WHERE id=_id FOR UPDATE;
IF l.id IS NULL OR l.user_id<>auth.uid() OR NOT public.payment_verified_for(_kind,_id) OR l.refund_eligibility_reason IS NULL OR l.refund_status NOT IN ('eligible','failed') OR EXISTS(SELECT 1 FROM public.listing_refunds WHERE listing_id=_id AND status IN ('requested','under_review','approved','processing','refunded')) THEN RAISE EXCEPTION 'Payment is not eligible or a refund already exists'; END IF;
uid:=l.user_id; title:=l.title;
INSERT INTO public.listing_refunds(listing_id,user_id,listing_type,listing_title,original_fee,original_payment_proof,original_payment_date,rejected_at,rejection_reason,amount,bank,account_name,account_number,user_note,student_reason) VALUES(l.id,uid,l.type,title,l.listing_fee,l.payment_proof_path,coalesce(l.payment_approved_at,l.payment_submitted_at),l.rejected_at,l.rejection_reason,l.listing_fee,btrim(_bank),btrim(_account_name),btrim(_account_number),nullif(btrim(_note),''),btrim(_reason)) RETURNING id INTO rid;
UPDATE public.listings SET refund_status='requested',refund_amount=l.listing_fee,refund_initiated_at=now() WHERE id=_id;
ELSIF _kind='exam' THEN
SELECT * INTO o FROM public.exam_orders WHERE id=_id FOR UPDATE;
IF o.id IS NULL OR o.user_id<>auth.uid() OR NOT public.payment_verified_for(_kind,_id) OR o.refund_eligibility_reason IS NULL OR o.refund_status NOT IN ('eligible','failed') OR EXISTS(SELECT 1 FROM public.purchase_refunds WHERE exam_order_id=_id AND status IN ('requested','under_review','approved','processing','refunded')) THEN RAISE EXCEPTION 'Payment is not eligible or a refund already exists'; END IF;
uid:=o.user_id; title:=o.product_name;
INSERT INTO public.purchase_refunds(exam_order_id,user_id,item_type,item_title,seller_name,original_amount,payment_date,receipt_date,is_duplicate,reason,amount,bank,account_name,account_number,user_note,student_reason) VALUES(o.id,uid,o.product_kind,title,'CampusLink',o.amount,o.confirmed_at,o.receipt_uploaded_at,false,o.refund_eligibility_reason,o.amount,btrim(_bank),btrim(_account_name),btrim(_account_number),nullif(btrim(_note),''),btrim(_reason)) RETURNING id INTO rid;
UPDATE public.exam_orders SET refund_status='requested',updated_at=now() WHERE id=_id;
ELSE RAISE EXCEPTION 'Invalid payment type'; END IF;
INSERT INTO public.payment_audit_events(payment_kind,payment_id,user_id,actor,event,details) VALUES(_kind,_id,uid,auth.uid(),'refund_requested',jsonb_build_object('refund_id',rid,'reason',btrim(_reason),'note',nullif(btrim(_note),'')));
INSERT INTO public.notifications(user_id,type,title,body,link) VALUES(uid,'payment_refund','Refund request received','Your refund request for '||title||' is awaiting review. It will be paid to your bank account, not your wallet.',CASE _kind WHEN 'listing' THEN '/my-listings' WHEN 'purchase' THEN '/my-purchases' ELSE '/exam-orders/'||_id::text END);
INSERT INTO public.notifications(user_id,type,title,body,link) SELECT user_id,'payment_refund','New refund request','A student requested a refund for '||title||'.','/admin/refunds' FROM public.user_roles WHERE role='admin';
PERFORM set_config('campuslink.payment_rpc','',true); RETURN rid; END; $$;
CREATE OR REPLACE FUNCTION public.request_purchase_refund(_purchase_id uuid,_bank text,_account_name text,_account_number text,_note text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN RETURN public.request_payment_refund('purchase',_purchase_id,_bank,_account_name,_account_number,_note,''); END; $$;
CREATE OR REPLACE FUNCTION public.request_listing_refund(_listing_id uuid,_bank text,_account_name text,_account_number text,_note text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN RETURN public.request_payment_refund('listing',_listing_id,_bank,_account_name,_account_number,_note,''); END; $$;
CREATE OR REPLACE FUNCTION public.admin_update_payment_refund(_kind text,_refund_id uuid,_status text,_reference text,_notes text,_transfer_confirmed boolean DEFAULT false) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.purchase_refunds; l public.listing_refunds; oldstatus text; pid uuid; uid uuid; k text; amount numeric; duplicate boolean; BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
IF _kind='listing' THEN
SELECT * INTO l FROM public.listing_refunds WHERE id=_refund_id FOR UPDATE;
IF l.id IS NULL THEN RAISE EXCEPTION 'Refund not found'; END IF;
oldstatus:=l.status;pid:=l.listing_id;uid:=l.user_id;k:='listing';amount:=l.amount;
IF pid IS NOT NULL THEN PERFORM 1 FROM public.listings WHERE id=pid FOR UPDATE; END IF;
ELSIF _kind='purchase' THEN
SELECT * INTO r FROM public.purchase_refunds WHERE id=_refund_id FOR UPDATE;
IF r.id IS NULL THEN RAISE EXCEPTION 'Refund not found'; END IF;
oldstatus:=r.status;pid:=coalesce(r.exam_order_id,r.purchase_id);uid:=r.user_id;k:=CASE WHEN r.exam_order_id IS NULL THEN 'purchase' ELSE 'exam' END;amount:=r.amount;duplicate:=r.is_duplicate;
IF k='purchase' AND pid IS NOT NULL THEN PERFORM 1 FROM public.purchases WHERE id=pid FOR UPDATE; ELSIF pid IS NOT NULL THEN PERFORM 1 FROM public.exam_orders WHERE id=pid FOR UPDATE; END IF;
ELSE RAISE EXCEPTION 'Invalid refund type'; END IF;
IF oldstatus IN ('refunded','failed','rejected') THEN RAISE EXCEPTION 'Refund already finalised'; END IF;
IF NOT ((_status='under_review' AND oldstatus='requested') OR (_status='approved' AND oldstatus='under_review') OR (_status='processing' AND oldstatus='approved') OR (_status='refunded' AND oldstatus='processing') OR (_status IN ('rejected','failed') AND oldstatus IN ('requested','under_review','approved','processing'))) THEN RAISE EXCEPTION 'Review and approve before processing; process before completion'; END IF;
IF _status='refunded' AND (NOT coalesce(_transfer_confirmed,false) OR btrim(coalesce(_reference,''))='') THEN RAISE EXCEPTION 'Confirm completed bank transfer and provide its reference'; END IF;
IF _status IN ('rejected','failed') AND btrim(coalesce(_notes,''))='' THEN RAISE EXCEPTION 'Administrative reason required'; END IF;
PERFORM set_config('campuslink.payment_rpc','1',true);
IF _kind='listing' THEN
UPDATE public.listing_refunds SET status=_status,reference=coalesce(nullif(btrim(_reference),''),reference),admin_notes=coalesce(nullif(btrim(_notes),''),admin_notes),processed_at=CASE WHEN _status IN ('refunded','failed','rejected') THEN now() ELSE processed_at END,processed_by=auth.uid(),updated_at=now() WHERE id=_refund_id;
IF pid IS NOT NULL THEN UPDATE public.listings SET refund_status=_status,refund_reference=CASE WHEN _status='refunded' THEN btrim(_reference) ELSE refund_reference END,refund_date=CASE WHEN _status='refunded' THEN now() ELSE refund_date END,refund_by=auth.uid(),refund_notes=coalesce(nullif(btrim(_notes),''),refund_notes) WHERE id=pid; END IF;
ELSE
UPDATE public.purchase_refunds SET status=_status,reference=coalesce(nullif(btrim(_reference),''),reference),admin_notes=coalesce(nullif(btrim(_notes),''),admin_notes),processed_at=CASE WHEN _status IN ('refunded','failed','rejected') THEN now() ELSE processed_at END,processed_by=auth.uid(),updated_at=now() WHERE id=_refund_id;
IF k='purchase' AND pid IS NOT NULL THEN
UPDATE public.purchases SET refund_status=_status,refund_date=CASE WHEN _status='refunded' THEN now() ELSE refund_date END,access_revoked=access_revoked OR (_status='refunded' AND NOT duplicate AND status IN ('approved','completed')) WHERE id=pid;
IF _status='refunded' AND NOT duplicate THEN UPDATE public.transactions SET status='failed',item=item||' (refunded)' WHERE txn_ref='sale:'||pid::text AND status<>'failed'; END IF;
ELSIF pid IS NOT NULL THEN
UPDATE public.exam_orders SET refund_status=_status,payment_status=CASE WHEN _status='refunded' THEN 'refunded' ELSE payment_status END,updated_at=now() WHERE id=pid;
IF _status='refunded' THEN UPDATE public.exam_entitlements SET revoked=true WHERE order_id=pid; END IF;
END IF;
END IF;
IF _status='refunded' AND pid IS NOT NULL THEN UPDATE public.transactions SET refund_amount=amount,refund_reference=btrim(_reference),refunded_at=now() WHERE user_id=uid AND txn_ref=CASE k WHEN 'purchase' THEN 'purchase:'||pid::text WHEN 'exam' THEN 'exam:'||pid::text ELSE 'listing:'||pid::text END; END IF;
INSERT INTO public.payment_audit_events(payment_kind,payment_id,user_id,actor,event,details) VALUES(k,coalesce(pid,_refund_id),uid,auth.uid(),'refund_status_changed',jsonb_build_object('refund_id',_refund_id,'previous_status',oldstatus,'status',_status,'reference',nullif(btrim(_reference),''),'note',nullif(btrim(_notes),''),'transfer_confirmed',_status='refunded' AND _transfer_confirmed));
INSERT INTO public.notifications(user_id,type,title,body,link) VALUES(uid,'payment_refund','Refund '||replace(_status,'_',' '),'Your bank refund is now '||replace(_status,'_',' ')||coalesce('. '||nullif(btrim(_notes),''),''),CASE k WHEN 'listing' THEN '/my-listings' WHEN 'purchase' THEN '/my-purchases' ELSE '/exam-orders' END);
PERFORM set_config('campuslink.payment_rpc','',true); END; $$;
CREATE OR REPLACE FUNCTION public.admin_update_purchase_refund(_refund_id uuid,_status text,_reference text,_notes text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN PERFORM public.admin_update_payment_refund('purchase',_refund_id,_status,_reference,_notes,false); END; $$;
CREATE OR REPLACE FUNCTION public.admin_update_listing_refund(_refund_id uuid,_status text,_reference text,_notes text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN PERFORM public.admin_update_payment_refund('listing',_refund_id,_status,_reference,_notes,false); END; $$;
REVOKE ALL ON FUNCTION public.payment_verified_for(text,uuid),public.correct_payment_receipt(text,uuid,text,text),public.admin_authorise_payment_refund(text,uuid,text,boolean),public.request_payment_refund(text,uuid,text,text,text,text,text),public.admin_update_payment_refund(text,uuid,text,text,text,boolean),public.guard_payment_fields(),public.audit_payment_changes() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.payment_verified_for(text,uuid),public.correct_payment_receipt(text,uuid,text,text),public.admin_authorise_payment_refund(text,uuid,text,boolean),public.request_payment_refund(text,uuid,text,text,text,text,text),public.admin_update_payment_refund(text,uuid,text,text,text,boolean) TO authenticated,service_role;