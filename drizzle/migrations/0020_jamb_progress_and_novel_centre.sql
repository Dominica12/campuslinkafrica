CREATE TABLE public.jamb_cbt_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  subjects text[] NOT NULL,
  total_questions integer NOT NULL CHECK (total_questions > 0),
  attempted_questions integer NOT NULL CHECK (attempted_questions >= 0),
  correct_answers integer NOT NULL CHECK (correct_answers >= 0),
  incorrect_answers integer NOT NULL CHECK (incorrect_answers >= 0),
  score integer NOT NULL CHECK (score >= 0),
  percentage numeric(5,2) NOT NULL CHECK (percentage >= 0 AND percentage <= 100),
  question_results jsonb NOT NULL CHECK (jsonb_typeof(question_results) = 'array'),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (attempted_questions <= total_questions),
  CHECK (correct_answers <= attempted_questions),
  CHECK (incorrect_answers = attempted_questions - correct_answers),
  CHECK (score = correct_answers)
);
GRANT SELECT ON public.jamb_cbt_attempts TO authenticated;
GRANT ALL ON public.jamb_cbt_attempts TO service_role;
ALTER TABLE public.jamb_cbt_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read own JAMB progress" ON public.jamb_cbt_attempts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX jamb_cbt_attempts_user_completed_idx ON public.jamb_cbt_attempts (user_id, completed_at desc);

CREATE TABLE public.jamb_novels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  title text NOT NULL CHECK (length(btrim(title)) > 0),
  exam_year integer NOT NULL CHECK (exam_year >= 2000),
  author text,
  overview text,
  study_instructions text,
  characters_content text,
  themes_content text,
  cover_path text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jamb_novels TO authenticated;
GRANT ALL ON public.jamb_novels TO service_role;
ALTER TABLE public.jamb_novels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published novels or admin access" ON public.jamb_novels FOR SELECT TO authenticated USING (status = 'published' OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins add novels" ON public.jamb_novels FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins edit novels" ON public.jamb_novels FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete novels" ON public.jamb_novels FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.jamb_novel_chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  novel_id uuid NOT NULL REFERENCES public.jamb_novels(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(btrim(title)) > 0),
  position integer NOT NULL CHECK (position > 0),
  summary text,
  important_events text,
  characters text,
  themes text,
  key_lessons text,
  revision_notes text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jamb_novel_chapters TO authenticated;
GRANT ALL ON public.jamb_novel_chapters TO service_role;
ALTER TABLE public.jamb_novel_chapters ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published chapters or admin access" ON public.jamb_novel_chapters FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')) OR (status = 'published' AND novel_id IN (SELECT id FROM public.jamb_novels WHERE status = 'published')));
CREATE POLICY "Admins add novel chapters" ON public.jamb_novel_chapters FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins edit novel chapters" ON public.jamb_novel_chapters FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete novel chapters" ON public.jamb_novel_chapters FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX jamb_novel_chapters_novel_position_idx ON public.jamb_novel_chapters (novel_id, position);

CREATE TABLE public.jamb_novel_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  novel_id uuid NOT NULL REFERENCES public.jamb_novels(id) ON DELETE CASCADE,
  chapter_id uuid REFERENCES public.jamb_novel_chapters(id) ON DELETE SET NULL,
  category text NOT NULL CHECK (category IN ('plot_events', 'characters_relationships', 'setting', 'themes_lessons', 'vocabulary_expressions', 'literary_interpretation', 'general_revision')),
  difficulty text NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  body text NOT NULL CHECK (length(btrim(body)) > 0),
  option_a text NOT NULL CHECK (length(btrim(option_a)) > 0),
  option_b text NOT NULL CHECK (length(btrim(option_b)) > 0),
  option_c text NOT NULL CHECK (length(btrim(option_c)) > 0),
  option_d text NOT NULL CHECK (length(btrim(option_d)) > 0),
  correct_option text NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
  explanation text,
  position integer NOT NULL DEFAULT 1 CHECK (position > 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.jamb_novel_questions TO authenticated;
GRANT ALL ON public.jamb_novel_questions TO service_role;
ALTER TABLE public.jamb_novel_questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read novel questions" ON public.jamb_novel_questions FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins add novel questions" ON public.jamb_novel_questions FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins edit novel questions" ON public.jamb_novel_questions FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin'))) WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete novel questions" ON public.jamb_novel_questions FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE INDEX jamb_novel_questions_novel_status_idx ON public.jamb_novel_questions (novel_id, status, position);
CREATE INDEX jamb_novel_questions_chapter_idx ON public.jamb_novel_questions (chapter_id);

CREATE TABLE public.jamb_novel_quiz_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  novel_id uuid REFERENCES public.jamb_novels(id) ON DELETE SET NULL,
  chapter_id uuid REFERENCES public.jamb_novel_chapters(id) ON DELETE SET NULL,
  novel_title text NOT NULL,
  chapter_title text,
  quiz_scope text NOT NULL CHECK (quiz_scope IN ('chapter', 'mixed')),
  completed_at timestamptz NOT NULL DEFAULT now(),
  total_questions integer NOT NULL CHECK (total_questions > 0),
  correct_answers integer NOT NULL CHECK (correct_answers >= 0 AND correct_answers <= total_questions),
  incorrect_answers integer NOT NULL CHECK (incorrect_answers = total_questions - correct_answers),
  score integer NOT NULL CHECK (score = correct_answers),
  percentage numeric(5,2) NOT NULL CHECK (percentage >= 0 AND percentage <= 100),
  question_results jsonb NOT NULL CHECK (jsonb_typeof(question_results) = 'array'),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.jamb_novel_quiz_attempts TO authenticated;
GRANT ALL ON public.jamb_novel_quiz_attempts TO service_role;
ALTER TABLE public.jamb_novel_quiz_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Students read own novel quiz history" ON public.jamb_novel_quiz_attempts FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX jamb_novel_quiz_attempts_user_completed_idx ON public.jamb_novel_quiz_attempts (user_id, completed_at desc);
CREATE INDEX jamb_novel_quiz_attempts_novel_idx ON public.jamb_novel_quiz_attempts (novel_id);
CREATE INDEX jamb_novel_quiz_attempts_chapter_idx ON public.jamb_novel_quiz_attempts (chapter_id);