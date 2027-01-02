-- Public link reads now go through the narrowly scoped Edge Function.
-- Remove the exposed SECURITY DEFINER RPC so anon cannot call a database owner function.
drop function if exists public.one_get_shared_quick_list_by_token(text);