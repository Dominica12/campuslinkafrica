CREATE VIEW public.public_store_products AS
SELECT id, name, kind, category, session, description, price, duration_months, sort_order, created_at, updated_at, store_exam
FROM public.exam_products
WHERE active = true;
REVOKE ALL ON public.public_store_products FROM PUBLIC;
GRANT SELECT ON public.public_store_products TO anon, authenticated;
COMMENT ON VIEW public.public_store_products IS 'Public discovery: active Store products only; excludes active flag and administration-only row controls.';
REVOKE SELECT ON public.exam_products FROM anon;