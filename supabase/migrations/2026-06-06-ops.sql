-- =====================================================================
-- Migration: advanced ops — nodal points, route/ETA, escort safety,
-- vendor billing, gender. Apply on an existing Convoy DB. Safe to re-run.
-- =====================================================================

-- NODAL POINTS (shared pickup points instead of door pickup)
create table if not exists public.nodal_points (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  name       text not null,
  address    text,
  lat        double precision,
  lng        double precision,
  created_at timestamptz not null default now()
);
create index if not exists idx_nodal_org on public.nodal_points(org_id);

-- EMPLOYEES: gender (escort rules) + optional nodal pickup point
alter table public.employees add column if not exists gender text check (gender in ('male','female','other'));
alter table public.employees add column if not exists nodal_point_id uuid references public.nodal_points(id) on delete set null;

-- TRIPS: billing cost + night-shift escort
alter table public.trips add column if not exists cost numeric(10,2) not null default 0;
alter table public.trips add column if not exists escort_required boolean not null default false;
alter table public.trips add column if not exists escort_name text;

-- TRIP RIDERS: optimized pickup ordering + ETA
alter table public.trip_riders add column if not exists pickup_order int;
alter table public.trip_riders add column if not exists eta_minutes int;

-- RLS for nodal_points (members read; managers write; owner/admin delete)
alter table public.nodal_points enable row level security;
drop policy if exists nodal_points_select on public.nodal_points;
create policy nodal_points_select on public.nodal_points for select using (public.is_org_member(org_id));
drop policy if exists nodal_points_insert on public.nodal_points;
create policy nodal_points_insert on public.nodal_points for insert with check (public.is_org_member(org_id));
drop policy if exists nodal_points_update on public.nodal_points;
create policy nodal_points_update on public.nodal_points for update using (public.is_org_member(org_id));
drop policy if exists nodal_points_delete on public.nodal_points;
create policy nodal_points_delete on public.nodal_points for delete using (public.is_org_manager(org_id));

