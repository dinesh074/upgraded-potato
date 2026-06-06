"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { VehicleType, VehicleStatus } from "@/lib/types";

export interface VehicleInput {
  reg_number: string;
  make: string;
  model: string;
  vehicle_type: VehicleType;
  seating_capacity: number;
  odometer: number;
  status: VehicleStatus;
  vendor_id: string;
}

export async function createVehicle(input: VehicleInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("vehicles").insert({
    org_id: session.org.id,
    reg_number: input.reg_number,
    make: input.make || null,
    model: input.model || null,
    vehicle_type: input.vehicle_type,
    seating_capacity: Number(input.seating_capacity) || 1,
    odometer: Number(input.odometer) || 0,
    status: input.status,
    vendor_id: input.vendor_id || null,
  });
  if (error) return { error: error.message };
  revalidatePath("/dashboard/fleet");
  return { ok: true };
}

export async function updateVehicle(id: string, input: VehicleInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("vehicles")
    .update({
      reg_number: input.reg_number,
      make: input.make || null,
      model: input.model || null,
      vehicle_type: input.vehicle_type,
      seating_capacity: Number(input.seating_capacity) || 1,
      odometer: Number(input.odometer) || 0,
      status: input.status,
      vendor_id: input.vendor_id || null,
    })
    .eq("id", id)
    .eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/fleet");
  return { ok: true };
}

export async function deleteVehicle(id: string) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("vehicles").delete().eq("id", id).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/fleet");
  return { ok: true };
}

