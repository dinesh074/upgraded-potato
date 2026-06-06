"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";

export async function acknowledgeSos(id: string) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("sos_events")
    .update({ status: "acknowledged", acknowledged_by: session.userId, acknowledged_at: new Date().toISOString() })
    .eq("id", id)
    .eq("org_id", session.org.id);
  if (error) return { error: error.message };
  await supabase.from("sos_event_log").insert({ org_id: session.org.id, sos_id: id, action: "acknowledged", actor: session.userId });
  revalidatePath("/dashboard/safety");
  return { ok: true };
}

export async function resolveSos(id: string, notes: string) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("sos_events")
    .update({ status: "resolved", resolved_by: session.userId, resolved_at: new Date().toISOString(), notes: notes || null })
    .eq("id", id)
    .eq("org_id", session.org.id);
  if (error) return { error: error.message };
  await supabase.from("sos_event_log").insert({ org_id: session.org.id, sos_id: id, action: "resolved", actor: session.userId, detail: { notes } });
  revalidatePath("/dashboard/safety");
  return { ok: true };
}

