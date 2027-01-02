-- Idempotent, account-scoped ingestion for the optional Android SMS companion.
begin;

create table if not exists public.bank_sms_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  fingerprint text not null check (length(fingerprint) between 32 and 128),
  upi_reference text not null default '',
  amount numeric(14,2) not null check (amount > 0 and amount <= 10000000),
  direction text not null check (direction in ('debit','credit')),
  merchant text not null default 'UPI transaction',
  transaction_at timestamptz not null,
  sms_sender text not null default '',
  expense_id text not null,
  created_at timestamptz not null default now(),
  constraint bank_sms_transactions_user_fingerprint_unique unique(user_id,fingerprint)
);

create index if not exists bank_sms_transactions_user_created_idx
  on public.bank_sms_transactions(user_id,created_at desc);
alter table public.bank_sms_transactions enable row level security;
alter table public.bank_sms_transactions force row level security;
revoke all on public.bank_sms_transactions from public,anon,authenticated;
grant select,insert,update,delete on public.bank_sms_transactions to service_role;

create or replace function public.ingest_bank_sms_transaction(
  p_user_id uuid,
  p_fingerprint text,
  p_upi_reference text,
  p_amount numeric,
  p_direction text,
  p_merchant text,
  p_transaction_at timestamptz,
  p_sms_sender text
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_expense_id text := gen_random_uuid()::text;
  v_inserted_id uuid;
  v_expense jsonb;
begin
  if p_user_id is null
     or p_fingerprint is null or length(p_fingerprint) < 32 or length(p_fingerprint) > 128
     or p_amount is null or p_amount <= 0 or p_amount > 10000000
     or p_direction not in ('debit','credit')
     or p_transaction_at is null then
    raise exception 'Invalid bank SMS transaction';
  end if;

  insert into public.bank_sms_transactions(
    user_id,fingerprint,upi_reference,amount,direction,merchant,transaction_at,sms_sender,expense_id
  ) values (
    p_user_id,p_fingerprint,left(coalesce(p_upi_reference,''),100),p_amount,p_direction,
    left(coalesce(nullif(trim(p_merchant),''),'UPI transaction'),120),p_transaction_at,
    left(coalesce(p_sms_sender,''),40),v_expense_id
  )
  on conflict do nothing
  returning id into v_inserted_id;

  if v_inserted_id is null then
    return jsonb_build_object('inserted',false,'duplicate',true);
  end if;

  v_expense := jsonb_build_object(
    'id','bank-sms-' || v_inserted_id::text,
    'description',left(coalesce(nullif(trim(p_merchant),''),'UPI transaction'),120),
    'amount',p_amount,
    'category','Bank / UPI',
    'kind',case when p_direction='credit' then 'income' else 'expense' end,
    'date',(p_transaction_at at time zone 'Asia/Kolkata')::date::text,
    'source','bank_sms',
    'bankSmsFingerprint',p_fingerprint,
    'upiReference',left(coalesce(p_upi_reference,''),100),
    'created',floor(extract(epoch from clock_timestamp())*1000)::bigint,
    'updated',floor(extract(epoch from clock_timestamp())*1000)::bigint
  );

  insert into public.user_workspaces(user_id,workspace_data,schema_version,revision,updated_at)
  values(
    p_user_id,
    jsonb_build_object('expenses',jsonb_build_array(v_expense)),
    1,1,clock_timestamp()
  )
  on conflict(user_id) do update set
    workspace_data = jsonb_set(
      case
        when jsonb_typeof(coalesce(public.user_workspaces.workspace_data->'expenses','[]'::jsonb))='array'
          then coalesce(public.user_workspaces.workspace_data,'{}'::jsonb)
        else jsonb_set(coalesce(public.user_workspaces.workspace_data,'{}'::jsonb),'{expenses}','[]'::jsonb,true)
      end,
      '{expenses}',
      (case when jsonb_typeof(public.user_workspaces.workspace_data->'expenses')='array' then public.user_workspaces.workspace_data->'expenses' else '[]'::jsonb end) || jsonb_build_array(v_expense),
      true
    ),
    revision = public.user_workspaces.revision + 1,
    updated_at = clock_timestamp();

  return jsonb_build_object('inserted',true,'duplicate',false,'transaction_id',v_inserted_id);
end;
$$;

revoke all on function public.ingest_bank_sms_transaction(uuid,text,text,numeric,text,text,timestamptz,text) from public,anon,authenticated;
grant execute on function public.ingest_bank_sms_transaction(uuid,text,text,numeric,text,text,timestamptz,text) to service_role;

commit;
