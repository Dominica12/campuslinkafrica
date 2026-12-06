ALTER TABLE public.jamb_novels ADD COLUMN IF NOT EXISTS exam_applicability text;
ALTER TABLE public.jamb_novels ADD CONSTRAINT jamb_novels_exam_applicability_check CHECK (exam_applicability IS NULL OR exam_applicability IN ('JAMB','WAEC','BOTH'));
ALTER TABLE public.jamb_novels ADD CONSTRAINT jamb_novels_published_needs_applicability CHECK (status <> 'published' OR exam_applicability IS NOT NULL) NOT VALID;
COMMENT ON COLUMN public.jamb_novels.exam_applicability IS 'Which examinations the novel applies to: JAMB, WAEC or BOTH. Required before publishing.';
ALTER TABLE public.jamb_cbt_attempts ADD COLUMN IF NOT EXISTS exam text NOT NULL DEFAULT 'JAMB';
ALTER TABLE public.jamb_cbt_attempts ADD CONSTRAINT jamb_cbt_attempts_exam_check CHECK (exam IN ('JAMB','WAEC'));
CREATE INDEX IF NOT EXISTS jamb_cbt_attempts_user_exam_idx ON public.jamb_cbt_attempts (user_id, exam, completed_at DESC);