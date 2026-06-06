import { redirect } from "next/navigation";
import { Car } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import { SosButton } from "@/components/sos-button";
import { RiderTrips, type MyRide } from "./rider-trips-client";
import type { Employee } from "@/lib/types";

export default async function RiderPortal() {
  const session = await getSession();
  if (!session) redirect("/login");

  const supabase = await createSupabaseServerClient();
  const { data: employee } = await supabase
    .from("employees")
    .select("id, name")
    .eq("org_id", session.org.id)
    .eq("profile_id", session.userId)
    .maybeSingle<Pick<Employee, "id" | "name">>();

  let rides: MyRide[] = [];
  if (employee) {
    const { data } = await supabase
      .from("trip_riders")
      .select("id, boarding_status, trips(id, scheduled_at, direction, status, pickup_address, drop_address)")
      .eq("employee_id", employee.id)
      .returns<MyRide[]>();
    rides = (data ?? [])
      .filter((r) => r.trips && !["completed", "cancelled"].includes(r.trips.status))
      .sort((a, b) => (a.trips!.scheduled_at < b.trips!.scheduled_at ? -1 : 1));
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-8">
      <div className="flex items-center gap-2 font-semibold">
        <Car className="size-6 text-primary" /> Convoy · Rider
      </div>

      <div className="mt-6 rounded-xl border bg-card p-5">
        <p className="text-sm text-muted">Signed in as</p>
        <p className="text-lg font-semibold">{session.profile.name}</p>
        <p className="text-sm text-muted">{session.org.name}</p>
      </div>

      <div className="mt-6 flex-1">
        {!employee ? (
          <div className="rounded-xl border border-dashed bg-card p-6 text-center text-sm text-muted">
            Your account isn&apos;t linked to an employee record yet. Ask your fleet
            admin to invite you as an employee.
          </div>
        ) : (
          <RiderTrips employeeId={employee.id} rides={rides} />
        )}
      </div>

      <div className="mt-8">
        <p className="mb-2 text-center text-xs text-muted">
          In an emergency, tap to alert security with your live location.
        </p>
        <SosButton />
      </div>
    </main>
  );
}

