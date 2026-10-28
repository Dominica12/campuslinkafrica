CREATE TABLE public.exam_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'pdf_bundle' CHECK (kind IN ('pdf_bundle','cbt_subscription')),
  category text,
  session text,
  description text,
  price integer NOT NULL CHECK (price >= 0),
  duration_months integer,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.exam_products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.exam_products TO authenticated;
GRANT ALL ON public.exam_products TO service_role;
ALTER TABLE public.exam_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone sees active products" ON public.exam_products FOR SELECT USING (active OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins manage products" ON public.exam_products FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.exam_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.exam_products(id) ON DELETE CASCADE,
  title text NOT NULL,
  exam_body text,
  year text,
  subject text,
  paper text,
  file_path text NOT NULL,
  source_note text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','verified','published','archived')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.exam_files TO authenticated;
GRANT ALL ON public.exam_files TO service_role;
ALTER TABLE public.exam_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage exam files" ON public.exam_files FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE SEQUENCE public.exam_order_seq;
GRANT USAGE ON SEQUENCE public.exam_order_seq TO service_role;

CREATE TABLE public.exam_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text NOT NULL UNIQUE,
  user_id uuid NOT NULL,
  product_id uuid REFERENCES public.exam_products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  product_kind text NOT NULL,
  category text,
  session text,
  amount integer NOT NULL,
  student_name text NOT NULL DEFAULT '',
  student_email text NOT NULL DEFAULT '',
  receipt_path text,
  payment_reference text,
  receipt_uploaded_at timestamptz,
  payment_status text NOT NULL DEFAULT 'awaiting_payment' CHECK (payment_status IN ('awaiting_payment','receipt_submitted','confirmed','rejected','refund_pending','refunded','cancelled')),
  delivery_status text NOT NULL DEFAULT 'not_ready' CHECK (delivery_status IN ('not_ready','ready','delivered','failed','expired')),
  rejection_reason text,
  confirmed_at timestamptz, confirmed_by uuid,
  delivered_at timestamptz, delivered_by uuid,
  rejected_at timestamptz, rejected_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.exam_orders TO authenticated;
