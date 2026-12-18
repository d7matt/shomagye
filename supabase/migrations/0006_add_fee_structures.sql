-- 0006_add_fee_structures.sql

create table if not exists public.fee_structures (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  amount_ugx bigint not null check (amount_ugx >= 0),
  term_label text not null, -- e.g., 'Term 1 2026'
  is_active boolean default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.fee_structures enable row level security;

create policy fee_structures_tenant_all on public.fee_structures
  for all using (school_id = public.current_school_id() or public.current_user_role() = 'super_admin');

-- Add updated_at trigger
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language plpgsql;

create trigger update_fee_structures_updated_at
    before update on public.fee_structures
    for each row
    execute function public.update_updated_at_column();
