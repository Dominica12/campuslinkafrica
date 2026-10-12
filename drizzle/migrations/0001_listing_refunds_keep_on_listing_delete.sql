ALTER TABLE public.listing_refunds ALTER COLUMN listing_id DROP NOT NULL;
ALTER TABLE public.listing_refunds DROP CONSTRAINT IF EXISTS listing_refunds_listing_id_fkey;
ALTER TABLE public.listing_refunds ADD CONSTRAINT listing_refunds_listing_id_fkey FOREIGN KEY (listing_id) REFERENCES public.listings(id) ON DELETE SET NULL;