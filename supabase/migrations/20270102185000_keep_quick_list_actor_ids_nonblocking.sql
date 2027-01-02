-- Keep actor UUIDs as historical attribution only. Their account may be deleted
-- without blocking deletion or destroying shared-list content owned by others.
alter table public.one_shared_quick_list_items
  drop constraint if exists one_shared_quick_list_items_created_by_fkey,
  drop constraint if exists one_shared_quick_list_items_updated_by_fkey;
alter table public.one_shared_quick_list_links
  drop constraint if exists one_shared_quick_list_links_created_by_fkey;