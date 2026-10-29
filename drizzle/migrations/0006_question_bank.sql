ALTER TABLE public.question_collections ADD COLUMN status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published'));
ALTER TABLE public.question_collections ADD COLUMN created_by uuid DEFAULT auth.uid();
ALTER TABLE public.question_collections ADD COLUMN created_by_name text;
GRANT UPDATE, DELETE ON public.question_collections TO authenticated;
CREATE POLICY "Admins update question collections" ON public.question_collections FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete question collections" ON public.question_collections FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.question_references (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL REFERENCES public.question_collections(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(btrim(title)) > 0),
  kind text NOT NULL DEFAULT 'passage' CHECK (kind IN ('passage','instruction','diagram','other')),
  content text NOT NULL CHECK (length(btrim(content)) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.question_references TO authenticated;
GRANT ALL ON public.question_references TO service_role;
ALTER TABLE public.question_references ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage question references" ON public.question_references FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id uuid NOT NULL REFERENCES public.question_collections(id) ON DELETE CASCADE,
  reference_id uuid REFERENCES public.question_references(id) ON DELETE SET NULL,
  position integer NOT NULL DEFAULT 0,
  body text NOT NULL CHECK (length(btrim(body)) > 0),
  option_a text NOT NULL CHECK (length(btrim(option_a)) > 0),
  option_b text NOT NULL CHECK (length(btrim(option_b)) > 0),
  option_c text,
  option_d text,
  option_e text,
  correct_option text NOT NULL CHECK (correct_option IN ('A','B','C','D','E')),
  explanation text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX questions_collection_idx ON public.questions(collection_id, position);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.questions TO authenticated;
GRANT ALL ON public.questions TO service_role;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage questions" ON public.questions FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));