import { PageHeader } from "@/components/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { OrgSettings } from "@/lib/types";
import { SettingsClient, type MemberRow } from "./settings-client";

export default async function SettingsPage() {
  const session = await getSession();
  const supabase = await createSupabaseServerClient();

  const [{ data: settings }, { data: members }] = await Promise.all([
    supabase.from("org_settings").select("*").eq("org_id", session!.org.id).single<OrgSettings>(),
    supabase
      .from("memberships")
      .select("id, role, user_id, profiles(name, phone)")
      .eq("org_id", session!.org.id)
      .order("created_at", { ascending: true })
      .returns<MemberRow[]>(),
  ]);

  return (
    <>
      <PageHeader title="Settings" description="Workspace, SOS contacts, OTP configuration and team." />
      <SettingsClient
        org={{ name: session!.org.name, slug: session!.org.slug }}
        role={session!.role}
        userId={session!.userId}
        settings={settings ?? null}
        members={members ?? []}
      />
    </>
  );
}

