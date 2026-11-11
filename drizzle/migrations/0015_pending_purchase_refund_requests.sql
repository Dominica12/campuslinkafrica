CREATE OR REPLACE FUNCTION public.request_payment_refund(_kind text, _id uuid, _bank text, _account_name text, _account_number text, _reason text, _note text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE p public.purchases; l public.listings; o public.exam_orders; rid uuid; uid uuid; title text; pending_req boolean := false; BEGIN
IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
IF btrim(coalesce(_bank,''))='' OR btrim(coalesce(_account_name,''))='' OR btrim(coalesce(_account_number,''))!~'^[0-9]{10}$' OR length(btrim(coalesce(_reason,'')))<5 THEN RAISE EXCEPTION 'Bank details and a refund reason are required'; END IF;
PERFORM set_config('campuslink.payment_rpc','1',true);
IF _kind='purchase' THEN
SELECT * INTO p FROM public.purchases WHERE id=_id FOR UPDATE;
IF p.id IS NULL OR p.user_id<>auth.uid() THEN RAISE EXCEPTION 'Payment is not eligible or a refund already exists'; END IF;
pending_req := p.status='pending' AND p.refund_status IN ('none','rejected','failed');
IF EXISTS(SELECT 1 FROM public.purchase_refunds WHERE purchase_id=_id AND status IN ('requested','under_review','approved','processing','refunded'))
   OR NOT (pending_req OR (public.payment_verified_for(_kind,_id) AND p.refund_eligibility_reason IS NOT NULL AND p.refund_status IN ('eligible','failed') AND p.status NOT IN ('approved','completed')))
THEN RAISE EXCEPTION 'Payment is not eligible or a refund already exists'; END IF;
uid:=p.user_id; title:=p.pq_course;
INSERT INTO public.purchase_refunds(purchase_id,user_id,item_type,item_title,seller_name,original_amount,payment_date,receipt_date,is_duplicate,reason,amount,bank,account_name,account_number,user_note,student_reason) VALUES(p.id,uid,p.item_type,title,p.uploader_name,p.price,coalesce(p.approved_at,p.created_at),p.created_at,p.is_duplicate,coalesce(p.refund_eligibility_reason,'Student cancelled while payment awaited verification'),p.price,btrim(_bank),btrim(_account_name),btrim(_account_number),nullif(btrim(_note),''),btrim(_reason)) RETURNING id INTO rid;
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
INSERT INTO public.payment_audit_events(payment_kind,payment_id,user_id,actor,event,details) VALUES(_kind,_id,uid,auth.uid(),'refund_requested',jsonb_build_object('refund_id',rid,'reason',btrim(_reason),'note',nullif(btrim(_note),''),'while_pending',pending_req));
INSERT INTO public.notifications(user_id,type,title,body,link) VALUES(uid,'payment_refund','Refund request received','Your refund request for '||title||' is awaiting review. The purchase is on hold. Any refund will be paid to your bank account, not your wallet.',CASE _kind WHEN 'listing' THEN '/my-listings' WHEN 'purchase' THEN '/my-purchases' ELSE '/exam-orders/'||_id::text END);
INSERT INTO public.notifications(user_id,type,title,body,link) SELECT user_id,'payment_refund','New refund request','A student requested a refund for '||title||CASE WHEN pending_req THEN ' (payment still awaiting verification; purchase on hold).' ELSE '.' END,'/admin/refunds' FROM public.user_roles WHERE role='admin';
PERFORM set_config('campuslink.payment_rpc','',true); RETURN rid; END; $function$;