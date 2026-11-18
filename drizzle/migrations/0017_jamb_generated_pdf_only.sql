CREATE OR REPLACE FUNCTION public.jamb_pdf_ready(_product_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT _product_id='1a2a3bc4-1429-44d1-9acd-f3fdb0ce834f'::uuid AND EXISTS(SELECT 1 FROM public.exam_products p WHERE p.id=_product_id AND p.store_exam='JAMB' AND p.kind='pdf_bundle') AND EXISTS(SELECT 1 FROM public.question_collections c JOIN public.questions q ON q.collection_id=c.id WHERE c.exam_type='JAMB' AND c.status='published');
$$;
REVOKE ALL ON FUNCTION public.jamb_pdf_ready(uuid) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.jamb_pdf_ready(uuid) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.store_ready_products() RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT p.id FROM public.exam_products p WHERE p.active AND p.store_exam IS NOT NULL AND (p.kind='cbt_subscription' OR public.jamb_pdf_ready(p.id) OR EXISTS(SELECT 1 FROM public.exam_files f JOIN storage.objects s ON s.bucket_id='exam-files' AND s.name=f.file_path WHERE f.product_id=p.id AND f.status='published' AND lower(f.file_path) LIKE '%.pdf' AND f.exam_body=p.store_exam));
$$;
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
 IF o.product_id='1a2a3bc4-1429-44d1-9acd-f3fdb0ce834f'::uuid THEN
   IF NOT public.jamb_pdf_ready(o.product_id) THEN RAISE EXCEPTION 'No published JAMB questions are available for PDF delivery'; END IF;
 ELSE
   IF scoped AND o.product_kind='pdf_bundle' AND NOT EXISTS(SELECT 1 FROM public.exam_files f JOIN public.exam_products p ON p.id=f.product_id JOIN storage.objects s ON s.bucket_id='exam-files' AND s.name=f.file_path WHERE f.product_id=o.product_id AND f.status='published' AND f.exam_body=p.store_exam AND lower(f.file_path) LIKE '%.pdf') THEN RAISE EXCEPTION 'Upload the package PDF before confirming payment'; END IF;
 END IF;
 UPDATE public.exam_orders SET payment_status='confirmed',delivery_status='ready',confirmed_at=now(),confirmed_by=auth.uid(),updated_at=now() WHERE id=o.id;
 INSERT INTO public.exam_order_events(order_id,event,actor) VALUES(o.id,'payment_confirmed',auth.uid());
 INSERT INTO public.notifications(user_id,type,title,body,link) VALUES(o.user_id,'exam_order','Payment confirmed','Payment for order '||o.order_code||' ('||o.product_name||') has been confirmed.','/exam-orders');
 IF scoped THEN PERFORM public.admin_deliver_exam_order(o.id); END IF;
END $$;