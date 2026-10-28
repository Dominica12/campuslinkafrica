CREATE POLICY "Admins manage exam files storage" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'exam-files' AND public.has_role(auth.uid(),'admin'))
  WITH CHECK (bucket_id = 'exam-files' AND public.has_role(auth.uid(),'admin'));