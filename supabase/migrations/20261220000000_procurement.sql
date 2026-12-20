create table if not exists public.procurements (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  lpo_number text not null,
  department text not null,
  supplier_name text not null,
  supplier_phone text,
  term text not null,
  notes text,
  total_amount bigint not null default 0,
  status text not null default 'pending_approval' check (status in ('pending_approval', 'approved', 'rejected', 'delivered_paid')),
  requested_by_name text not null,
  requested_by_id uuid references public.profiles(id) on delete set null,
  approved_by_name text,
  approved_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  unique(school_id, lpo_number)
);

create table if not exists public.procurement_items (
  id uuid primary key default gen_random_uuid(),
  procurement_id uuid not null references public.procurements(id) on delete cascade,
  item_name text not null,
  quantity integer not null check (quantity > 0),
  unit text not null,
  unit_price bigint not null check (unit_price >= 0),
  total_price bigint not null check (total_price >= 0)
);

alter table public.procurements enable row level security;
alter table public.procurement_items enable row level security;

create policy procurements_tenant_all on public.procurements
  for all to authenticated
  using (
    school_id = (select p.school_id from public.profiles p where p.id = auth.uid())
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role::text = 'super_admin')
  )
  with check (
    school_id = (select p.school_id from public.profiles p where p.id = auth.uid())
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role::text = 'super_admin')
  );

create policy procurement_items_tenant_all on public.procurement_items
  for all to authenticated
  using (
    exists (
      select 1 from public.procurements p
      where p.id = procurement_items.procurement_id
      and (
        p.school_id = (select prof.school_id from public.profiles prof where prof.id = auth.uid())
        or exists (select 1 from public.profiles prof where prof.id = auth.uid() and prof.role::text = 'super_admin')
      )
    )
  )
  with check (
    exists (
      select 1 from public.procurements p
      where p.id = procurement_items.procurement_id
      and (
        p.school_id = (select prof.school_id from public.profiles prof where prof.id = auth.uid())
        or exists (select 1 from public.profiles prof where prof.id = auth.uid() and prof.role::text = 'super_admin')
      )
    )
  );
