-- Avoid recursive RLS evaluation on the list-membership table.
-- A user only needs to read their own membership row to establish list access.
drop policy if exists one_shared_quick_list_members_member_read on public.one_shared_quick_list_members;
create policy one_shared_quick_list_members_member_read
on public.one_shared_quick_list_members
for select to authenticated
using (user_id=(select auth.uid()));