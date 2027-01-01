-- These owner/admin RPCs are only used by signed-in One accounts.
-- Their function bodies already reject anonymous JWTs; removing anon EXECUTE
-- makes that boundary explicit at the database privilege layer as well.
REVOKE EXECUTE ON FUNCTION public.one_is_shared_space_owner(uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.one_remove_shared_space_member(uuid, uuid) FROM anon;
REVOKE EXECUTE ON FUNCTION public.one_update_shared_space(uuid, text, text, boolean) FROM anon;
REVOKE EXECUTE ON FUNCTION public.one_update_shared_space_member_role(uuid, uuid, text) FROM anon;

-- Preserve the intended authenticated and service-role call paths.
GRANT EXECUTE ON FUNCTION public.one_is_shared_space_owner(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.one_remove_shared_space_member(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.one_update_shared_space(uuid, text, text, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.one_update_shared_space_member_role(uuid, uuid, text) TO authenticated, service_role;
