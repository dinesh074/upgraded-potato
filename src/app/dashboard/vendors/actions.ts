"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";

export interface VendorInput {
  name: string;
  contact_person: string;
  phone: string;
  email: string;
  contract_start: string;
  contract_end: string;
  status: "active" | "inactive";
  notes: string;
}

function payload(input: VendorInput) {
  return {
    name: input.name,
    contact_person: input.contact_person || null,
    phone: input.phone || null,
    email: input.email || null,
    contract_start: input.contract_start || null,
    contract_end: input.contract_end || null,
    status: input.status,
    notes: input.notes || null,
  };
}

export async function createVendor(input: VendorInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("vendors").insert({ org_id: session.org.id, ...payload(input) });
  if (error) return { error: error.message };
  revalidatePath("/dashboard/vendors");
  return { ok: true };
}

export async function updateVendor(id: string, input: VendorInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("vendors").update(payload(input)).eq("id", id).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/vendors");
  return { ok: true };
}

export async function deleteVendor(id: string) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("vendors").delete().eq("id", id).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/vendors");
  return { ok: true };
}