GRANT ALL ON public.exam_orders TO service_role;
ALTER TABLE public.exam_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students see own orders" ON public.exam_orders FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.exam_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_id uuid NOT NULL REFERENCES public.exam_products(id) ON DELETE CASCADE,
  order_id uuid NOT NULL UNIQUE REFERENCES public.exam_orders(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  revoked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.exam_entitlements TO authenticated;
GRANT ALL ON public.exam_entitlements TO service_role;
ALTER TABLE public.exam_entitlements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "See own entitlements" ON public.exam_entitlements FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

CREATE TABLE public.exam_order_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.exam_orders(id) ON DELETE CASCADE,
  event text NOT NULL,
  actor uuid,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.exam_order_events TO authenticated;
GRANT ALL ON public.exam_order_events TO service_role;
ALTER TABLE public.exam_order_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read events" ON public.exam_order_events FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

-- Students can list file titles of products they are entitled to (paths fetched only via edge function)
CREATE POLICY "Entitled students see published files" ON public.exam_files FOR SELECT TO authenticated USING (
  status = 'published' AND EXISTS (SELECT 1 FROM public.exam_entitlements e WHERE e.product_id = exam_files.product_id AND e.user_id = auth.uid() AND NOT e.revoked AND (e.expires_at IS NULL OR e.expires_at > now()))
);

CREATE OR REPLACE FUNCTION public.create_exam_order(_product_id uuid)
RETURNS public.exam_orders LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pr public.exam_products; o public.exam_orders; _code text; pf public.profiles;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT * INTO pr FROM public.exam_products WHERE id = _product_id AND active;
  IF pr.id IS NULL THEN RAISE EXCEPTION 'Product not available'; END IF;
  SELECT * INTO pf FROM public.profiles WHERE id = auth.uid();
  _code := 'CAMP-EX-' || to_char(now(),'YYYY') || '-' || lpad(nextval('public.exam_order_seq')::text, 6, '0');
  INSERT INTO public.exam_orders(order_code,user_id,product_id,product_name,product_kind,category,session,amount,student_name,student_email)
  VALUES (_code, auth.uid(), pr.id, pr.name, pr.kind, pr.category, pr.session, pr.price, coalesce(pf.name,''), coalesce(pf.email,''))
  RETURNING * INTO o;
  INSERT INTO public.exam_order_events(order_id,event,actor) VALUES (o.id,'created',auth.uid());
  INSERT INTO public.notifications(user_id,type,title,body,link) VALUES (auth.uid(),'exam_order','Order created',
    'Order ' || _code || ' for ' || pr.name || ' (₦' || to_char(pr.price,'FM999,999,999') || ') was created. Pay and upload your receipt to continue.','/exam-orders');
  RETURN o;
END $$;

CREATE OR REPLACE FUNCTION public.submit_exam_receipt(_order_id uuid, _receipt_path text, _reference text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.exam_orders;
BEGIN
  SELECT * INTO o FROM public.exam_orders WHERE id = _order_id FOR UPDATE;
  IF o.id IS NULL OR o.user_id <> auth.uid() THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.payment_status NOT IN ('awaiting_payment','rejected') THEN RAISE EXCEPTION 'Receipt cannot be changed now'; END IF;
  IF coalesce(_receipt_path,'') = '' OR split_part(_receipt_path,'/',1) <> auth.uid()::text THEN RAISE EXCEPTION 'Invalid receipt'; END IF;
  UPDATE public.exam_orders SET receipt_path = _receipt_path, payment_reference = nullif(btrim(coalesce(_reference,'')),''),
    receipt_uploaded_at = now(), payment_status = 'receipt_submitted', rejection_reason = NULL, updated_at = now() WHERE id = o.id;
  INSERT INTO public.exam_order_events(order_id,event,actor) VALUES (o.id,'receipt_uploaded',auth.uid());
  INSERT INTO public.notifications(user_id,type,title,body,link) VALUES (o.user_id,'exam_order','Receipt received',
    'We received your receipt for order ' || o.order_code || ' (' || o.product_name || '). Access will be granted once payment is confirmed.','/exam-orders');
END $$;

CREATE OR REPLACE FUNCTION public.admin_confirm_exam_payment(_order_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.exam_orders;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO o FROM public.exam_orders WHERE id = _order_id FOR UPDATE;
  IF o.id IS NULL THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.payment_status = 'confirmed' THEN RETURN; END IF;
  IF o.payment_status <> 'receipt_submitted' THEN RAISE EXCEPTION 'Only orders with a submitted receipt can be confirmed'; END IF;
  UPDATE public.exam_orders SET payment_status='confirmed', delivery_status='ready', confirmed_at=now(), confirmed_by=auth.uid(), updated_at=now() WHERE id=o.id;
  INSERT INTO public.exam_order_events(order_id,event,actor) VALUES (o.id,'payment_confirmed',auth.uid());
  INSERT INTO public.notifications(user_id,type,title,body,link) VALUES (o.user_id,'exam_order','Payment confirmed',
    'Payment for order ' || o.order_code || ' (' || o.product_name || ') has been confirmed. Your access is being prepared.','/exam-orders');
END $$;

CREATE OR REPLACE FUNCTION public.admin_deliver_exam_order(_order_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.exam_orders; pr public.exam_products; _exp timestamptz; _body text;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO o FROM public.exam_orders WHERE id = _order_id FOR UPDATE;
  IF o.id IS NULL THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.payment_status <> 'confirmed' THEN RAISE EXCEPTION 'Confirm payment first'; END IF;
  IF o.delivery_status = 'delivered' THEN RETURN; END IF;
  SELECT * INTO pr FROM public.exam_products WHERE id = o.product_id;
  IF pr.id IS NULL THEN
    UPDATE public.exam_orders SET delivery_status='failed', updated_at=now() WHERE id=o.id;
    INSERT INTO public.exam_order_events(order_id,event,actor,note) VALUES (o.id,'delivery_failed',auth.uid(),'Product no longer exists');
    RETURN;
  END IF;
  IF pr.kind = 'cbt_subscription' THEN _exp := now() + make_interval(months => coalesce(pr.duration_months,12)); END IF;
  INSERT INTO public.exam_entitlements(user_id,product_id,order_id,expires_at) VALUES (o.user_id,pr.id,o.id,_exp)
  ON CONFLICT (order_id) DO NOTHING;
  UPDATE public.exam_orders SET delivery_status='delivered', delivered_at=now(), delivered_by=auth.uid(), updated_at=now() WHERE id=o.id;
  INSERT INTO public.exam_order_events(order_id,event,actor) VALUES (o.id,'delivered',auth.uid());
  IF pr.kind = 'cbt_subscription' THEN
    _body := 'Your CBT Simulator access for order ' || o.order_code || ' is active until ' || to_char(_exp,'DD Mon YYYY') || '.';
  ELSE
    _body := 'Your ' || o.product_name || ' (order ' || o.order_code || ') is ready. Open Exam Prep Orders to download your PDFs.';
  END IF;
  INSERT INTO public.notifications(user_id,type,title,body,link) VALUES (o.user_id,'exam_order','Access granted',_body,'/exam-orders');
END $$;

CREATE OR REPLACE FUNCTION public.admin_reject_exam_payment(_order_id uuid, _reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.exam_orders;
BEGIN
  IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF coalesce(btrim(_reason),'') = '' THEN RAISE EXCEPTION 'Rejection reason required'; END IF;
  SELECT * INTO o FROM public.exam_orders WHERE id = _order_id FOR UPDATE;
  IF o.id IS NULL THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF o.payment_status NOT IN ('receipt_submitted','awaiting_payment') THEN RAISE EXCEPTION 'This order cannot be rejected'; END IF;
  UPDATE public.exam_orders SET payment_status='rejected', rejection_reason=btrim(_reason), rejected_at=now(), rejected_by=auth.uid(), updated_at=now() WHERE id=o.id;
  INSERT INTO public.exam_order_events(order_id,event,actor,note) VALUES (o.id,'payment_rejected',auth.uid(),btrim(_reason));
  INSERT INTO public.notifications(user_id,type,title,body,link) VALUES (o.user_id,'exam_order','Payment rejected',
    'Payment for order ' || o.order_code || ' (' || o.product_name || ') could not be verified. Reason: ' || btrim(_reason) || '. You can upload a new receipt.','/exam-orders');
END $$;

REVOKE EXECUTE ON FUNCTION public.create_exam_order(uuid), public.submit_exam_receipt(uuid,text,text), public.admin_confirm_exam_payment(uuid), public.admin_deliver_exam_order(uuid), public.admin_reject_exam_payment(uuid,text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.create_exam_order(uuid), public.submit_exam_receipt(uuid,text,text), public.admin_confirm_exam_payment(uuid), public.admin_deliver_exam_order(uuid), public.admin_reject_exam_payment(uuid,text) TO authenticated;

INSERT INTO public.exam_products(name,kind,category,session,description,price,duration_months,sort_order) VALUES
 ('2025–2026 JAMB, WAEC & NECO Past Question PDF Bundle','pdf_bundle','JAMB / WAEC / NECO','2025–2026','One purchase covering available, verified JAMB, WAEC and NECO past-question PDFs for 2025 and 2026. Future years are sold separately.',1000,NULL,1),
 ('CBT Simulator — 12-Month Subscription','cbt_subscription','JAMB / WAEC / NECO',NULL,'12 months of access to the published CBT practice content. Does not include PDF bundles.',2000,12,2),
 ('Junior WAEC / BECE Past Question PDF Bundle','pdf_bundle','Junior WAEC / BECE',NULL,'PDF past questions for JSS3 students preparing for BECE. Does not include CBT access.',3500,NULL,3);