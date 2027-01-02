create table if not exists public.one_shared_quick_list_activity (
 id uuid primary key default gen_random_uuid(),
 list_id uuid not null references public.one_shared_quick_lists(id) on delete cascade,
 actor_id uuid,
 action text not null check (action in ('item_added','item_checked','item_unchecked','item_removed','item_edited')),
 item_title text not null,
 created_at timestamptz not null default now()
);
create index if not exists one_shared_quick_list_activity_list_created_idx
 on public.one_shared_quick_list_activity(list_id, created_at desc);
alter table public.one_shared_quick_list_activity enable row level security;
drop policy if exists one_shared_quick_list_activity_member_read on public.one_shared_quick_list_activity;
create policy one_shared_quick_list_activity_member_read
 on public.one_shared_quick_list_activity for select to authenticated
 using (exists (
   select 1 from public.one_shared_quick_list_members m
   where m.list_id=one_shared_quick_list_activity.list_id and m.user_id=(select auth.uid())
 ));
revoke all on public.one_shared_quick_list_activity from anon, authenticated;
grant select on public.one_shared_quick_list_activity to authenticated;
create or replace function public.one_log_shared_quick_list_activity()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
declare
 v_actor uuid;
 v_action text;
 v_title text;
 v_list uuid;
begin
 if tg_op='INSERT' then
   v_actor:=new.created_by;
   v_action:='item_added';
   v_title:=new.title;
   v_list:=new.list_id;
 elsif tg_op='DELETE' then
   v_actor:=coalesce(old.updated_by,old.created_by);
   v_action:='item_removed';
   v_title:=old.title;
   v_list:=old.list_id;
 else
   if new.is_done is distinct from old.is_done then
     v_action:=case when new.is_done then 'item_checked' else 'item_unchecked' end;
   elsif new.title is distinct from old.title or new.category is distinct from old.category then
     v_action:='item_edited';
   else
     return new;
   end if;
   v_actor:=coalesce(new.updated_by,new.created_by);
   v_title:=new.title;
   v_list:=new.list_id;
 end if;
 insert into public.one_shared_quick_list_activity(list_id,actor_id,action,item_title)
 values(v_list,v_actor,v_action,v_title);
 if tg_op='DELETE' then return old; end if;
 return new;
end;
$$;
revoke all on function public.one_log_shared_quick_list_activity() from public,anon,authenticated;
drop trigger if exists one_shared_quick_list_activity_log on public.one_shared_quick_list_items;
create trigger one_shared_quick_list_activity_log
 after insert or update or delete on public.one_shared_quick_list_items
 for each row execute function public.one_log_shared_quick_list_activity();