import { PageHeader } from "@/components/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { Trip, Vehicle, Driver } from "@/lib/types";
import { TripsClient, type TripRow } from "./trips-client";

type TripWithCount = Trip & { trip_riders: { count: number }[] };

export default async function TripsPage() {
  const session = await getSession();
  const supabase = await createSupabaseServerClient();
  const [{ data: trips }, { data: vehicles }, { data: drivers }] = await Promise.all([
    supabase
      .from("trips")
      .select("*, trip_riders(count)")
      .eq("org_id", session!.org.id)
      .order("scheduled_at", { ascending: false })
      .returns<TripWithCount[]>(),
    supabase.from("vehicles").select("*").eq("org_id", session!.org.id).order("reg_number").returns<Vehicle[]>(),
    supabase.from("drivers").select("*").eq("org_id", session!.org.id).order("name").returns<Driver[]>(),
  ]);

  const rows: TripRow[] = (trips ?? []).map((t) => {
    const { trip_riders, ...rest } = t;
    return { ...rest, rider_count: trip_riders?.[0]?.count ?? 0 };
  });

  return (
    <>
      <PageHeader title="Trips & Roster" description="Schedule shift cabs, assign drivers and verify riders with OTP." />
      <TripsClient trips={rows} vehicles={vehicles ?? []} drivers={drivers ?? []} />
    </>
  );
}

