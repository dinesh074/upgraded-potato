"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";

export interface MaintenanceInput {
  vehicle_id: string;
  service_date: string;
  service_type: string;
  cost: number;
  odometer: string;
  vendor: string;
  next_service_on: string;
  notes: string;
}

function payload(input: MaintenanceInput) {
  return {
    vehicle_id: input.vehicle_id,
    service_date: input.service_date || new Date().toISOString().slice(0, 10),
    service_type: input.service_type || null,
    cost: Number(input.cost) || 0,
    odometer: input.odometer ? Number(input.odometer) : null,
    vendor: input.vendor || null,
    next_service_on: input.next_service_on || null,
    notes: input.notes || null,
  };
}

export async function createMaintenance(input: MaintenanceInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  if (!input.vehicle_id) return { error: "Select a vehicle" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("maintenance_records").insert({ org_id: session.org.id, ...payload(input) });
  if (error) return { error: error.message };
  revalidatePath("/dashboard/maintenance");
  return { ok: true };
}

export async function updateMaintenance(id: string, input: MaintenanceInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("maintenance_records").update(payload(input)).eq("id", id).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/maintenance");
  return { ok: true };
}

export async function deleteMaintenance(id: string) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("maintenance_records").delete().eq("id", id).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/maintenance");
  return { ok: true };
}

