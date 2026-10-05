-- Rejection audit + refunds
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS rejected_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejected_by uuid,
  ADD COLUMN IF NOT EXISTS refund_status text NOT NULL DEFAULT 'none',
  ADD COLUMN IF NOT EXISTS refund_amount integer,
  ADD COLUMN IF NOT EXISTS refund_reference text,
  ADD COLUMN IF NOT EXISTS refund_notes text,
  ADD COLUMN IF NOT EXISTS refund_date timestamptz,
  ADD COLUMN IF NOT EXISTS refund_by uuid,
  ADD COLUMN IF NOT EXISTS refund_initiated_at timestamptz;
ALTER TABLE public.listings ADD CONSTRAINT listings_refund_status_check CHECK (refund_status IN ('none','refund_pending','refunded'));
ALTER TABLE public.past_questions ADD COLUMN IF NOT EXISTS rejected_at timestamptz, ADD COLUMN IF NOT EXISTS rejected_by uuid;
ALTER TABLE public.materials ADD COLUMN IF NOT EXISTS rejected_at timestamptz, ADD COLUMN IF NOT EXISTS rejected_by uuid;

CREATE OR REPLACE FUNCTION public.stamp_rejection()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'rejected' AND OLD.status IS DISTINCT FROM 'rejected' THEN
    NEW.rejected_at := now();
    NEW.rejected_by := auth.uid();
  ELSIF NEW.status <> 'rejected' AND OLD.status = 'rejected' THEN
    NEW.rejected_at := NULL;
    NEW.rejected_by := NULL;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER stamp_rejection_listings BEFORE UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.stamp_rejection();
CREATE TRIGGER stamp_rejection_pq BEFORE UPDATE ON public.past_questions FOR EACH ROW EXECUTE FUNCTION public.stamp_rejection();
CREATE TRIGGER stamp_rejection_materials BEFORE UPDATE ON public.materials FOR EACH ROW EXECUTE FUNCTION public.stamp_rejection();

-- Only admins may change refund / rejection audit fields on listings
CREATE OR REPLACE FUNCTION public.protect_listing_admin_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.refund_status := OLD.refund_status; NEW.refund_amount := OLD.refund_amount;
    NEW.refund_reference := OLD.refund_reference; NEW.refund_notes := OLD.refund_notes;
    NEW.refund_date := OLD.refund_date; NEW.refund_by := OLD.refund_by;
    NEW.refund_initiated_at := OLD.refund_initiated_at;
    NEW.rejected_by := OLD.rejected_by;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER protect_listing_admin_fields_trg BEFORE UPDATE ON public.listings FOR EACH ROW EXECUTE FUNCTION public.protect_listing_admin_fields();

-- Reports can target comments
ALTER TABLE public.reports DROP CONSTRAINT reports_type_check;
ALTER TABLE public.reports ADD CONSTRAINT reports_type_check CHECK (type IN ('listing','roommate','past-question','user','comment'));

-- Listing Q&A
CREATE TABLE public.listing_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  parent_id uuid REFERENCES public.listing_comments(id) ON DELETE CASCADE,
  author_name text NOT NULL DEFAULT 'Student',
  is_lister boolean NOT NULL DEFAULT false,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 400),
  hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX listing_comments_listing_idx ON public.listing_comments(listing_id, created_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.listing_comments TO authenticated;
GRANT ALL ON public.listing_comments TO service_role;
ALTER TABLE public.listing_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View comments on visible listings" ON public.listing_comments FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR (NOT hidden AND EXISTS (SELECT 1 FROM public.listings l WHERE l.id = listing_id)));
CREATE POLICY "Post comments" ON public.listing_comments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND NOT public.is_suspended(auth.uid()) AND EXISTS (SELECT 1 FROM public.listings l WHERE l.id = listing_id));
CREATE POLICY "Delete own comments or admin" ON public.listing_comments FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Admins moderate comments" ON public.listing_comments FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.prepare_listing_comment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _owner uuid; _title text; _parent_user uuid; _parent_listing uuid;
BEGIN
  SELECT user_id, title INTO _owner, _title FROM public.listings WHERE id = NEW.listing_id;
  NEW.is_lister := (_owner = NEW.user_id);
  NEW.author_name := coalesce((SELECT name FROM public.profiles WHERE id = NEW.user_id), 'Student');
  NEW.hidden := false;
  NEW.body := btrim(NEW.body);
  IF NEW.parent_id IS NOT NULL THEN
    SELECT user_id, listing_id INTO _parent_user, _parent_listing FROM public.listing_comments WHERE id = NEW.parent_id;
    IF _parent_listing IS DISTINCT FROM NEW.listing_id THEN RAISE EXCEPTION 'Invalid reply'; END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER prepare_listing_comment_trg BEFORE INSERT ON public.listing_comments FOR EACH ROW EXECUTE FUNCTION public.prepare_listing_comment();

CREATE OR REPLACE FUNCTION public.notify_listing_comment()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _owner uuid; _title text; _parent_user uuid;
BEGIN
  SELECT user_id, title INTO _owner, _title FROM public.listings WHERE id = NEW.listing_id;
  IF _owner IS NOT NULL AND _owner <> NEW.user_id THEN
    INSERT INTO public.notifications(user_id, type, title, body, link)
    VALUES (_owner, 'listing_comment', 'New question on your listing', NEW.author_name || ' on "' || _title || '": ' || NEW.body, '/listings/' || NEW.listing_id);
  END IF;
  IF NEW.parent_id IS NOT NULL THEN
    SELECT user_id INTO _parent_user FROM public.listing_comments WHERE id = NEW.parent_id;
    IF _parent_user IS NOT NULL AND _parent_user <> NEW.user_id AND _parent_user IS DISTINCT FROM _owner THEN
      INSERT INTO public.notifications(user_id, type, title, body, link)
      VALUES (_parent_user, 'listing_comment', CASE WHEN NEW.is_lister THEN 'The lister replied to you' ELSE 'New reply to your comment' END,
        NEW.author_name || ': ' || NEW.body, '/listings/' || NEW.listing_id);
    END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER notify_listing_comment_trg AFTER INSERT ON public.listing_comments FOR EACH ROW EXECUTE FUNCTION public.notify_listing_comment();