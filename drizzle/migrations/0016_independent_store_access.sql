ALTER TABLE public.exam_products ADD COLUMN IF NOT EXISTS store_exam text CHECK (store_exam IN ('JAMB','WAEC'));
CREATE OR REPLACE FUNCTION public.store_ready_products() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT p.id FROM public.exam_products p WHERE p.active AND p.store_exam IS NOT NULL AND (p.kind='cbt_subscription' OR EXISTS(SELECT 1 FROM public.exam_files f JOIN storage.objects s ON s.bucket_id='exam-files' AND s.name=f.file_path WHERE f.product_id=p.id AND f.status='published' AND lower(f.file_path) LIKE '%.pdf' AND f.exam_body=p.store_exam));
$$;
REVOKE ALL ON FUNCTION public.store_ready_products() FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.store_ready_products() TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.store_has_cbt_access(_exam text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT auth.uid() IS NOT NULL AND _exam IN ('JAMB','WAEC') AND NOT public.is_suspended(auth.uid()) AND EXISTS(SELECT 1 FROM public.exam_entitlements e JOIN public.exam_orders o ON o.id=e.order_id JOIN public.exam_products p ON p.id=e.product_id WHERE e.user_id=auth.uid() AND NOT e.revoked AND e.starts_at<=now() AND (e.expires_at IS NULL OR e.expires_at>now()) AND o.payment_status='confirmed' AND o.delivery_status='delivered' AND p.kind='cbt_subscription' AND (p.store_exam=_exam OR (p.store_exam IS NULL AND p.category ILIKE '%'||_exam||'%')));
$$;
REVOKE ALL ON FUNCTION public.store_has_cbt_access(text) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.store_has_cbt_access(text) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.create_exam_order(_product_id uuid) RETURNS public.exam_orders LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE pr public.exam_products; o public.exam_orders; _code text; pf public.profiles;
BEGIN
 IF auth.uid() IS NULL OR public.is_suspended(auth.uid()) THEN RAISE EXCEPTION 'Not authenticated or account restricted'; END IF;
 SELECT * INTO pr FROM public.exam_products WHERE id=_product_id AND active AND store_exam IS NOT NULL FOR UPDATE;
 IF pr.id IS NULL OR NOT EXISTS(SELECT 1 FROM public.store_ready_products() r WHERE r=_product_id) THEN RAISE EXCEPTION 'Package not available for purchase; PDF files must be uploaded first'; END IF;
 SELECT * INTO o FROM public.exam_orders WHERE user_id=auth.uid() AND product_id=pr.id AND payment_status IN ('awaiting_payment','receipt_submitted','rejected') ORDER BY created_at DESC LIMIT 1;
 IF o.id IS NOT NULL THEN RETURN o; END IF;
 IF EXISTS(SELECT 1 FROM public.exam_entitlements e JOIN public.exam_orders x ON x.id=e.order_id WHERE e.user_id=auth.uid() AND e.product_id=pr.id AND NOT e.revoked AND (e.expires_at IS NULL OR e.expires_at>now()) AND x.payment_status='confirmed' AND x.delivery_status='delivered') THEN RAISE EXCEPTION 'This package is already activated'; END IF;
 SELECT * INTO pf FROM public.profiles WHERE id=auth.uid();
 _code:='CAMP-EX-'||to_char(now(),'YYYY')||'-'||lpad(nextval('public.exam_order_seq')::text,6,'0');
 INSERT INTO public.exam_orders(order_code,user_id,product_id,product_name,product_kind,category,session,amount,student_name,student_email) VALUES(_code,auth.uid(),pr.id,pr.name,pr.kind,pr.category,pr.session,pr.price,coalesce(pf.name,''),coalesce(pf.email,'')) RETURNING * INTO o;
 INSERT INTO public.exam_order_events(order_id,event,actor) VALUES(o.id,'created',auth.uid());
 INSERT INTO public.notifications(user_id,type,title,body,link) VALUES(auth.uid(),'exam_order','Order created','Order '||_code||' for '||pr.name||' was created. Pay and upload your receipt to continue.','/exam-orders/'||o.id);
 RETURN o;
END $$;
CREATE OR REPLACE FUNCTION public.admin_confirm_exam_payment(_order_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE o public.exam_orders; scoped boolean;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
 SELECT * INTO o FROM public.exam_orders WHERE id=_order_id FOR UPDATE;
 IF o.id IS NULL THEN RAISE EXCEPTION 'Order not found'; END IF;
 IF o.payment_status='confirmed' THEN RETURN; END IF;
 IF o.payment_status<>'receipt_submitted' THEN RAISE EXCEPTION 'Only orders with a submitted receipt can be confirmed'; END IF;
 IF o.refund_status IN ('requested','under_review','approved','processing','refunded') THEN RAISE EXCEPTION 'Refund in progress or completed'; END IF;
 SELECT store_exam IS NOT NULL INTO scoped FROM public.exam_products WHERE id=o.product_id;
 IF scoped AND o.product_kind='pdf_bundle' AND NOT EXISTS(SELECT 1 FROM public.exam_files f JOIN public.exam_products p ON p.id=f.product_id JOIN storage.objects s ON s.bucket_id='exam-files' AND s.name=f.file_path WHERE f.product_id=o.product_id AND f.status='published' AND f.exam_body=p.store_exam AND lower(f.file_path) LIKE '%.pdf') THEN RAISE EXCEPTION 'Upload the package PDF before confirming payment'; END IF;
 UPDATE public.exam_orders SET payment_status='confirmed',delivery_status='ready',confirmed_at=now(),confirmed_by=auth.uid(),updated_at=now() WHERE id=o.id;
 INSERT INTO public.exam_order_events(order_id,event,actor) VALUES(o.id,'payment_confirmed',auth.uid());
 INSERT INTO public.notifications(user_id,type,title,body,link) VALUES(o.user_id,'exam_order','Payment confirmed','Payment for order '||o.order_code||' ('||o.product_name||') has been confirmed.','/exam-orders');
 IF scoped THEN PERFORM public.admin_deliver_exam_order(o.id); END IF;
END $$;