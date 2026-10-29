ALTER TABLE public.question_references ADD COLUMN image_path text;
CREATE POLICY "Admins read reference images" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'question-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins upload reference images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'question-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update reference images" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'question-images' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete reference images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'question-images' AND public.has_role(auth.uid(), 'admin'));