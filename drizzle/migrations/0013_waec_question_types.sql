ALTER TABLE public.questions
  ADD COLUMN IF NOT EXISTS question_type text NOT NULL DEFAULT 'objective';

ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_question_type_check;
ALTER TABLE public.questions ADD CONSTRAINT questions_question_type_check
  CHECK (question_type IN ('objective','theory','practical'));

ALTER TABLE public.questions ALTER COLUMN option_a DROP NOT NULL;
ALTER TABLE public.questions ALTER COLUMN option_b DROP NOT NULL;
ALTER TABLE public.questions ALTER COLUMN correct_option DROP NOT NULL;

ALTER TABLE public.questions DROP CONSTRAINT IF EXISTS questions_objective_fields_check;
ALTER TABLE public.questions ADD CONSTRAINT questions_objective_fields_check CHECK (
  question_type <> 'objective' OR (
    option_a IS NOT NULL AND length(btrim(option_a)) > 0 AND
    option_b IS NOT NULL AND length(btrim(option_b)) > 0 AND
    correct_option IS NOT NULL AND correct_option IN ('A','B','C','D','E')
  )
);