-- Isolated Quick Lists: public links are view-only until a signed-in user joins.
-- This feature never reads from personal workspace snapshots, Money, or Vault tables.
create table if not exists public.one_shared_quick_lists (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.one_shared_quick_list_members (
  list_id uuid not null references public.one_shared_quick_lists(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'editor' check (role in ('owner','editor')),
  joined_at timestamptz not null default now(),
  primary key (list_id,user_id)
);
create table if not exists public.one_shared_quick_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.one_shared_quick_lists(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 180),
  category text not null default '' check (char_length(category) <= 40),
  is_done boolean not null default false,
  sort_order integer not null default 0,
  created_by uuid not null references auth.users(id),
  updated_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.one_shared_quick_list_links (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.one_shared_quick_lists(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  revoked_at timestamptz
);
create index if not exists one_shared_quick_list_items_list_order_idx on public.one_shared_quick_list_items(list_id,sort_order,created_at);
create index if not exists one_shared_quick_list_members_user_idx on public.one_shared_quick_list_members(user_id,list_id);
create index if not exists one_shared_quick_list_links_active_idx on public.one_shared_quick_list_links(token_hash) where revoked_at is null;
alter table public.one_shared_quick_lists enable row level security;
alter table public.one_shared_quick_list_members enable row level security;
alter table public.one_shared_quick_list_items enable row level security;
alter table public.one_shared_quick_list_links enable row level security;
revoke all on public.one_shared_quick_lists,public.one_shared_quick_list_members,public.one_shared_quick_list_items,public.one_shared_quick_list_links from anon,authenticated;
grant select,update,delete on public.one_shared_quick_lists to authenticated;
grant select on public.one_shared_quick_list_members to authenticated;
grant select,insert,update,delete on public.one_shared_quick_list_items to authenticated;
grant select on public.one_shared_quick_list_links to authenticated;
drop policy if exists one_shared_quick_lists_member_read on public.one_shared_quick_lists;
create policy one_shared_quick_lists_member_read on public.one_shared_quick_lists for select to authenticated using (exists(select 1 from public.one_shared_quick_list_members m where m.list_id=id and m.user_id=(select auth.uid())));
drop policy if exists one_shared_quick_lists_owner_update on public.one_shared_quick_lists;
create policy one_shared_quick_lists_owner_update on public.one_shared_quick_lists for update to authenticated using (created_by=(select auth.uid())) with check (created_by=(select auth.uid()));
drop policy if exists one_shared_quick_lists_owner_delete on public.one_shared_quick_lists;
create policy one_shared_quick_lists_owner_delete on public.one_shared_quick_lists for delete to authenticated using (created_by=(select auth.uid()));
drop policy if exists one_shared_quick_list_members_member_read on public.one_shared_quick_list_members;
create policy one_shared_quick_list_members_member_read on public.one_shared_quick_list_members for select to authenticated using (exists(select 1 from public.one_shared_quick_list_members mine where mine.list_id=one_shared_quick_list_members.list_id and mine.user_id=(select auth.uid())));
drop policy if exists one_shared_quick_list_items_member_read on public.one_shared_quick_list_items;
create policy one_shared_quick_list_items_member_read on public.one_shared_quick_list_items for select to authenticated using (exists(select 1 from public.one_shared_quick_list_members m where m.list_id=one_shared_quick_list_items.list_id and m.user_id=(select auth.uid())));
drop policy if exists one_shared_quick_list_items_member_insert on public.one_shared_quick_list_items;
create policy one_shared_quick_list_items_member_insert on public.one_shared_quick_list_items for insert to authenticated with check (created_by=(select auth.uid()) and updated_by=(select auth.uid()) and exists(select 1 from public.one_shared_quick_list_members m where m.list_id=one_shared_quick_list_items.list_id and m.user_id=(select auth.uid())));
drop policy if exists one_shared_quick_list_items_member_update on public.one_shared_quick_list_items;
create policy one_shared_quick_list_items_member_update on public.one_shared_quick_list_items for update to authenticated using (exists(select 1 from public.one_shared_quick_list_members m where m.list_id=one_shared_quick_list_items.list_id and m.user_id=(select auth.uid()))) with check (updated_by=(select auth.uid()) and exists(select 1 from public.one_shared_quick_list_members m where m.list_id=one_shared_quick_list_items.list_id and m.user_id=(select auth.uid())));
drop policy if exists one_shared_quick_list_items_member_delete on public.one_shared_quick_list_items;
create policy one_shared_quick_list_items_member_delete on public.one_shared_quick_list_items for delete to authenticated using (exists(select 1 from public.one_shared_quick_list_members m where m.list_id=one_shared_quick_list_items.list_id and m.user_id=(select auth.uid())));
drop policy if exists one_shared_quick_list_links_owner_read on public.one_shared_quick_list_links;
create policy one_shared_quick_list_links_owner_read on public.one_shared_quick_list_links for select to authenticated using (exists(select 1 from public.one_shared_quick_lists l where l.id=list_id and l.created_by=(select auth.uid())));
create or replace function public.one_guard_shared_quick_list_item() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' and (new.list_id is distinct from old.list_id or new.created_by is distinct from old.created_by) then raise exception 'A list item cannot be moved or reassigned'; end if;
 if char_length(btrim(coalesce(new.title,''))) not between 1 and 180 or char_length(coalesce(new.category,''))>40 then raise exception 'List item text or category is invalid'; end if;
 new.updated_by := (select auth.uid()); new.updated_at := now(); return new;
end; $$;
drop trigger if exists one_shared_quick_list_item_guard on public.one_shared_quick_list_items;
create trigger one_shared_quick_list_item_guard before insert or update on public.one_shared_quick_list_items for each row execute function public.one_guard_shared_quick_list_item();
create or replace function public.one_create_shared_quick_list(p_title text) returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid; v_title text; v_id uuid;
begin
 v_user := (select auth.uid()); v_title := btrim(coalesce(p_title,''));
 if v_user is null or (select auth.jwt()->>'is_anonymous')='true' then raise exception 'Sign in with your One account to create a shared list'; end if;
 if char_length(v_title) not between 1 and 100 then raise exception 'List name must be 1–100 characters'; end if;
 insert into public.one_shared_quick_lists(title,created_by) values(v_title,v_user) returning id into v_id;
 insert into public.one_shared_quick_list_members(list_id,user_id,role) values(v_id,v_user,'owner'); return v_id;
end; $$;
create or replace function public.one_create_shared_quick_list_link(p_list_id uuid) returns text language plpgsql security definer set search_path='' as $$
declare v_user uuid; v_token text; v_hash text;
begin
 v_user := (select auth.uid());
 if v_user is null or (select auth.jwt()->>'is_anonymous')='true' then raise exception 'Sign in to create a share link'; end if;
 if not exists(select 1 from public.one_shared_quick_lists l where l.id=p_list_id and l.created_by=v_user) then raise exception 'Only the list owner can create its share link'; end if;
 v_token := replace(gen_random_uuid()::text||gen_random_uuid()::text||gen_random_uuid()::text,'-','');
 v_hash := encode(extensions.digest(convert_to(v_token,'UTF8'),'sha256'),'hex');
 insert into public.one_shared_quick_list_links(list_id,token_hash,created_by) values(p_list_id,v_hash,v_user); return v_token;
end; $$;
create or replace function public.one_get_shared_quick_list_by_token(p_token text) returns jsonb language plpgsql security definer set search_path='' as $$
declare v_hash text; v_result jsonb;
begin
 if coalesce(p_token,'') !~ '^[a-f0-9]{96}$' then return null; end if;
 v_hash := encode(extensions.digest(convert_to(p_token,'UTF8'),'sha256'),'hex');
 select jsonb_build_object('list',jsonb_build_object('id',l.id,'title',l.title),'items',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'title',i.title,'category',i.category,'is_done',i.is_done,'sort_order',i.sort_order) order by i.sort_order,i.created_at) from public.one_shared_quick_list_items i where i.list_id=l.id),'[]'::jsonb)) into v_result
 from public.one_shared_quick_list_links k join public.one_shared_quick_lists l on l.id=k.list_id
 where k.token_hash=v_hash and k.revoked_at is null and (k.expires_at is null or k.expires_at>now()) order by k.created_at desc limit 1;
 return v_result;
