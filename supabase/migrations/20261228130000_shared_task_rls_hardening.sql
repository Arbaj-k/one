-- Harden Shared Workspace task mutations.
create or replace function public.one_guard_shared_task_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.created_by is distinct from (select auth.uid()) then
      raise exception 'Shared tasks must be created by the signed-in account';
    end if;
  else
    if new.space_id is distinct from old.space_id then
      raise exception 'A shared task cannot be moved to another space';
    end if;
    if new.created_by is distinct from old.created_by then
      raise exception 'Task creator cannot be changed';
    end if;
  end if;

  if length(btrim(coalesce(new.title, ''))) < 1 or length(new.title) > 160 then
    raise exception 'Task title must be between 1 and 160 characters';
  end if;
  if new.status not in ('todo', 'in_progress', 'done') then
    raise exception 'Invalid shared task status';
  end if;
  return new;
end;
$$;

drop trigger if exists one_shared_task_guard_mutation on public.one_shared_tasks;
create trigger one_shared_task_guard_mutation
before insert or update on public.one_shared_tasks
for each row execute function public.one_guard_shared_task_mutation();

drop policy if exists one_shared_tasks_delete on public.one_shared_tasks;
create policy one_shared_tasks_delete
on public.one_shared_tasks
for delete
to authenticated
using (
  public.one_is_shared_space_member(space_id)
  and (
    created_by = (select auth.uid())
    or public.one_is_shared_space_admin(space_id)
  )
);

drop policy if exists one_shared_tasks_update on public.one_shared_tasks;
create policy one_shared_tasks_update
on public.one_shared_tasks
for update
to authenticated
using (public.one_is_shared_space_member(space_id))
with check (
  public.one_is_shared_space_member(space_id)
  and (
    assigned_to is null
    or exists (
      select 1 from public.one_shared_space_members m
      where m.space_id = one_shared_tasks.space_id
        and m.user_id = one_shared_tasks.assigned_to
    )
  )
);
