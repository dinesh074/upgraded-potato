"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";

export interface EmployeeInput {
  name: string;
  phone: string;
  emergency_contact: string;
  home_address: string;
  zone: string;
  default_shift: string;
  status: "active" | "inactive";
}

function payload(input: EmployeeInput) {
  return {
    name: input.name,
    phone: input.phone || null,
    emergency_contact: input.emergency_contact || null,
    home_address: input.home_address || null,
    zone: input.zone || null,
    default_shift: input.default_shift || null,
    status: input.status,
  };
}

export async function createEmployee(input: EmployeeInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("employees").insert({ org_id: session.org.id, ...payload(input) });
  if (error) return { error: error.message };
  revalidatePath("/dashboard/employees");
  return { ok: true };
}

export async function updateEmployee(id: string, input: EmployeeInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("employees").update(payload(input)).eq("id", id).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/employees");
  return { ok: true };
}

export async function deleteEmployee(id: string) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("employees").delete().eq("id", id).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/employees");
  return { ok: true };
}

