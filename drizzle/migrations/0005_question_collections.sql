CREATE TABLE public.question_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL CHECK (length(btrim(subject)) > 0),
  exam_type text NOT NULL CHECK (exam_type IN ('JAMB', 'WAEC')),
  exam_year integer NOT NULL CHECK (exam_year BETWEEN 1000 AND 9999),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.question_collections TO authenticated;
GRANT ALL ON public.question_collections TO service_role;
ALTER TABLE public.question_collections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read question collections" ON public.question_collections FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins add question collections" ON public.question_collections FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));