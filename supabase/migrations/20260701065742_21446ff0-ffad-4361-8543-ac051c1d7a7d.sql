
-- =========================================
-- Materials marketplace, Support, Reviews
-- Wallet summary, purchases.item_type
-- =========================================

-- === purchases: item_type + material_id ===
ALTER TABLE public.purchases
  ADD COLUMN IF NOT EXISTS item_type text NOT NULL DEFAULT 'past_question',
  ADD COLUMN IF NOT EXISTS material_id uuid NULL;

-- === materials table ===
CREATE TABLE IF NOT EXISTS public.materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  school text NOT NULL,
  category text NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  price integer NOT NULL CHECK (price >= 1000 AND price <= 20000),
  file_path text NOT NULL,
  uploader_name text NOT NULL,
  downloads integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  rejection_reason text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.materials TO authenticated;
GRANT SELECT ON public.materials TO anon;
GRANT ALL ON public.materials TO service_role;

ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view approved materials"
  ON public.materials FOR SELECT
  USING (status = 'approved' OR user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Users can insert their own materials (pending)"
  ON public.materials FOR INSERT
  WITH CHECK (user_id = auth.uid() AND status = 'pending');

CREATE POLICY "Users can update their own materials"
  ON public.materials FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own materials"
  ON public.materials FOR DELETE
  USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all materials"
  ON public.materials FOR ALL
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role))
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE INDEX IF NOT EXISTS idx_materials_status_created ON public.materials (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_past_questions_status_created ON public.past_questions (status, created_at DESC);

-- === materials storage RLS ===
CREATE POLICY "Sellers can upload their materials"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'materials' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Sellers can read their own material files"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'materials' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Buyers can read purchased material files"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'materials'
    AND EXISTS (
      SELECT 1 FROM public.purchases p
      JOIN public.materials m ON m.id = p.material_id
      WHERE p.user_id = auth.uid()
        AND p.status IN ('approved','completed')
        AND m.file_path = storage.objects.name
    )
  );

CREATE POLICY "Admins can read all material files"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'materials' AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Sellers can delete their material files"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'materials' AND (storage.foldername(name))[1] = auth.uid()::text);

-- === support_tickets ===
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name text NOT NULL,
  user_email text NOT NULL,
  subject text NOT NULL,
  category text NOT NULL CHECK (category IN ('question','complaint','technical','suggestion')),
  message text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','replied','resolved')),
  admin_reply text NULL,
  replied_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.support_tickets TO authenticated;
GRANT ALL ON public.support_tickets TO service_role;

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read their tickets"
  ON public.support_tickets FOR SELECT
  USING (user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Users create their tickets"
  ON public.support_tickets FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins update/delete tickets"
  ON public.support_tickets FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role))
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins delete tickets"
  ON public.support_tickets FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

-- === reviews ===
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_name text NOT NULL,
  item_type text NOT NULL CHECK (item_type IN ('listing','past_question','material')),
  item_id uuid NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reviews TO authenticated;
GRANT SELECT ON public.reviews TO anon;
GRANT ALL ON public.reviews TO service_role;

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read approved reviews"
  ON public.reviews FOR SELECT
  USING (status = 'approved' OR user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Users create their own reviews (pending)"
  ON public.reviews FOR INSERT
  WITH CHECK (user_id = auth.uid() AND status = 'pending');

CREATE POLICY "Users delete their own reviews"
  ON public.reviews FOR DELETE
  USING (user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins update reviews"
  ON public.reviews FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role))
  WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE INDEX IF NOT EXISTS idx_reviews_item ON public.reviews (item_type, item_id, status);

-- === wallet_summary function (includes materials at 65%) ===
CREATE OR REPLACE FUNCTION public.wallet_summary()
RETURNS TABLE (total_earnings numeric, total_withdrawn numeric, pending_withdrawals numeric, available_balance numeric)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _pq_earn numeric;
  _mat_earn numeric;
  _paid numeric;
  _pend numeric;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT coalesce(sum(round(p.price::numeric * 0.8)), 0)
    INTO _pq_earn
  FROM public.purchases p
  JOIN public.past_questions pq ON pq.id = p.pq_id
  WHERE pq.user_id = _uid AND p.status IN ('approved','completed');

  SELECT coalesce(sum(round(p.price::numeric * 0.65)), 0)
    INTO _mat_earn
  FROM public.purchases p
  JOIN public.materials m ON m.id = p.material_id
  WHERE m.user_id = _uid AND p.status IN ('approved','completed');

  SELECT coalesce(sum(amount), 0) INTO _paid
  FROM public.withdrawals
  WHERE user_id = _uid AND status IN ('approved','paid');

  SELECT coalesce(sum(amount), 0) INTO _pend
  FROM public.withdrawals
  WHERE user_id = _uid AND status = 'pending';

  total_earnings := _pq_earn + _mat_earn;
  total_withdrawn := _paid;
  pending_withdrawals := _pend;
  available_balance := (_pq_earn + _mat_earn) - _paid - _pend;
  RETURN NEXT;
END;
$$;

GRANT EXECUTE ON FUNCTION public.wallet_summary() TO authenticated;

-- === request_withdrawal: include material earnings ===
CREATE OR REPLACE FUNCTION public.request_withdrawal(_amount numeric, _bank text, _account_number text, _account_name text)
RETURNS public.withdrawals
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _pq_earn numeric;
  _mat_earn numeric;
  _withdrawn numeric;
  _balance numeric;
  _row public.withdrawals;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF _amount IS NULL OR _amount < 2000 THEN RAISE EXCEPTION 'Minimum withdrawal is 2000'; END IF;
  IF coalesce(trim(_bank),'') = '' OR coalesce(trim(_account_name),'') = ''
     OR coalesce(trim(_account_number),'') = '' OR length(trim(_account_number)) < 10 THEN
    RAISE EXCEPTION 'Invalid bank details';
  END IF;

  SELECT coalesce(sum(round(p.price::numeric * 0.8)), 0) INTO _pq_earn
  FROM public.purchases p
  JOIN public.past_questions pq ON pq.id = p.pq_id
  WHERE pq.user_id = _uid AND p.status IN ('approved','completed');

  SELECT coalesce(sum(round(p.price::numeric * 0.65)), 0) INTO _mat_earn
  FROM public.purchases p
  JOIN public.materials m ON m.id = p.material_id
  WHERE m.user_id = _uid AND p.status IN ('approved','completed');

  SELECT coalesce(sum(w.amount), 0) INTO _withdrawn
  FROM public.withdrawals w
  WHERE w.user_id = _uid AND w.status IN ('pending','approved','paid');

  _balance := (_pq_earn + _mat_earn) - _withdrawn;

  IF _amount > _balance THEN RAISE EXCEPTION 'Insufficient balance'; END IF;

  INSERT INTO public.withdrawals (user_id, amount, bank, account_number, account_name, status)
  VALUES (_uid, _amount, trim(_bank), trim(_account_number), trim(_account_name), 'pending')
  RETURNING * INTO _row;
  RETURN _row;
END;
$$;
