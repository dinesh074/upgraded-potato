import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import { rateLimit } from "@/lib/rate-limit";
import { mapsUrl, sosMessage, waMeUrl } from "@/lib/wa";
import type { OrgSettings, SosEvent } from "@/lib/types";

/**
 * POST /api/sos  { trip_id?, lat?, lng?, notes? }
 * Raises an SOS for the caller's active org, writes an audit log entry, and
 * returns WhatsApp links for each configured security contact.
 */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  if (!rateLimit(`sos:${session.userId}`, 10, 60_000)) {
    return NextResponse.json({ error: "Too many SOS requests." }, { status: 429 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    trip_id?: string;
    lat?: number;
    lng?: number;
    notes?: string;
  };

  const supabase = await createSupabaseServerClient();

  const { data: event, error } = await supabase
    .from("sos_events")
    .insert({
      org_id: session.org.id,
      trip_id: body.trip_id ?? null,
      raised_by: session.userId,
      raised_by_role: session.role,
      lat: body.lat ?? null,
      lng: body.lng ?? null,
      notes: body.notes ?? null,
      status: "open",
    })
    .select("*")
    .single<SosEvent>();
  if (error || !event) {
    return NextResponse.json({ error: error?.message ?? "could not raise SOS" }, { status: 400 });
  }

  await supabase.from("sos_event_log").insert({
    org_id: session.org.id,
    sos_id: event.id,
    action: "raised",
    actor: session.userId,
    detail: { lat: body.lat, lng: body.lng },
  });

  const { data: settings } = await supabase
    .from("org_settings")
    .select("sos_contacts")
    .eq("org_id", session.org.id)
    .single<Pick<OrgSettings, "sos_contacts">>();

  const loc = mapsUrl(event.lat, event.lng);
  const message = sosMessage(session.org.name, session.profile.name, loc);
  const alerts = (settings?.sos_contacts ?? [])
    .map((c) => ({ name: c.name, wa_url: waMeUrl(c.phone, message) }))
    .filter((a) => a.wa_url);

  return NextResponse.json({ ok: true, event_id: event.id, alerts });
}