end; $$;
create or replace function public.one_join_shared_quick_list_by_token(p_token text) returns uuid language plpgsql security definer set search_path='' as $$
declare v_user uuid; v_hash text; v_list_id uuid;
begin
 v_user := (select auth.uid());
 if v_user is null or (select auth.jwt()->>'is_anonymous')='true' then raise exception 'Sign in with your One account to edit this shared list'; end if;
 if coalesce(p_token,'') !~ '^[a-f0-9]{96}$' then raise exception 'This share link is invalid'; end if;
 v_hash := encode(extensions.digest(convert_to(p_token,'UTF8'),'sha256'),'hex');
 select list_id into v_list_id from public.one_shared_quick_list_links where token_hash=v_hash and revoked_at is null and (expires_at is null or expires_at>now()) limit 1;
 if v_list_id is null then raise exception 'This share link has expired or was revoked'; end if;
 insert into public.one_shared_quick_list_members(list_id,user_id,role) values(v_list_id,v_user,'editor') on conflict(list_id,user_id) do nothing;
 return v_list_id;
end; $$;
create or replace function public.one_revoke_shared_quick_list_links(p_list_id uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare v_user uuid;
begin
 v_user := (select auth.uid());
 if v_user is null or (select auth.jwt()->>'is_anonymous')='true' then raise exception 'Sign in to manage share links'; end if;
 if not exists(select 1 from public.one_shared_quick_lists l where l.id=p_list_id and l.created_by=v_user) then raise exception 'Only the list owner can revoke share links'; end if;
 update public.one_shared_quick_list_links set revoked_at=now() where list_id=p_list_id and revoked_at is null; return true;
end; $$;
revoke all on function public.one_create_shared_quick_list(text) from public,anon;
grant execute on function public.one_create_shared_quick_list(text) to authenticated;
revoke all on function public.one_create_shared_quick_list_link(uuid) from public,anon;
grant execute on function public.one_create_shared_quick_list_link(uuid) to authenticated;
revoke all on function public.one_get_shared_quick_list_by_token(text) from public;
grant execute on function public.one_get_shared_quick_list_by_token(text) to anon,authenticated;
revoke all on function public.one_join_shared_quick_list_by_token(text) from public,anon;
grant execute on function public.one_join_shared_quick_list_by_token(text) to authenticated;
revoke all on function public.one_revoke_shared_quick_list_links(uuid) from public,anon;
grant execute on function public.one_revoke_shared_quick_list_links(uuid) to authenticated;
alter table public.one_shared_quick_lists replica identity full;
alter table public.one_shared_quick_list_items replica identity full;
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='one_shared_quick_lists') then alter publication supabase_realtime add table public.one_shared_quick_lists; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='one_shared_quick_list_items') then alter publication supabase_realtime add table public.one_shared_quick_list_items; end if;
end $$;