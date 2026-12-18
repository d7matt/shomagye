-- 0004_live_schema_fixes.sql
-- Idempotent migration capturing live schema fixes for schoolpay, momo, invoices, and ledger.

-- 1. schoolpay_import_batches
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

-- 2. schoolpay_transactions
create table if not exists public.schoolpay_transactions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  batch_id uuid references public.schoolpay_import_batches(id) on delete set null,
  schoolpay_receipt_no text not null,
  student_payment_code text not null,
  student_id uuid references public.students(id) on delete set null,
  amount_ugx bigint not null check (amount_ugx > 0),
  payment_channel text default 'schoolpay',
  paid_at timestamptz not null,
  reconciliation_status text not null default 'unmatched'
    check (reconciliation_status in ('matched', 'unmatched', 'duplicate', 'void')),
  ledger_entry_id uuid references public.ledger_entries(id) on delete set null,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (school_id, schoolpay_receipt_no)
);

-- Ensure columns exist if table was already created
alter table public.schoolpay_transactions add column if not exists batch_id uuid references public.schoolpay_import_batches(id) on delete set null;
alter table public.schoolpay_transactions add column if not exists student_payment_code text;
alter table public.schoolpay_transactions add column if not exists student_id uuid references public.students(id) on delete set null;
alter table public.schoolpay_transactions add column if not exists payment_channel text default 'schoolpay';
alter table public.schoolpay_transactions add column if not exists paid_at timestamptz;
alter table public.schoolpay_transactions add column if not exists reconciliation_status text not null default 'unmatched';
alter table public.schoolpay_transactions add column if not exists ledger_entry_id uuid references public.ledger_entries(id) on delete set null;
alter table public.schoolpay_transactions add column if not exists raw_payload jsonb not null default '{}'::jsonb;
alter table public.schoolpay_transactions add column if not exists created_at timestamptz not null default now();

-- 3. momo_transactions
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

-- 4. fee_invoices
create table if not exists public.fee_invoices (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  term_label text not null,
  amount_ugx bigint not null check (amount_ugx >= 0),
  balance_ugx bigint not null check (balance_ugx >= 0),
  status text not null default 'pending' check (status in ('pending', 'partial', 'paid', 'void')),
  due_date date,
  created_at timestamptz not null default now()
);

-- 5. ledger_entries
create table if not exists public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid references public.students(id) on delete set null,
  invoice_id uuid references public.fee_invoices(id) on delete set null,
  channel text not null check (channel in ('cash', 'bank', 'momo_pay', 'schoolpay')),
  direction text not null check (direction in ('credit', 'debit')),
  amount_ugx bigint not null check (amount_ugx > 0),
  reference text not null,
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

notify pgrst, 'reload schema';
