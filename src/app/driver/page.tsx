import { redirect } from "next/navigation";
import { Car } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import { SosButton } from "@/components/sos-button";
import { DriverTrips, type DriverTrip } from "./driver-trips-client";
import type { Driver } from "@/lib/types";

interface RiderJoin {
  id: string;
  trip_id: string;
  employee_id: string;
  boarding_status: DriverTrip["riders"][number]["boarding_status"];
  employees: { name: string } | null;
}

export default async function DriverPortal() {
  const session = await getSession();
  if (!session) redirect("/login");

  const supabase = await createSupabaseServerClient();
  const { data: driver } = await supabase
    .from("drivers")
    .select("id, name")
    .eq("org_id", session.org.id)
    .eq("profile_id", session.userId)
    .maybeSingle<Pick<Driver, "id" | "name">>();

  let trips: DriverTrip[] = [];
  if (driver) {
    const { data: t } = await supabase
      .from("trips")
      .select("id, scheduled_at, direction, status, pickup_address, drop_address")
      .eq("org_id", session.org.id)
      .eq("driver_id", driver.id)
      .in("status", ["scheduled", "assigned", "started"])
      .order("scheduled_at", { ascending: true })
      .returns<Omit<DriverTrip, "riders">[]>();

    const base = t ?? [];
    const ids = base.map((x) => x.id);
    let riders: RiderJoin[] = [];
    if (ids.length) {
      const { data: r } = await supabase
        .from("trip_riders")
        .select("id, trip_id, employee_id, boarding_status, employees(name)")
        .in("trip_id", ids)
        .returns<RiderJoin[]>();
      riders = r ?? [];
    }
    trips = base.map((tr) => ({
      ...tr,
      riders: riders
        .filter((rd) => rd.trip_id === tr.id)
        .map((rd) => ({ id: rd.id, employee_id: rd.employee_id, boarding_status: rd.boarding_status, name: rd.employees?.name ?? "Rider" })),
    }));
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-8">
      <div className="flex items-center gap-2 font-semibold">
        <Car className="size-6 text-primary" /> Convoy · Driver
      </div>

      <div className="mt-6 rounded-xl border bg-card p-5">
        <p className="text-sm text-muted">Signed in as</p>
        <p className="text-lg font-semibold">{session.profile.name}</p>
        <p className="text-sm text-muted">{session.org.name}</p>
      </div>

      <div className="mt-6 flex-1">
        {!driver ? (
          <div className="rounded-xl border border-dashed bg-card p-6 text-center text-sm text-muted">
            Your account isn&apos;t linked to a driver record yet. Ask your fleet
            admin to invite you as a driver.
          </div>
        ) : (
          <DriverTrips trips={trips} />
        )}
      </div>

      <div className="mt-8">
        <SosButton />
      </div>
    </main>
  );
}

