-- =====================================================================
-- Migration: third-party transport VENDORS (contracted fleet suppliers)
-- Apply on top of an existing Convoy database. Safe to run more than once.
-- =====================================================================

create table if not exists public.vendors (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizations(id) on delete cascade,
  name           text not null,
  contact_person text,
  phone          text,
  email          text,
  contract_start date,
  contract_end   date,
  status         text not null check (status in ('active','inactive')) default 'active',
  notes          text,
  created_at     timestamptz not null default now()
);
create index if not exists idx_vendors_org on public.vendors(org_id);

-- Link existing fleet/drivers to a vendor (nullable = owned in-house).
alter table public.vehicles add column if not exists vendor_id uuid references public.vendors(id) on delete set null;
alter table public.drivers  add column if not exists vendor_id uuid references public.vendors(id) on delete set null;

-- RLS: members read; managers write; owner/admin delete (same as other org tables).
alter table public.vendors enable row level security;

drop policy if exists vendors_select on public.vendors;
create policy vendors_select on public.vendors for select using (public.is_org_member(org_id));
drop policy if exists vendors_insert on public.vendors;
create policy vendors_insert on public.vendors for insert with check (public.is_org_member(org_id));
drop policy if exists vendors_update on public.vendors;
create policy vendors_update on public.vendors for update using (public.is_org_member(org_id));
drop policy if exists vendors_delete on public.vendors;
create policy vendors_delete on public.vendors for delete using (public.is_org_manager(org_id));

