"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ACTIVE_ORG_COOKIE } from "@/lib/tenant";
import { slugify } from "@/lib/utils";
import type { Organization } from "@/lib/types";

export async function createOrg(formData: FormData): Promise<void> {
  const name = String(formData.get("name") || "").trim();
  if (!name) return;

  const supabase = await createSupabaseServerClient();
  const slug = `${slugify(name)}-${Math.random().toString(36).slice(2, 6)}`;

  const { data, error } = await supabase
    .rpc("create_organization", { p_name: name, p_slug: slug })
    .single<Organization>();

  if (error || !data) {
    throw new Error(error?.message || "Could not create organization");
  }

  const cookieStore = await cookies();
  cookieStore.set(ACTIVE_ORG_COOKIE, data.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  redirect("/dashboard");
}
