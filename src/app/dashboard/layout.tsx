import { redirect } from "next/navigation";
import { getSession } from "@/lib/tenant";
import { SosRealtime } from "@/components/sos-realtime";
import { Sidebar } from "./sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/onboarding");

  const orgs = session.memberships.map((m) => ({ id: m.org_id, name: m.organizations.name }));

  return (
    <div className="flex min-h-screen">
      <Sidebar
        orgs={orgs}
        activeOrgId={session.org.id}
        role={session.role}
        userName={session.profile.name}
      />
      <main className="flex-1 overflow-x-hidden">{children}</main>
      <SosRealtime orgId={session.org.id} />
    </div>
  );
}
