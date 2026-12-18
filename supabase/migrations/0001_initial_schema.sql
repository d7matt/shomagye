-- 0001_initial_schema.sql
-- Multi-tenant school management SaaS (Uganda) core schema with RLS helpers

create extension if not exists "pgcrypto";

create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique not null,
  region text,
  district text,
  country text not null default 'Uganda',
  currency text not null default 'UGX',
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  school_id uuid not null references public.schools(id) on delete cascade,
  full_name text not null,
  role text not null check (role in (
    'parent', 'teacher', 'bursar', 'accountant',
    'procurement', 'headteacher', 'director', 'super_admin'
  )),
  phone text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  admission_no text not null,
  full_name text not null,
  class_level text not null,
  stream text,
  guardian_profile_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (school_id, admission_no)
);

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

create or replace function public.current_school_id()
returns uuid language sql stable security definer set search_path = public as $$
  select school_id from public.profiles where id = auth.uid() and is_active = true;
$$;

create or replace function public.current_user_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active = true;
$$;

alter table public.schools enable row level security;
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.fee_invoices enable row level security;
alter table public.ledger_entries enable row level security;

create policy schools_tenant_select on public.schools
  for select using (id = public.current_school_id() or public.current_user_role() = 'super_admin');

create policy profiles_tenant_select on public.profiles
  for select using (id = auth.uid() or school_id = public.current_school_id() or public.current_user_role() = 'super_admin');

create policy students_tenant_all on public.students
  for all using (school_id = public.current_school_id() or public.current_user_role() = 'super_admin');

create policy invoices_tenant_all on public.fee_invoices
  for all using (school_id = public.current_school_id() or public.current_user_role() = 'super_admin');

create policy ledger_tenant_select on public.ledger_entries
  for select using (school_id = public.current_school_id() or public.current_user_role() = 'super_admin');
