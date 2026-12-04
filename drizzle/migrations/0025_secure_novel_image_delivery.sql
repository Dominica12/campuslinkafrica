DROP POLICY IF EXISTS "Published novel covers or admin read" ON storage.objects;
DROP POLICY IF EXISTS "Students read published novel inline images" ON storage.objects;

CREATE POLICY "Admins read novel covers"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'novel-covers' AND (SELECT public.has_role((SELECT auth.uid()), 'admin')));