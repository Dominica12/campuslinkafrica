
-- Tighten storage policy: match exact file path from past_questions.file_path
DROP POLICY IF EXISTS "Buyers read purchased PQ files" ON storage.objects;
CREATE POLICY "Buyers read purchased PQ files"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'past-questions'
  AND EXISTS (
    SELECT 1
    FROM public.purchases p
    JOIN public.past_questions pq ON pq.id = p.pq_id
    WHERE p.user_id = auth.uid()
      AND p.status IN ('approved','completed')
      AND p.proof_path IS NOT NULL
      AND pq.file_path = objects.name
  )
);

-- Revoke client-side transaction inserts; only service_role/admin should write
DROP POLICY IF EXISTS "Users insert own transactions" ON public.transactions;
