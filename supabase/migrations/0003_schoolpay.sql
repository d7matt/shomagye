-- 0003_schoolpay.sql
-- SchoolPay webhook events, CSV batch imports, and reconciliation queue

create table if not exists public.schoolpay_import_batches (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  source text not null check (source in ('webhook', 'csv_import')),
  file_name text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  total_rows int not null default 0,
  matched_rows int not null default 0,
  unmatched_rows int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.schoolpay_transactions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  batch_id uuid references public.schoolpay_import_batches(id) on delete set null,
  schoolpay_receipt_no text not null,
  student_payment_code text not null,
  student_id uuid references public.students(id) on delete set null,
  amount_ugx bigint not null check (amount_ugx > 0),
  payment_channel text,
  paid_at timestamptz not null,
  reconciliation_status text not null default 'unmatched'
    check (reconciliation_status in ('matched', 'unmatched', 'duplicate', 'void')),
  ledger_entry_id uuid references public.ledger_entries(id) on delete set null,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (school_id, schoolpay_receipt_no)
);

alter table public.schoolpay_import_batches enable row level security;
alter table public.schoolpay_transactions enable row level security;

create policy schoolpay_batches_tenant on public.schoolpay_import_batches
  for all using (
    school_id = public.current_school_id()
    and public.current_user_role() in ('bursar', 'accountant', 'headteacher', 'director', 'super_admin')
  );

create policy schoolpay_tx_tenant on public.schoolpay_transactions
  for all using (
    school_id = public.current_school_id()
    and public.current_user_role() in ('bursar', 'accountant', 'headteacher', 'director', 'super_admin')
  );
