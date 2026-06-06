import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { mapsUrl, sosMessage, waMeUrl } from "@/lib/wa";
import type { SosEvent, OrgSettings, Organization } from "@/lib/types";

/**
 * GET /api/cron/sos-escalation  (Bearer CRON_SECRET)
 * Finds SOS events still `open` (un-acknowledged) for more than 5 minutes and
 * returns escalation payloads (WhatsApp links to each org's SOS contacts).
 * Logs an `escalated` audit entry. Scans all tenants via the service role.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  const url = new URL(req.url);
  const provided = auth?.replace("Bearer ", "") ?? url.searchParams.get("secret");
  if (!secret || provided !== secret) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const supabase = createAdminClient();
  const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();

  const { data: events, error } = await supabase
    .from("sos_events")
    .select("*")
    .eq("status", "open")
    .lt("created_at", cutoff)
    .returns<SosEvent[]>();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const escalations: { event_id: string; alerts: { name: string; wa_url: string | null }[] }[] = [];

  for (const ev of events ?? []) {
    const [{ data: settings }, { data: org }] = await Promise.all([
      supabase.from("org_settings").select("sos_contacts").eq("org_id", ev.org_id).single<Pick<OrgSettings, "sos_contacts">>(),
      supabase.from("organizations").select("name").eq("id", ev.org_id).single<Pick<Organization, "name">>(),
    ]);
    const loc = mapsUrl(ev.lat, ev.lng);
    const msg = `ESCALATION — ${sosMessage(org?.name ?? "Org", ev.raised_by_role ?? "rider", loc)}`;
    const alerts = (settings?.sos_contacts ?? [])
      .map((c) => ({ name: c.name, wa_url: waMeUrl(c.phone, msg) }))
      .filter((a) => a.wa_url);

    await supabase.from("sos_event_log").insert({
      org_id: ev.org_id,
      sos_id: ev.id,
      action: "escalated",
      detail: { age_minutes: Math.round((Date.now() - new Date(ev.created_at).getTime()) / 60000) },
    });

    escalations.push({ event_id: ev.id, alerts });
  }

  return NextResponse.json({ ok: true, count: escalations.length, escalations });
}

