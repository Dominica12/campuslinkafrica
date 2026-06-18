
DROP POLICY IF EXISTS "Anyone can log a visit" ON public.page_visits;
CREATE POLICY "Anyone can log a visit" ON public.page_visits
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    length(coalesce(visitor_id,'')) between 1 and 200
    AND length(coalesce(path,'')) between 1 and 500
    AND (user_id IS NULL OR user_id = auth.uid())
  );
