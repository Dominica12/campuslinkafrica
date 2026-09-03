
REVOKE ALL ON FUNCTION public.expire_suspensions() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_suspended(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_suspension_fields() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_suspensions() TO service_role;
GRANT EXECUTE ON FUNCTION public.is_suspended(uuid) TO service_role;
