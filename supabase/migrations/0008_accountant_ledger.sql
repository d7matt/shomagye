create table if not exists public.finance_wallets (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  account_number text,
  balance bigint not null default 0 check (balance >= 0),
  created_at timestamptz not null default now(),
  unique(school_id, name)
);

alter table public.finance_wallets
  add column if not exists account_number text;

create table if not exists public.school_expenses (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  amount bigint not null check (amount > 0),
  category text not null,
  payment_method text not null check (payment_method in ('cash', 'bank', 'momo', 'airtel')),
  wallet_id uuid not null references public.finance_wallets(id) on delete restrict,
  term text not null,
  description text,
  recorded_by uuid references public.profiles(id) on delete set null,
  is_reversed boolean not null default false,
  reversal_reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.income_entries (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  amount bigint not null check (amount > 0),
  category text not null,
  income_source text not null check (income_source in ('Uniforms', 'School Van', 'Admission Forms', 'Canteen/Hall Hire')),
  description text,
  received_at date not null default current_date,
  term text not null,
  wallet_id uuid not null references public.finance_wallets(id) on delete restrict,
  recorded_by uuid references public.profiles(id) on delete set null,
  is_reversed boolean not null default false,
  reversal_reason text,
  created_at timestamptz not null default now()
);

alter table public.income_entries
  add column if not exists term text,
  add column if not exists income_source text,
  add column if not exists wallet_id uuid references public.finance_wallets(id) on delete restrict,
  add column if not exists is_reversed boolean not null default false,
  add column if not exists reversal_reason text;

alter table public.finance_wallets enable row level security;
alter table public.school_expenses enable row level security;
alter table public.income_entries enable row level security;

drop policy if exists finance_wallets_tenant_all on public.finance_wallets;
create policy finance_wallets_tenant_all on public.finance_wallets
  for all to authenticated
  using (
    school_id = (select p.school_id from public.profiles p where p.id = auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role::text = 'super_admin'
    )
  )
  with check (
    school_id = (select p.school_id from public.profiles p where p.id = auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role::text = 'super_admin'
    )
  );

drop policy if exists school_expenses_tenant_all on public.school_expenses;
create policy school_expenses_tenant_all on public.school_expenses
  for all to authenticated
  using (
    school_id = (select p.school_id from public.profiles p where p.id = auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role::text = 'super_admin'
    )
  )
  with check (
    school_id = (select p.school_id from public.profiles p where p.id = auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role::text = 'super_admin'
    )
  );

drop policy if exists income_entries_tenant_all on public.income_entries;
create policy income_entries_tenant_all on public.income_entries
  for all to authenticated
  using (
    school_id = (select p.school_id from public.profiles p where p.id = auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role::text = 'super_admin'
    )
  )
  with check (
    school_id = (select p.school_id from public.profiles p where p.id = auth.uid())
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role::text = 'super_admin'
    )
  );