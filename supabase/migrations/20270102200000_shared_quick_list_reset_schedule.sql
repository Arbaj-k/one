-- Optional owner-controlled automatic reset schedule for shared Quick Lists.
alter table public.one_shared_quick_lists
  add column if not exists reset_frequency text not null default 'never'
  check (reset_frequency in ('never','daily','weekly','monthly'));
alter table public.one_shared_quick_lists
  add column if not exists reset_next_at timestamptz;
create index if not exists one_shared_quick_lists_due_reset_idx
  on public.one_shared_quick_lists(reset_next_at)
  where reset_frequency <> 'never' and reset_next_at is not null;
