"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { TripDirection, TripStatus } from "@/lib/types";

export interface TripInput {
  direction: TripDirection;
  shift: string;
  zone: string;
  scheduled_at: string;
  pickup_address: string;
  drop_address: string;
  vehicle_id: string;
  driver_id: string;
}

function payload(input: TripInput) {
  return {
    direction: input.direction,
    shift: input.shift || null,
    zone: input.zone || null,
    scheduled_at: input.scheduled_at ? new Date(input.scheduled_at).toISOString() : new Date().toISOString(),
    pickup_address: input.pickup_address || null,
    drop_address: input.drop_address || null,
    vehicle_id: input.vehicle_id || null,
    driver_id: input.driver_id || null,
  };
}

export async function createTrip(input: TripInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const status: TripStatus = input.vehicle_id && input.driver_id ? "assigned" : "scheduled";
  const { error } = await supabase.from("trips").insert({ org_id: session.org.id, status, ...payload(input) });
  if (error) return { error: error.message };
  revalidatePath("/dashboard/trips");
  return { ok: true };
}

export async function updateTrip(id: string, input: TripInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("trips").update(payload(input)).eq("id", id).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/trips");
  revalidatePath(`/dashboard/trips/${id}`);
  return { ok: true };
}

export async function setTripStatus(id: string, status: TripStatus) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const patch: Record<string, unknown> = { status };
  if (status === "started") patch.started_at = new Date().toISOString();
  if (status === "completed") patch.completed_at = new Date().toISOString();
  const { error } = await supabase.from("trips").update(patch).eq("id", id).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/trips");
  revalidatePath(`/dashboard/trips/${id}`);
  return { ok: true };
}

export async function deleteTrip(id: string) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("trips").delete().eq("id", id).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/trips");
  return { ok: true };
}

