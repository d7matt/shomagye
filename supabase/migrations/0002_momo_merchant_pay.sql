-- 0002_momo_merchant_pay.sql
-- MTN MoMo / Airtel Merchant Pay collection & reconciliation tables

create table if not exists public.momo_transactions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  provider text not null check (provider in ('mtn_momo', 'airtel_money')),
  merchant_code text not null,
  external_ref text not null,
  payer_phone text,
  amount_ugx bigint not null check (amount_ugx > 0),
  status text not null default 'pending' check (status in ('pending', 'matched', 'failed', 'reversed')),
  ledger_entry_id uuid references public.ledger_entries(id) on delete set null,
  raw_payload jsonb not null default '{}'::jsonb,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (school_id, provider, external_ref)
);

alter table public.momo_transactions enable row level security;

create policy momo_tenant_select on public.momo_transactions
  for select using (
    school_id = public.current_school_id()
    or public.current_user_role() in ('bursar', 'accountant', 'headteacher', 'director', 'super_admin')
  );

create policy momo_staff_manage on public.momo_transactions
  for all using (
    school_id = public.current_school_id()
    and public.current_user_role() in ('bursar', 'accountant', 'director', 'super_admin')
  );
