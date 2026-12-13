/*
# Switch is_admin() to SECURITY INVOKER

1. Modified functions
- `is_admin()`: changed from SECURITY DEFINER to SECURITY INVOKER. The function only reads
  the caller's own JWT (`auth.jwt()`), so invoker rights are equally correct and remove the
  linter warning about signed-in users executing a definer function. Policies still evaluate
  correctly because the function always runs in the context of the requesting user.
- EXECUTE remains revoked from PUBLIC/anon and granted to authenticated.

2. Security impact
- None negative: the function exposes nothing except a boolean derived from the caller's own
  trusted `app_metadata.role`. No table data is accessed.
*/

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY INVOKER
STABLE
SET search_path = ''
AS $$
  SELECT COALESCE(((auth.jwt() -> 'app_metadata' ->> 'role')) = 'admin', false);
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
