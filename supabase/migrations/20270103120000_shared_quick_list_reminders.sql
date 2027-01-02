-- Optional reminder scheduling for shared Quick List items.
alter table public.one_shared_quick_list_items
  add column if not exists remind_at timestamptz,
  add column if not exists remind_repeat text not null default 'never'
    check (remind_repeat in ('never','daily','weekly','monthly'));
create index if not exists one_shared_quick_list_items_due_reminder_idx
  on public.one_shared_quick_list_items(remind_at)
  where remind_at is not null and is_done = false;
