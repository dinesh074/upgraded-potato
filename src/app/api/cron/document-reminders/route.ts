import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { waMeUrl } from "@/lib/wa";
import type { VehicleDocument } from "@/lib/types";

/**
 * GET /api/cron/document-reminders
 * Protected by the CRON_SECRET. Finds vehicle documents expiring within the
 * next 15 days (across all tenants) and returns reminder payloads. Wire this to
 * Vercel Cron / a scheduler. Uses the service-role client to scan all orgs.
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
  const horizon = new Date(Date.now() + 1000 * 60 * 60 * 24 * 15).toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);

  const { data: docs, error } = await supabase
    .from("vehicle_documents")
    .select("id, org_id, vehicle_id, doc_type, expires_on, vehicles(reg_number)")
    .gte("expires_on", today)
    .lte("expires_on", horizon)
    .returns<(VehicleDocument & { vehicles: { reg_number: string } | null })[]>();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const reminders = (docs ?? []).map((d) => {
    const reg = d.vehicles?.reg_number ?? "vehicle";
    const message = `Reminder: ${d.doc_type.toUpperCase()} for ${reg} expires on ${d.expires_on}. Please renew.`;
    return { org_id: d.org_id, doc_id: d.id, message, wa_hint: waMeUrl(null, message) };
  });

  // Audit: record that reminders were generated (best-effort).
  if (reminders.length > 0) {
    await supabase.from("notifications_log").insert(
      reminders.map((r) => ({
        org_id: r.org_id,
        channel: "whatsapp",
        kind: "document_expiry",
        payload: { doc_id: r.doc_id, message: r.message },
      }))
    );
  }

  return NextResponse.json({ ok: true, count: reminders.length, reminders });
}

