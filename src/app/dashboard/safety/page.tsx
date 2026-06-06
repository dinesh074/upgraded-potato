import { PageHeader } from "@/components/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { SosEvent } from "@/lib/types";
import { SafetyClient } from "./safety-client";

export default async function SafetyPage() {
  const session = await getSession();
  const supabase = await createSupabaseServerClient();
  const { data: events } = await supabase
    .from("sos_events")
    .select("*")
    .eq("org_id", session!.org.id)
    .order("created_at", { ascending: false })
    .returns<SosEvent[]>();

  return (
    <>
      <PageHeader title="Safety / SOS" description="Live panic alerts and the full response audit trail." />
      <SafetyClient events={events ?? []} />
    </>
  );
}

