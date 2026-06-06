-- =====================================================================
-- Migration: pickup ZONES for cab pooling / allotment.
-- Apply on top of an existing Convoy database. Safe to re-run.
-- =====================================================================

alter table public.employees add column if not exists zone text;
alter table public.trips     add column if not exists zone text;

create index if not exists idx_employees_zone on public.employees(org_id, zone);

