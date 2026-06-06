-- =====================================================================
-- Convoy — Corporate Cab Fleet, Movement, OTP & Safety (SOS) Platform
-- MULTI-TENANT schema. Run in the Supabase SQL Editor.
--
-- Tenancy model:
--   * organizations  = a corporate tenant (the customer company)
--   * memberships     = which auth user belongs to which org + their role
--   * every domain row carries org_id and is isolated by RLS
-- =====================================================================

create extension if not exists "pgcrypto";   -- gen_random_uuid(), crypt(), gen_salt()
create extension if not exists "pg_cron";     -- scheduled jobs (optional)

-- =====================================================================
-- PROFILES  (1:1 with auth.users, org-agnostic identity)
-- =====================================================================
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null,
  phone      text,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- ORGANIZATIONS  (the tenants)
-- =====================================================================
create table if not exists public.organizations (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text not null unique,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- =====================================================================
-- MEMBERSHIPS  (user <-> org, with a per-org role)
-- =====================================================================
create table if not exists public.memberships (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  role       text not null check (role in ('owner','admin','coordinator','driver','employee','security')),
  created_at timestamptz not null default now(),
  unique (org_id, user_id)
);
create index if not exists idx_memberships_user on public.memberships(user_id);
create index if not exists idx_memberships_org  on public.memberships(org_id);

-- =====================================================================
-- TENANCY HELPER FUNCTIONS  (used by every RLS policy)
-- =====================================================================
create or replace function public.is_org_member(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.memberships m
    where m.org_id = p_org and m.user_id = auth.uid()
  );
$$;

create or replace function public.has_org_role(p_org uuid, p_roles text[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.memberships m
    where m.org_id = p_org and m.user_id = auth.uid() and m.role = any(p_roles)
  );
$$;

-- Org managers = owner/admin/coordinator (can run day-to-day ops)
create or replace function public.is_org_manager(p_org uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_org_role(p_org, array['owner','admin','coordinator']);
$$;

-- =====================================================================
-- VEHICLES
-- =====================================================================
-- =====================================================================
-- VENDORS (third-party transport contractors that supply cabs & drivers)
-- A corporate (org) typically outsources its fleet to one or more vendors.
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

create table if not exists public.vehicles (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null references public.organizations(id) on delete cascade,
  vendor_id        uuid references public.vendors(id) on delete set null,
  reg_number       text not null,
  make             text,
  model            text,
  vehicle_type     text check (vehicle_type in ('hatchback','sedan','suv','tempo','bus','other')) default 'sedan',
  seating_capacity int not null default 4,
  odometer         int not null default 0,
  status           text not null check (status in ('active','maintenance','retired')) default 'active',
  created_at       timestamptz not null default now(),
  unique (org_id, reg_number)
);
create index if not exists idx_vehicles_org on public.vehicles(org_id);

-- VEHICLE DOCUMENTS (insurance / PUC / registration / fitness / permit) -> expiry reminders
create table if not exists public.vehicle_documents (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  doc_type   text not null check (doc_type in ('insurance','puc','registration','fitness','permit','other')),
  doc_number text,
  issued_on  date,
  expires_on date,
  file_url   text,
  created_at timestamptz not null default now()
);
create index if not exists idx_vehicle_docs_org    on public.vehicle_documents(org_id);
create index if not exists idx_vehicle_docs_expiry on public.vehicle_documents(expires_on);

-- =====================================================================
-- DRIVERS
-- =====================================================================
create table if not exists public.drivers (
  id                  uuid primary key default gen_random_uuid(),
  org_id              uuid not null references public.organizations(id) on delete cascade,
  vendor_id           uuid references public.vendors(id) on delete set null,
  profile_id          uuid references public.profiles(id) on delete set null,
  name                text not null,
  phone               text,
  license_number      text,
  license_expiry      date,
  assigned_vehicle_id uuid references public.vehicles(id) on delete set null,
  status              text not null check (status in ('active','inactive')) default 'active',
  created_at          timestamptz not null default now()
);
create index if not exists idx_drivers_org on public.drivers(org_id);

-- =====================================================================
-- NODAL POINTS (shared pickup points instead of door pickup)
-- =====================================================================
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

-- =====================================================================
-- EMPLOYEES (riders)
-- =====================================================================
create table if not exists public.employees (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null references public.organizations(id) on delete cascade,
  profile_id        uuid references public.profiles(id) on delete set null,
  name              text not null,
  phone             text,
  emergency_contact text,
  home_address      text,
  zone              text,
  home_lat          double precision,
  home_lng          double precision,
  default_shift     text,
  gender            text check (gender in ('male','female','other')),
  nodal_point_id    uuid references public.nodal_points(id) on delete set null,
  status            text not null check (status in ('active','inactive')) default 'active',
  created_at        timestamptz not null default now()
);
create index if not exists idx_employees_org on public.employees(org_id);

-- =====================================================================
-- MAINTENANCE RECORDS
-- =====================================================================
create table if not exists public.maintenance_records (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizations(id) on delete cascade,
  vehicle_id      uuid not null references public.vehicles(id) on delete cascade,
  service_date    date not null default current_date,
  service_type    text,
  cost            numeric(10,2) not null default 0,
  odometer        int,
  vendor          text,
  next_service_on date,
  notes           text,
  created_at      timestamptz not null default now()
);
create index if not exists idx_maint_org      on public.maintenance_records(org_id);
create index if not exists idx_maint_next_due on public.maintenance_records(next_service_on);

-- =====================================================================
-- TRIPS (movement)
-- =====================================================================
create table if not exists public.trips (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizations(id) on delete cascade,
  vehicle_id     uuid references public.vehicles(id) on delete set null,
  driver_id      uuid references public.drivers(id) on delete set null,
  direction      text not null check (direction in ('login','logout')) default 'login',
  shift          text,
  zone           text,
  scheduled_at   timestamptz not null,
  pickup_address text,
  pickup_lat     double precision,
  pickup_lng     double precision,
  drop_address   text,
  drop_lat       double precision,
  drop_lng       double precision,
  status         text not null check (status in ('scheduled','assigned','started','completed','cancelled','no_show')) default 'scheduled',
  started_at     timestamptz,
  completed_at   timestamptz,
  cost           numeric(10,2) not null default 0,
  escort_required boolean not null default false,
  escort_name    text,
  created_at     timestamptz not null default now()
);
create index if not exists idx_trips_org    on public.trips(org_id);
create index if not exists idx_trips_sched  on public.trips(scheduled_at);
create index if not exists idx_trips_status on public.trips(status);

-- TRIP RIDERS (a cab can carry several employees)
create table if not exists public.trip_riders (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizations(id) on delete cascade,
  trip_id         uuid not null references public.trips(id) on delete cascade,
  employee_id     uuid not null references public.employees(id) on delete cascade,
  seat_order      int,
  pickup_order    int,
  eta_minutes     int,
  boarding_status text not null check (boarding_status in ('pending','boarded','no_show','dropped')) default 'pending',
  boarded_at      timestamptz,
  created_at      timestamptz not null default now(),
  unique (trip_id, employee_id)
);
create index if not exists idx_trip_riders_org  on public.trip_riders(org_id);
create index if not exists idx_trip_riders_trip on public.trip_riders(trip_id);

-- TRIP LOCATION BREADCRUMBS (GPS from the driver app)
create table if not exists public.trip_locations (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  trip_id     uuid not null references public.trips(id) on delete cascade,
  lat         double precision not null,
  lng         double precision not null,
  recorded_at timestamptz not null default now()
);
create index if not exists idx_trip_loc_trip on public.trip_locations(trip_id, recorded_at);

-- =====================================================================
-- OTPS (boarding verification) — only the HASH is stored
-- =====================================================================
create table if not exists public.otps (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  trip_id     uuid not null references public.trips(id) on delete cascade,
  employee_id uuid not null references public.employees(id) on delete cascade,
  purpose     text not null check (purpose in ('start','end')) default 'start',
  code_hash   text not null,
  attempts    int not null default 0,
  expires_at  timestamptz not null,
  consumed_at timestamptz,
  created_at  timestamptz not null default now()
);
create index if not exists idx_otps_trip on public.otps(trip_id);

-- =====================================================================
-- SOS EVENTS (safety) + append-only audit log
-- =====================================================================
create table if not exists public.sos_events (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizations(id) on delete cascade,
  trip_id         uuid references public.trips(id) on delete set null,
  raised_by       uuid references public.profiles(id) on delete set null,
  raised_by_role  text,
  lat             double precision,
  lng             double precision,
  status          text not null check (status in ('open','acknowledged','resolved')) default 'open',
  acknowledged_by uuid references public.profiles(id) on delete set null,
  acknowledged_at timestamptz,
  resolved_by     uuid references public.profiles(id) on delete set null,
  resolved_at     timestamptz,
  notes           text,
  created_at      timestamptz not null default now()
);
create index if not exists idx_sos_org    on public.sos_events(org_id);
create index if not exists idx_sos_status on public.sos_events(status);

create table if not exists public.sos_event_log (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  sos_id     uuid not null references public.sos_events(id) on delete cascade,
  action     text not null,
  actor      uuid references public.profiles(id) on delete set null,
  detail     jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_sos_log_sos on public.sos_event_log(sos_id);

-- =====================================================================
-- NOTIFICATIONS LOG (audit of WhatsApp/alerts that were sent)
-- =====================================================================
create table if not exists public.notifications_log (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  channel    text not null default 'whatsapp',
  recipient  text,
  kind       text,
  payload    jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_notif_org on public.notifications_log(org_id);

-- =====================================================================
-- ORG SETTINGS (per-tenant config)
-- =====================================================================
create table if not exists public.org_settings (
  org_id            uuid primary key references public.organizations(id) on delete cascade,
  sos_contacts      jsonb not null default '[]'::jsonb, -- [{name, phone}]
  otp_length        int not null default 4 check (otp_length between 4 and 8),
  otp_ttl_seconds   int not null default 300,
  reminder_lead_days int not null default 15,
  created_at        timestamptz not null default now()
);

-- =====================================================================
-- TRIGGERS
-- =====================================================================
-- Create a profile row whenever a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)),
    new.raw_user_meta_data->>'phone'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Create an organization and make the caller its owner (atomic onboarding).
create or replace function public.create_organization(p_name text, p_slug text)
returns public.organizations language plpgsql security definer set search_path = public as $$
declare v_org public.organizations;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  insert into public.organizations (name, slug, created_by)
  values (p_name, p_slug, auth.uid())
  returning * into v_org;

  insert into public.memberships (org_id, user_id, role)
  values (v_org.id, auth.uid(), 'owner');

  insert into public.org_settings (org_id) values (v_org.id)
  on conflict (org_id) do nothing;

  return v_org;
end;
$$;

-- =====================================================================
-- OTP RPCs  (hash on write, verify on read — plaintext never persisted)
-- =====================================================================
create or replace function public.create_trip_otp(
  p_trip_id uuid, p_employee_id uuid, p_purpose text, p_code text, p_ttl int
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_org uuid; v_id uuid;
begin
  select org_id into v_org from public.trips where id = p_trip_id;
  if v_org is null then raise exception 'trip not found'; end if;
  if not public.is_org_member(v_org) then raise exception 'forbidden'; end if;

  -- invalidate any previous unused OTP for this trip+employee+purpose
  update public.otps set consumed_at = now()
   where trip_id = p_trip_id and employee_id = p_employee_id
     and purpose = p_purpose and consumed_at is null;

  insert into public.otps (org_id, trip_id, employee_id, purpose, code_hash, expires_at)
  values (v_org, p_trip_id, p_employee_id, p_purpose,
          crypt(p_code, gen_salt('bf')), now() + make_interval(secs => p_ttl))
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.verify_trip_otp(
  p_trip_id uuid, p_employee_id uuid, p_purpose text, p_code text
) returns boolean language plpgsql security definer set search_path = public as $$
declare v_otp public.otps; v_org uuid;
begin
  select org_id into v_org from public.trips where id = p_trip_id;
  if v_org is null or not public.is_org_member(v_org) then raise exception 'forbidden'; end if;

  select * into v_otp from public.otps
   where trip_id = p_trip_id and employee_id = p_employee_id and purpose = p_purpose
     and consumed_at is null
   order by created_at desc limit 1;

  if v_otp.id is null then return false; end if;
  if v_otp.expires_at < now() or v_otp.attempts >= 5 then return false; end if;

  update public.otps set attempts = attempts + 1 where id = v_otp.id;

  if v_otp.code_hash = crypt(p_code, v_otp.code_hash) then
    update public.otps set consumed_at = now() where id = v_otp.id;
    update public.trip_riders set boarding_status = 'boarded', boarded_at = now()
      where trip_id = p_trip_id and employee_id = p_employee_id;
    -- start the trip on the first successful start-OTP
    if p_purpose = 'start' then
      update public.trips set status = 'started', started_at = coalesce(started_at, now())
        where id = p_trip_id and status in ('scheduled','assigned');
    end if;
    return true;
  end if;
  return false;
end;
$$;

-- =====================================================================
-- ROW LEVEL SECURITY
-- =====================================================================
alter table public.profiles            enable row level security;
alter table public.organizations       enable row level security;
alter table public.memberships         enable row level security;
alter table public.vendors             enable row level security;
alter table public.vehicles            enable row level security;
alter table public.vehicle_documents   enable row level security;
alter table public.drivers             enable row level security;
alter table public.employees           enable row level security;
alter table public.nodal_points        enable row level security;
alter table public.maintenance_records enable row level security;
alter table public.trips               enable row level security;
alter table public.trip_riders         enable row level security;
alter table public.trip_locations      enable row level security;
alter table public.otps                enable row level security;
alter table public.sos_events          enable row level security;
alter table public.sos_event_log       enable row level security;
alter table public.notifications_log   enable row level security;
alter table public.org_settings        enable row level security;

-- PROFILES: a user can read/update their own profile; co-members can read each other.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or exists (
    select 1 from public.memberships a join public.memberships b on a.org_id = b.org_id
    where a.user_id = auth.uid() and b.user_id = public.profiles.id));
drop policy if exists profiles_upsert on public.profiles;
create policy profiles_upsert on public.profiles for update using (id = auth.uid());

-- ORGANIZATIONS: members can read their orgs; owner/admin can update.
drop policy if exists orgs_select on public.organizations;
create policy orgs_select on public.organizations for select using (public.is_org_member(id));
drop policy if exists orgs_update on public.organizations;
create policy orgs_update on public.organizations for update
  using (public.has_org_role(id, array['owner','admin']));

-- MEMBERSHIPS: members can read their org roster; owner/admin manage.
drop policy if exists memberships_select on public.memberships;
create policy memberships_select on public.memberships for select using (public.is_org_member(org_id));
drop policy if exists memberships_write on public.memberships;
create policy memberships_write on public.memberships for all
  using (public.has_org_role(org_id, array['owner','admin']))
  with check (public.has_org_role(org_id, array['owner','admin']));

-- Generic org-scoped tables: members read; managers write; owner/admin delete.
do $$
declare t text;
begin
  foreach t in array array[
    'vendors','vehicles','vehicle_documents','drivers','employees','maintenance_records',
    'trips','trip_riders','trip_locations','sos_events','sos_event_log','notifications_log'
  ] loop
    execute format('drop policy if exists %1$s_select on public.%1$s;', t);
    execute format('create policy %1$s_select on public.%1$s for select using (public.is_org_member(org_id));', t);
    execute format('drop policy if exists %1$s_insert on public.%1$s;', t);
    execute format('create policy %1$s_insert on public.%1$s for insert with check (public.is_org_member(org_id));', t);
    execute format('drop policy if exists %1$s_update on public.%1$s;', t);
    execute format('create policy %1$s_update on public.%1$s for update using (public.is_org_member(org_id));', t);
    execute format('drop policy if exists %1$s_delete on public.%1$s;', t);
    execute format('create policy %1$s_delete on public.%1$s for delete using (public.is_org_manager(org_id));', t);
  end loop;
end $$;

-- OTPS: members may read metadata (never the hash via app); writes go through RPCs.
drop policy if exists otps_select on public.otps;
create policy otps_select on public.otps for select using (public.is_org_member(org_id));

-- ORG SETTINGS: members read; owner/admin write.
drop policy if exists org_settings_select on public.org_settings;
create policy org_settings_select on public.org_settings for select using (public.is_org_member(org_id));
drop policy if exists org_settings_write on public.org_settings;
create policy org_settings_write on public.org_settings for all
  using (public.has_org_role(org_id, array['owner','admin']))
  with check (public.has_org_role(org_id, array['owner','admin']));

-- =====================================================================
-- SCHEDULED JOB: flag documents expiring soon (optional, pg_cron)
-- =====================================================================
-- The /api/cron/document-reminders route handler does the WhatsApp fan-out;
-- pg_cron is only needed if you prefer DB-side scheduling.

-- =====================================================================
-- REALTIME: stream SOS events (and trip status) to the dashboard
-- =====================================================================
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='sos_events') then
      alter publication supabase_realtime add table public.sos_events;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='trips') then
      alter publication supabase_realtime add table public.trips;
    end if;
  end if;
end $$;

-- =====================================================================
-- STORAGE: private bucket for vehicle documents, isolated per org.
-- Object path convention:  <org_id>/<vehicle_id>/<filename>
-- The first path segment (org_id) drives multi-tenant isolation.
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('vehicle-docs', 'vehicle-docs', false)
on conflict (id) do nothing;

drop policy if exists "vehicle_docs_read" on storage.objects;
create policy "vehicle_docs_read" on storage.objects for select
  using (bucket_id = 'vehicle-docs' and public.is_org_member(((storage.foldername(name))[1])::uuid));

drop policy if exists "vehicle_docs_insert" on storage.objects;
create policy "vehicle_docs_insert" on storage.objects for insert
  with check (bucket_id = 'vehicle-docs' and public.is_org_member(((storage.foldername(name))[1])::uuid));

drop policy if exists "vehicle_docs_delete" on storage.objects;
create policy "vehicle_docs_delete" on storage.objects for delete
  using (bucket_id = 'vehicle-docs' and public.is_org_manager(((storage.foldername(name))[1])::uuid));

