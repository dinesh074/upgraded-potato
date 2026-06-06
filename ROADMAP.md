# Convoy Roadmap

Legend: ✅ done in this scaffold · 🔜 next · 🧭 later

## Phase 0 — Foundations ✅
- ✅ Multi-tenant schema (`organizations`, `memberships`, per-org `org_id` + RLS)
- ✅ Auth (login / signup) + onboarding (create org → owner membership)
- ✅ Active-org resolution (`getSession`, `convoy_active_org` cookie)
- ✅ Dashboard shell + role-gated sidebar
- ✅ Rider & driver mobile portals (shells)

## Phase 1 — Fleet & Drivers & Employees ✅
- ✅ Fleet list + ✅ Settings (read/write)
- ✅ Vehicle create/edit/delete + documents (insurance/PUC/registration/fitness)
- ✅ Driver CRUD (licence + expiry, vehicle assignment)
- ✅ Employee CRUD (home area, emergency contact)
- ✅ Document-expiry reminder cron (`/api/cron/document-reminders`)
- ✅ Member invites (service-role) for admin/coordinator/driver/employee/security

## Phase 2 — Maintenance ✅
- ✅ Service logs (cost, odometer, vendor, next-service date)
- ✅ Overview widgets: expiring docs + today's trips + open SOS

## Phase 3 — Trips, Roster & OTP ✅
- ✅ OTP generate + verify RPCs and API routes (rate-limited)
- ✅ Trip/roster CRUD (pickup/drop, shift, direction) + status lifecycle
- ✅ Driver + vehicle assignment; multi-rider cabs (`trip_riders`)
- ✅ Per-rider boarding OTP issue (dashboard) + WhatsApp send
- ✅ Rider portal: upcoming trips + self-service boarding OTP
- ✅ Driver portal: assigned trips + per-rider OTP verify (starts trip)

## Phase 4 — SOS & Safety ✅
- ✅ SOS raise (GPS) → `sos_events` + audit log → WhatsApp alerts (rate-limited)
- ✅ Safety console (event list + audit)
- ✅ Acknowledge / resolve flow (with notes + audit log)
- ✅ Escalation cron (`/api/cron/sos-escalation`, >5 min un-acked)
- ✅ Supabase Realtime SOS toast on the dashboard

## Phase 5 — Live tracking & polish 🧭
- 🧭 Driver app streams GPS to `trip_locations`; live map + route replay
- 🧭 End-trip OTP / safe-drop confirmation
- 🧭 Night-shift / female-safety rules, last-drop monitoring
- 🧭 Swap `wa.me` for an automated provider (Twilio/MSG91) + push
- 🧭 Utilisation & cost analytics

## Open follow-ups
- ✅ Org switcher UI (sidebar) for users in multiple tenants.
- ✅ Private per-org storage bucket + RLS for document uploads (`vehicle-docs`).
- ✅ Basic rate-limiting on OTP/SOS endpoints (per-instance, in-memory).
- 🧭 Back rate-limit with Redis/Upstash for multi-instance correctness.

