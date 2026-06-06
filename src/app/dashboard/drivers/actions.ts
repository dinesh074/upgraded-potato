"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";

export interface DriverInput {
  name: string;
  phone: string;
  license_number: string;
  license_expiry: string;
  assigned_vehicle_id: string;
  vendor_id: string;
  status: "active" | "inactive";
}

function payload(input: DriverInput) {
  return {
    name: input.name,
    phone: input.phone || null,
    license_number: input.license_number || null,
    license_expiry: input.license_expiry || null,
    assigned_vehicle_id: input.assigned_vehicle_id || null,
    vendor_id: input.vendor_id || null,
    status: input.status,
  };
}

export async function createDriver(input: DriverInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("drivers").insert({ org_id: session.org.id, ...payload(input) });
  if (error) return { error: error.message };
  revalidatePath("/dashboard/drivers");
  return { ok: true };
}

export async function updateDriver(id: string, input: DriverInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("drivers").update(payload(input)).eq("id", id).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/drivers");
  return { ok: true };
}

export async function deleteDriver(id: string) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("drivers").delete().eq("id", id).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/drivers");
  return { ok: true };
}

