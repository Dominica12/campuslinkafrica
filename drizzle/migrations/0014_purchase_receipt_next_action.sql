ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS next_action text;
ALTER TABLE public.purchases DROP CONSTRAINT IF EXISTS purchases_next_action_check;
ALTER TABLE public.purchases ADD CONSTRAINT purchases_next_action_check CHECK (next_action IS NULL OR next_action IN ('reupload','refund','both'));
ALTER TABLE public.purchases ADD COLUMN IF NOT EXISTS rejection_explanation text;

CREATE OR REPLACE FUNCTION public.audit_payment_changes()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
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
IF coalesce(current_setting('campuslink.detailed_notice',true),'')<>'1' THEN
INSERT INTO public.notifications(user_id,type,title,body,link) VALUES(uid,'payment_verification','Payment verification updated','Your payment status is now '||coalesce(newrow->>'payment_status',newrow->>'status')||coalesce('. '||coalesce(newrow->>'rejection_reason',newrow->>'rejected_reason'),''),link);
END IF;
END IF;
RETURN NEW; END; $function$;

CREATE OR REPLACE FUNCTION public.admin_reject_purchase_v2(_purchase_id uuid, _category text, _explanation text, _next_action text, _payment_received boolean, _duplicate boolean, _confirm_both boolean DEFAULT false)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE p public.purchases; refund boolean; step text; BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
IF coalesce(btrim(_category),'')='' THEN RAISE EXCEPTION 'Select a rejection reason'; END IF;
IF length(btrim(coalesce(_explanation,'')))<5 THEN RAISE EXCEPTION 'An explanation is required'; END IF;
IF _next_action NOT IN ('reupload','refund','both') THEN RAISE EXCEPTION 'Select the next action for the student'; END IF;
IF _next_action='both' AND NOT coalesce(_confirm_both,false) THEN RAISE EXCEPTION 'Confirm that both actions are authorised'; END IF;
refund := _next_action IN ('refund','both');
IF refund AND NOT coalesce(_payment_received,false) THEN RAISE EXCEPTION 'A refund requires independently verified receipt of the payment'; END IF;
SELECT * INTO p FROM public.purchases WHERE id=_purchase_id FOR UPDATE;
IF p.id IS NULL OR p.status<>'pending' OR p.refund_status IN ('requested','under_review','approved','processing','refunded') THEN RAISE EXCEPTION 'Only pending receipts without an active refund can be rejected'; END IF;
PERFORM set_config('campuslink.payment_rpc','1',true);
PERFORM set_config('campuslink.detailed_notice','1',true);
UPDATE public.purchases SET status='rejected',rejected_reason=btrim(_category)||': '||btrim(_explanation),rejection_category=btrim(_category),rejection_explanation=btrim(_explanation),next_action=_next_action,
 payment_verified=p.payment_verified OR coalesce(_payment_received,false),is_duplicate=coalesce(_duplicate,false),
 refund_status=CASE WHEN refund THEN 'eligible' ELSE refund_status END,
 refund_eligibility_reason=CASE WHEN refund THEN btrim(_category)||': '||btrim(_explanation) ELSE refund_eligibility_reason END,
 refund_reason=CASE WHEN refund THEN btrim(_explanation) ELSE refund_reason END
WHERE id=p.id;
step := CASE _next_action WHEN 'reupload' THEN 'Next step: open the purchase and re-upload a corrected receipt.' WHEN 'refund' THEN 'Next step: open the purchase and request a refund to your bank account.' ELSE 'Next step: either re-upload a corrected receipt or request a refund.' END;
INSERT INTO public.payment_audit_events(payment_kind,payment_id,user_id,actor,event,details) VALUES('purchase',p.id,p.user_id,auth.uid(),'receipt_rejected',jsonb_build_object('category',btrim(_category),'explanation',btrim(_explanation),'next_action',_next_action,'payment_received',coalesce(_payment_received,false),'duplicate',coalesce(_duplicate,false)));
INSERT INTO public.notifications(user_id,type,title,body,link) VALUES(p.user_id,'payment_verification','Receipt rejected: '||p.pq_course,
 'Purchase: '||p.pq_course||' (₦'||to_char(p.price,'FM999,999,999')||'). Reason: '||btrim(_category)||'. Explanation: '||btrim(_explanation)||'. '||step,'/my-purchases');
PERFORM set_config('campuslink.detailed_notice','',true);
PERFORM set_config('campuslink.payment_rpc','',true);
END; $function$;
REVOKE ALL ON FUNCTION public.admin_reject_purchase_v2(uuid,text,text,text,boolean,boolean,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_reject_purchase_v2(uuid,text,text,text,boolean,boolean,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.correct_payment_receipt(_kind text, _id uuid, _receipt_path text, _reference text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE p public.purchases; l public.listings; o public.exam_orders; BEGIN
IF auth.uid() IS NULL OR public.is_suspended(auth.uid()) THEN RAISE EXCEPTION 'Not allowed'; END IF;
IF split_part(_receipt_path,'/',1)<>auth.uid()::text OR NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='payment-proofs' AND name=_receipt_path) THEN RAISE EXCEPTION 'Upload a valid receipt first'; END IF;
PERFORM set_config('campuslink.payment_rpc','1',true);
IF _kind='purchase' THEN
SELECT * INTO p FROM public.purchases WHERE id=_id FOR UPDATE;
IF p.id IS NULL OR p.user_id<>auth.uid() OR p.status NOT IN ('pending','rejected') THEN RAISE EXCEPTION 'Receipt cannot be changed'; END IF;
IF p.next_action='refund' THEN RAISE EXCEPTION 'This purchase is set for a refund, not a receipt correction'; END IF;
IF p.next_action='both' THEN
  IF p.refund_status NOT IN ('eligible','none','rejected','failed') THEN RAISE EXCEPTION 'Receipt cannot be changed'; END IF;
ELSIF p.payment_verified OR p.refund_status NOT IN ('none','rejected','failed') THEN RAISE EXCEPTION 'Receipt cannot be changed'; END IF;
UPDATE public.purchases SET proof_path=_receipt_path,payment_reference=nullif(btrim(_reference),''),receipt_submitted_at=now(),status='pending',rejected_reason=NULL,rejection_category=NULL,rejection_explanation=NULL,next_action=NULL,
 refund_status=CASE WHEN p.next_action='both' AND p.refund_status='eligible' THEN 'none' ELSE refund_status END,
 refund_eligibility_reason=CASE WHEN p.next_action='both' THEN NULL ELSE refund_eligibility_reason END,
 payment_verified=CASE WHEN p.next_action='both' THEN false ELSE payment_verified END
WHERE id=_id;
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
END; $function$;