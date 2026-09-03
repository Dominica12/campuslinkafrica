
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS suspended_at timestamptz,
  ADD COLUMN IF NOT EXISTS suspended_until timestamptz,
  ADD COLUMN IF NOT EXISTS suspension_reason text,
  ADD COLUMN IF NOT EXISTS suspension_revoked_at timestamptz,
  ADD COLUMN IF NOT EXISTS suspension_ended_at timestamptz;

CREATE OR REPLACE FUNCTION public.is_suspended(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = _user_id
      AND p.suspended = true
      AND (p.suspended_until IS NULL OR p.suspended_until > now())
  )
$$;

-- Automatically lift expired suspensions and notify the affected users
CREATE OR REPLACE FUNCTION public.expire_suspensions()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r record;
  n integer := 0;
BEGIN
  FOR r IN
    SELECT id FROM public.profiles
    WHERE suspended = true AND suspended_until IS NOT NULL AND suspended_until <= now()
  LOOP
    UPDATE public.profiles
      SET suspended = false, suspension_ended_at = now()
      WHERE id = r.id;
    INSERT INTO public.notifications (user_id, type, title, body)
      VALUES (r.id, 'account_status', 'Suspension ended',
        'Your CampusLink suspension has ended. Your account is now active and you can continue using CampusLink.');
    n := n + 1;
  END LOOP;
  RETURN n;
END;
$$;

GRANT EXECUTE ON FUNCTION public.expire_suspensions() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.is_suspended(uuid) TO authenticated, anon;

-- Users must not be able to change their own suspension state
CREATE OR REPLACE FUNCTION public.protect_suspension_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.suspended := OLD.suspended;
    NEW.suspended_at := OLD.suspended_at;
    NEW.suspended_until := OLD.suspended_until;
    NEW.suspension_reason := OLD.suspension_reason;
    NEW.suspension_revoked_at := OLD.suspension_revoked_at;
    NEW.suspension_ended_at := OLD.suspension_ended_at;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_suspension_fields_trg ON public.profiles;
CREATE TRIGGER protect_suspension_fields_trg
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_suspension_fields();

-- Block suspended accounts at the database authorization level
DROP POLICY IF EXISTS "Owners insert listings" ON public.listings;
CREATE POLICY "Owners insert listings" ON public.listings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND NOT public.is_suspended(auth.uid()));

DROP POLICY IF EXISTS "Owners insert PQs" ON public.past_questions;
CREATE POLICY "Owners insert PQs" ON public.past_questions FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND NOT public.is_suspended(auth.uid()));

DROP POLICY IF EXISTS "Users can insert their own materials (pending)" ON public.materials;
CREATE POLICY "Users can insert their own materials (pending)" ON public.materials FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pending' AND NOT public.is_suspended(auth.uid()));

DROP POLICY IF EXISTS "Buyers insert own purchases" ON public.purchases;
CREATE POLICY "Buyers insert own purchases" ON public.purchases FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'pending' AND NOT public.is_suspended(auth.uid()));

DROP POLICY IF EXISTS "Users create their own reviews (pending)" ON public.reviews;
CREATE POLICY "Users create their own reviews (pending)" ON public.reviews FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pending' AND NOT public.is_suspended(auth.uid()));
