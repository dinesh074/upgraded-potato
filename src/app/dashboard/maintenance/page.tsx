import { PageHeader } from "@/components/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { MaintenanceRecord, Vehicle } from "@/lib/types";
import { MaintenanceClient } from "./maintenance-client";

export default async function MaintenancePage() {
  const session = await getSession();
  const supabase = await createSupabaseServerClient();
  const [{ data: records }, { data: vehicles }] = await Promise.all([
    supabase.from("maintenance_records").select("*").eq("org_id", session!.org.id).order("service_date", { ascending: false }).returns<MaintenanceRecord[]>(),
    supabase.from("vehicles").select("*").eq("org_id", session!.org.id).order("reg_number").returns<Vehicle[]>(),
  ]);

  return (
    <>
      <PageHeader title="Maintenance" description="Service logs, costs and next-service due dates." />
      <MaintenanceClient records={records ?? []} vehicles={vehicles ?? []} />
    </>
  );
}

