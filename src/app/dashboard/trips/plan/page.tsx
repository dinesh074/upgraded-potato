import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { Employee } from "@/lib/types";
import { PlanClient } from "./plan-client";

export default async function PlanPage() {
  const session = await getSession();
  const supabase = await createSupabaseServerClient();

  const [{ data: employees }, vehicles, drivers] = await Promise.all([
    supabase
      .from("employees")
      .select("*")
      .eq("org_id", session!.org.id)
      .eq("status", "active")
      .order("zone", { ascending: true })
      .order("name", { ascending: true })
      .returns<Employee[]>(),
    supabase.from("vehicles").select("id", { count: "exact", head: true }).eq("org_id", session!.org.id).eq("status", "active"),
    supabase.from("drivers").select("id", { count: "exact", head: true }).eq("org_id", session!.org.id).eq("status", "active"),
  ]);

  return (
    <>
      <div className="px-8 pt-6">
        <Link href="/dashboard/trips" className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="size-4" /> Back to trips
        </Link>
      </div>
      <PageHeader
        title="Roster planner"
        description="Auto-allot cabs: club employees by zone and fill cabs to capacity."
      />
      <PlanClient
        employees={employees ?? []}
        vehicleCount={vehicles.count ?? 0}
        driverCount={drivers.count ?? 0}
      />
    </>
  );
}

