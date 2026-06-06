"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";

export async function addRider(tripId: string, employeeId: string) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  if (!employeeId) return { error: "Select an employee" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("trip_riders").insert({
    org_id: session.org.id,
    trip_id: tripId,
    employee_id: employeeId,
  });
  if (error) return { error: error.message };
  revalidatePath(`/dashboard/trips/${tripId}`);
  return { ok: true };
}

export async function removeRider(riderId: string, tripId: string) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("trip_riders").delete().eq("id", riderId).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath(`/dashboard/trips/${tripId}`);
  return { ok: true };
}

