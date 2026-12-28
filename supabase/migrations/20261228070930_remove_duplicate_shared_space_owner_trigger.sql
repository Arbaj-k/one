-- Remove the duplicate owner-membership trigger created during workspace verification.
-- The original one_shared_space_owner_membership trigger remains responsible for
-- adding the creator to one_shared_space_members after a shared space is created.
drop trigger if exists one_shared_spaces_add_owner on public.one_shared_spaces;
