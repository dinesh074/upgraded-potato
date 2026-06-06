"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { DocType } from "@/lib/types";

export interface DocInput {
  doc_type: DocType;
  doc_number: string;
  issued_on: string;
  expires_on: string;
  file_url: string;
}

export async function addDocument(vehicleId: string, input: DocInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("vehicle_documents").insert({
    org_id: session.org.id,
    vehicle_id: vehicleId,
    doc_type: input.doc_type,
    doc_number: input.doc_number || null,
    issued_on: input.issued_on || null,
    expires_on: input.expires_on || null,
    file_url: input.file_url || null,
  });
  if (error) return { error: error.message };
  revalidatePath(`/dashboard/fleet/${vehicleId}`);
  return { ok: true };
}

export async function deleteDocument(id: string, vehicleId: string) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("vehicle_documents").delete().eq("id", id).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath(`/dashboard/fleet/${vehicleId}`);
  return { ok: true };
}

