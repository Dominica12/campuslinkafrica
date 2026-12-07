ALTER VIEW public.public_listings SET (security_invoker = true);
ALTER VIEW public.public_past_questions SET (security_invoker = true);
ALTER VIEW public.public_materials SET (security_invoker = true);
ALTER VIEW public.public_reviews SET (security_invoker = true);
ALTER VIEW public.public_store_products SET (security_invoker = true);

GRANT SELECT (id, type, title, school, location, price, duration, gender_pref, images, description, status, available, created_at, expires_at) ON public.listings TO anon;
GRANT SELECT (id, school, course, year, price, uploader_name, downloads, status, created_at) ON public.past_questions TO anon;
GRANT SELECT (id, school, category, title, description, price, uploader_name, downloads, status, created_at) ON public.materials TO anon;
GRANT SELECT (id, user_name, item_type, item_id, rating, comment, status, created_at) ON public.reviews TO anon;
GRANT SELECT (id, name, kind, category, session, description, price, duration_months, sort_order, created_at, updated_at, store_exam, active) ON public.exam_products TO anon;

CREATE POLICY "Anonymous visitors see approved PQs"
ON public.past_questions FOR SELECT
TO anon
USING (status = 'approved');

DROP POLICY "Anyone sees active products" ON public.exam_products;
CREATE POLICY "Anyone sees active products"
ON public.exam_products FOR SELECT
TO anon, authenticated
USING (active);