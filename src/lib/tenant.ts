import { cookies } from "next/headers";
import { createSupabaseServerClient } from "./supabase/server";
import type { Membership, Organization, Profile, Role } from "./types";

export const ACTIVE_ORG_COOKIE = "convoy_active_org";

export interface Session {
  userId: string;
  profile: Profile;
  org: Organization;
  role: Role;
  memberships: (Membership & { organizations: Organization })[];
}

/**
 * Resolve the signed-in user, their profile and their ACTIVE organization.
 * The active org is taken from the `convoy_active_org` cookie, falling back to
 * the first membership. Returns null when unauthenticated or org-less.
 */
export async function getSession(): Promise<Session | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<Profile>();
  if (!profile) return null;

  const { data: memberships } = await supabase
    .from("memberships")
    .select("*, organizations(*)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .returns<(Membership & { organizations: Organization })[]>();

  if (!memberships || memberships.length === 0) return null;

  const cookieStore = await cookies();
  const activeId = cookieStore.get(ACTIVE_ORG_COOKIE)?.value;
  const active =
    memberships.find((m) => m.org_id === activeId) ?? memberships[0];

  return {
    userId: user.id,
    profile,
    org: active.organizations,
    role: active.role,
    memberships,
  };
}

// isManager lives in the client-safe roles module (no next/headers),
// re-exported here for server-side callers' convenience.
export { isManager } from "./roles";

