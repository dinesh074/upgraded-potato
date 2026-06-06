"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { TripDirection } from "@/lib/types";

export interface AutoAllotInput {
  scheduled_at: string;
  direction: TripDirection;
  shift: string;
  capacity: number;
  employee_ids: string[];
  assign_resources: boolean;
}

const UNZONED = "Unzoned";

/**
 * Auto-allot cabs the way large corporates do: club selected employees by
 * pickup ZONE, then fill cabs up to capacity, creating one trip per cab.
 * Optionally round-robins active vehicles + drivers onto the new cabs.
 */
export async function autoAllot(input: AutoAllotInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const ids = input.employee_ids ?? [];
  if (ids.length === 0) return { error: "Select at least one employee" };
  const cap = Math.max(1, Number(input.capacity) || 4);

  const supabase = await createSupabaseServerClient();

  const { data: emps } = await supabase
    .from("employees")
    .select("id, zone")
    .eq("org_id", session.org.id)
    .in("id", ids)
    .returns<{ id: string; zone: string | null }[]>();
  if (!emps || emps.length === 0) return { error: "No matching employees" };

  // Group by zone.
  const byZone = new Map<string, string[]>();
  for (const e of emps) {
    const z = e.zone?.trim() || UNZONED;
    if (!byZone.has(z)) byZone.set(z, []);
    byZone.get(z)!.push(e.id);
  }

  // Optional resource pools for round-robin assignment.
  let vehicles: { id: string }[] = [];
  let drivers: { id: string }[] = [];
  if (input.assign_resources) {
    const [{ data: v }, { data: d }] = await Promise.all([
      supabase.from("vehicles").select("id").eq("org_id", session.org.id).eq("status", "active").order("reg_number").returns<{ id: string }[]>(),
      supabase.from("drivers").select("id").eq("org_id", session.org.id).eq("status", "active").order("name").returns<{ id: string }[]>(),
    ]);
    vehicles = v ?? [];
    drivers = d ?? [];
  }

  const scheduledISO = input.scheduled_at ? new Date(input.scheduled_at).toISOString() : new Date().toISOString();
  let cabIndex = 0;
  let tripsCreated = 0;
  let ridersPlaced = 0;

  for (const [zone, members] of byZone) {
    for (let i = 0; i < members.length; i += cap) {
      const group = members.slice(i, i + cap);
      const vehicle = input.assign_resources ? vehicles[cabIndex % Math.max(1, vehicles.length)] : undefined;
      const driver = input.assign_resources ? drivers[cabIndex % Math.max(1, drivers.length)] : undefined;
      const hasV = input.assign_resources && vehicles.length > 0 ? vehicle?.id : null;
      const hasD = input.assign_resources && drivers.length > 0 ? driver?.id : null;

      const { data: trip, error: tErr } = await supabase
        .from("trips")
        .insert({
          org_id: session.org.id,
          scheduled_at: scheduledISO,
          direction: input.direction,
          shift: input.shift || null,
          zone: zone === UNZONED ? null : zone,
          vehicle_id: hasV ?? null,
          driver_id: hasD ?? null,
          status: hasV && hasD ? "assigned" : "scheduled",
        })
        .select("id")
        .single<{ id: string }>();
      if (tErr || !trip) return { error: tErr?.message ?? "Could not create trip" };

      const riderRows = group.map((employee_id, seat) => ({
        org_id: session.org.id,
        trip_id: trip.id,
        employee_id,
        seat_order: seat + 1,
      }));
      const { error: rErr } = await supabase.from("trip_riders").insert(riderRows);
      if (rErr) return { error: rErr.message };

      tripsCreated += 1;
      ridersPlaced += group.length;
      cabIndex += 1;
    }
  }

  revalidatePath("/dashboard/trips");
  return { ok: true, trips_created: tripsCreated, riders_placed: ridersPlaced, zones: byZone.size };
}

