import { PageHeader } from "@/components/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { Vehicle, Vendor } from "@/lib/types";
import { FleetClient } from "./fleet-client";

export default async function FleetPage() {
  const session = await getSession();
  const supabase = await createSupabaseServerClient();
  const [{ data: vehicles }, { data: vendors }] = await Promise.all([
    supabase.from("vehicles").select("*").eq("org_id", session!.org.id).order("created_at", { ascending: false }).returns<Vehicle[]>(),
    supabase.from("vendors").select("*").eq("org_id", session!.org.id).eq("status", "active").order("name").returns<Vendor[]>(),
  ]);

  return (
    <>
      <PageHeader title="Fleet" description="Vehicles, capacity and road-worthiness status." />
      <FleetClient vehicles={vehicles ?? []} vendors={vendors ?? []} />
    </>
  );
}

