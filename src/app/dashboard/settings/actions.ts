"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSession } from "@/lib/tenant";
import type { Role } from "@/lib/types";

export interface SettingsInput {
  sos_contacts: { name: string; phone: string }[];
  otp_length: number;
  otp_ttl_seconds: number;
  reminder_lead_days: number;
}

export async function updateSettings(input: SettingsInput) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  if (session.role !== "owner" && session.role !== "admin") return { error: "Only owners/admins can edit settings" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("org_settings").upsert({
    org_id: session.org.id,
    sos_contacts: input.sos_contacts.filter((c) => c.phone.trim()),
    otp_length: Number(input.otp_length) || 4,
    otp_ttl_seconds: Number(input.otp_ttl_seconds) || 300,
    reminder_lead_days: Number(input.reminder_lead_days) || 15,
  });
  if (error) return { error: error.message };
  revalidatePath("/dashboard/settings");
  return { ok: true };
}

export async function inviteMember(input: { email: string; name: string; role: Role }) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  if (session.role !== "owner" && session.role !== "admin") return { error: "Only owners/admins can invite" };
  if (!input.email) return { error: "Email required" };

  const admin = createAdminClient();
  const tempPassword = `${Math.random().toString(36).slice(2, 10)}A1!`;

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email: input.email,
    password: tempPassword,
    email_confirm: true,
    user_metadata: { name: input.name || input.email.split("@")[0] },
  });
  if (createErr || !created.user) return { error: createErr?.message ?? "Could not create user" };

  const { error: memErr } = await admin.from("memberships").insert({
    org_id: session.org.id,
    user_id: created.user.id,
    role: input.role,
  });
  if (memErr) return { error: memErr.message };

  // Link a roster record so rider/driver portals can find "my" trips.
  const displayName = input.name || input.email.split("@")[0];
  if (input.role === "driver") {
    await admin.from("drivers").insert({
      org_id: session.org.id,
      profile_id: created.user.id,
      name: displayName,
      status: "active",
    });
  } else if (input.role === "employee") {
    await admin.from("employees").insert({
      org_id: session.org.id,
      profile_id: created.user.id,
      name: displayName,
      status: "active",
    });
  }

  revalidatePath("/dashboard/settings");
  return { ok: true, tempPassword };
}

export async function removeMember(membershipId: string) {
  const session = await getSession();
  if (!session) return { error: "Not authorized" };
  if (session.role !== "owner" && session.role !== "admin") return { error: "Only owners/admins can remove members" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("memberships").delete().eq("id", membershipId).eq("org_id", session.org.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/settings");
  return { ok: true };
}

