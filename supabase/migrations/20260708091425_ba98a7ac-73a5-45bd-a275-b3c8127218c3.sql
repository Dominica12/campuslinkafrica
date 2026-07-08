
-- Listing payment fees + 30-day expiry
ALTER TABLE public.listings
  ADD COLUMN IF NOT EXISTS listing_fee integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'unpaid',
  ADD COLUMN IF NOT EXISTS payment_proof_path text,
  ADD COLUMN IF NOT EXISTS payment_submitted_at timestamptz,
  ADD COLUMN IF NOT EXISTS payment_approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS activated_at timestamptz,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz,
  ADD COLUMN IF NOT EXISTS rejection_reason text;

-- Replace public policy to require unexpired
DROP POLICY IF EXISTS "Public sees approved listings" ON public.listings;
CREATE POLICY "Public sees approved listings" ON public.listings
  FOR SELECT
  USING (
    status = 'approved'
    AND available = true
    AND expires_at IS NOT NULL
    AND expires_at > now()
  );
