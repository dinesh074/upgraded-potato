# Convoy — Corporate Cab Fleet, Movement, OTP & Safety
See [ROADMAP.md](./ROADMAP.md) for what's built vs. next.

```
  src/app/api/{otp,sos,cron} ← server routes
  src/app/rider, /driver     ← mobile portals
  src/app/dashboard/*        ← admin console (overview, fleet, safety, …)
  src/app/(auth)             ← login, signup, onboarding
  src/lib/supabase/*         ← server / browser / admin clients
  src/lib/tenant.ts          ← session + active-org resolution
  supabase/schema.sql        ← multi-tenant schema + RLS + RPCs
convoy/
```
## Key paths

  scans expiring vehicle documents across tenants.
- **Reminders** — `GET /api/cron/document-reminders` (Bearer `CRON_SECRET`)
  WhatsApp links for configured security contacts. UI: `components/sos-button.tsx`.
- **SOS** — `POST /api/sos` writes `sos_events` + `sos_event_log`, returns
  consume codes. Routes: `POST /api/otp`, `POST /api/otp/verify`.
  `verify_trip_otp` RPCs (SECURITY DEFINER) generate, expire, rate-limit and
- **OTP** — only the **bcrypt hash** is stored. `create_trip_otp` /
  drive every table policy (see `supabase/schema.sql`).
- **RLS** — helper SQL fns `is_org_member`, `has_org_role`, `is_org_manager`
- **Roles** — `owner · admin · coordinator · driver · employee · security`.
  stored in the `convoy_active_org` cookie; resolved by `src/lib/tenant.ts#getSession`.
- **Tenancy** — `organizations` + `memberships(user, org, role)`. Active org is
## Architecture

| `OTP_LENGTH` / `OTP_TTL_SECONDS` | Defaults (overridable per-org) |
| `CRON_SECRET` | Guards `/api/cron/*` |
| `SUPABASE_SERVICE_ROLE_KEY` | Cron / admin server routes only |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client + server auth |
|-----|---------|
| Key | Purpose |
### Required env (`.env.local`)

```
npm run dev
# In Supabase SQL editor, run supabase/schema.sql
copy .env.example .env.local   # then fill in your Supabase keys
npm install
cd convoy
```powershell
## Getting started

- Lives in its **own folder** (`convoy/`), independent of the PG app in `src/`.
- **Multi-tenant**: every row carries `org_id`; tenants are isolated by RLS.
- **GPS** location for SOS and trip breadcrumbs (`trip_locations`).
- **WhatsApp** (`wa.me`) for OTP delivery and SOS alerts — no paid SMS provider for MVP.
- **Mobile portals** for both riders (`/rider`) and drivers (`/driver`).
## Decisions baked in

**Next.js (App Router) · TypeScript · Tailwind v4 · Supabase (Postgres + Auth + RLS)**.
Built as a sibling sub-app to the rest of this monorepo on the same stack:

**SOS** to security over **WhatsApp**.
vehicles road-legal (insurance/PUC/registration + service), and escalate
cabs, verify riders with a boarding **OTP**, track movement over **GPS**, keep
A **multi-tenant** platform for corporate employee transport: schedule shift


# upgraded-potato
