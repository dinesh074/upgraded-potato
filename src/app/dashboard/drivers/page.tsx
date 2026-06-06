import { PageHeader } from "@/components/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { Driver, Vehicle, Vendor } from "@/lib/types";
import { DriversClient } from "./drivers-client";

export default async function DriversPage() {
  const session = await getSession();
  const supabase = await createSupabaseServerClient();
  const [{ data: drivers }, { data: vehicles }, { data: vendors }] = await Promise.all([
    supabase.from("drivers").select("*").eq("org_id", session!.org.id).order("created_at", { ascending: false }).returns<Driver[]>(),
    supabase.from("vehicles").select("*").eq("org_id", session!.org.id).order("reg_number").returns<Vehicle[]>(),
    supabase.from("vendors").select("*").eq("org_id", session!.org.id).eq("status", "active").order("name").returns<Vendor[]>(),
  ]);

  return (
    <>
      <PageHeader title="Drivers" description="Driver profiles, licences and vehicle assignment." />
      <DriversClient drivers={drivers ?? []} vehicles={vehicles ?? []} vendors={vendors ?? []} />
    </>
  );
}

