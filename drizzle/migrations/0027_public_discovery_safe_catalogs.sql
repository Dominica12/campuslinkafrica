CREATE VIEW public.public_listings AS
SELECT id, type, title, school, location, price, duration, gender_pref, images, description, status, available, created_at, expires_at
FROM public.listings
WHERE status = 'approved' AND available = true AND expires_at IS NOT NULL AND expires_at > now();
REVOKE ALL ON public.public_listings FROM PUBLIC;
GRANT SELECT ON public.public_listings TO anon, authenticated;
COMMENT ON VIEW public.public_listings IS 'Public discovery: active approved listings only; deliberately excludes user_id, WhatsApp, alternative phone and payment/refund fields.';

CREATE VIEW public.public_past_questions AS
SELECT id, school, course, year, price, uploader_name, downloads, status, created_at
FROM public.past_questions
WHERE status = 'approved';
REVOKE ALL ON public.public_past_questions FROM PUBLIC;
GRANT SELECT ON public.public_past_questions TO anon, authenticated;
COMMENT ON VIEW public.public_past_questions IS 'Public discovery: approved past-question products only; deliberately excludes user_id and file_path.';

CREATE VIEW public.public_materials AS
SELECT id, school, category, title, description, price, uploader_name, downloads, status, created_at
FROM public.materials
WHERE status = 'approved';
REVOKE ALL ON public.public_materials FROM PUBLIC;
GRANT SELECT ON public.public_materials TO anon, authenticated;
COMMENT ON VIEW public.public_materials IS 'Public discovery: approved learning-material products only; deliberately excludes user_id, file_path and moderation/private fields.';

CREATE VIEW public.public_reviews AS
SELECT id, user_name, item_type, item_id, rating, comment, status, created_at
FROM public.reviews
WHERE status = 'approved';
REVOKE ALL ON public.public_reviews FROM PUBLIC;
GRANT SELECT ON public.public_reviews TO anon, authenticated;
COMMENT ON VIEW public.public_reviews IS 'Public discovery: approved reviews only; deliberately excludes reviewer user_id.';

REVOKE SELECT ON public.listings FROM anon;
REVOKE SELECT ON public.past_questions FROM anon;
REVOKE SELECT ON public.materials FROM anon;
REVOKE SELECT ON public.reviews FROM anon;