DROP POLICY IF EXISTS "Admins see all listings" ON public.listings;
DROP POLICY IF EXISTS "Admins update any listing" ON public.listings;
DROP POLICY IF EXISTS "Admins delete any listing" ON public.listings;
DROP POLICY IF EXISTS "Admins see all PQs" ON public.past_questions;
DROP POLICY IF EXISTS "Admins update any PQ" ON public.past_questions;
DROP POLICY IF EXISTS "Admins delete any PQ" ON public.past_questions;
DROP POLICY IF EXISTS "Admins see all purchases" ON public.purchases;
DROP POLICY IF EXISTS "Admins update purchases" ON public.purchases;
DROP POLICY IF EXISTS "Admins see all reports" ON public.reports;
DROP POLICY IF EXISTS "Admins update reports" ON public.reports;
DROP POLICY IF EXISTS "Admins delete reports" ON public.reports;
DROP POLICY IF EXISTS "Admins see all transactions" ON public.transactions;
DROP POLICY IF EXISTS "Admins see all withdrawals" ON public.withdrawals;
DROP POLICY IF EXISTS "Admins update withdrawals" ON public.withdrawals;
DROP POLICY IF EXISTS "Admins view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins read all PQ files" ON storage.objects;
DROP POLICY IF EXISTS "Admins read all proofs" ON storage.objects;

CREATE POLICY "Admins see all listings"
  ON public.listings FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins update any listing"
  ON public.listings FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins delete any listing"
  ON public.listings FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins see all PQs"
  ON public.past_questions FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins update any PQ"
  ON public.past_questions FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins delete any PQ"
  ON public.past_questions FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins see all purchases"
  ON public.purchases FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins update purchases"
  ON public.purchases FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins see all reports"
  ON public.reports FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins update reports"
  ON public.reports FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins delete reports"
  ON public.reports FOR DELETE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins see all transactions"
  ON public.transactions FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins see all withdrawals"
  ON public.withdrawals FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins update withdrawals"
  ON public.withdrawals FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins view all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role));

CREATE POLICY "Admins read all PQ files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'past-questions'
    AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role)
  );

CREATE POLICY "Admins read all proofs"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'payment-proofs'
    AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'::public.app_role)
  );

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.request_withdrawal(numeric, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_withdrawal(numeric, text, text, text) TO authenticated, service_role;