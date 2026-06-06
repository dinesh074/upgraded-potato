import { Truck, Car, CalendarClock, ShieldAlert, FileWarning, Building2 } from "lucide-react";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";

export default async function OverviewPage() {
  const session = await getSession();
  if (!session) redirect("/onboarding");
  const orgId = session.org.id;
  const supabase = await createSupabaseServerClient();

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString();
  const soon = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 15).toISOString().slice(0, 10);

  const [vehicles, drivers, vendors, tripsToday, openSos, expiringDocs] = await Promise.all([
    supabase.from("vehicles").select("id", { count: "exact", head: true }).eq("org_id", orgId).eq("status", "active"),
    supabase.from("drivers").select("id", { count: "exact", head: true }).eq("org_id", orgId).eq("status", "active"),
    supabase.from("vendors").select("id", { count: "exact", head: true }).eq("org_id", orgId).eq("status", "active"),
    supabase.from("trips").select("id", { count: "exact", head: true }).eq("org_id", orgId).gte("scheduled_at", startOfDay).lt("scheduled_at", endOfDay),
    supabase.from("sos_events").select("id", { count: "exact", head: true }).eq("org_id", orgId).eq("status", "open"),
    supabase.from("vehicle_documents").select("id", { count: "exact", head: true }).eq("org_id", orgId).lte("expires_on", soon),
  ]);

  const stats = [
    { label: "Active vehicles", value: vehicles.count ?? 0, icon: Truck, tone: "text-primary" },
    { label: "Active drivers", value: drivers.count ?? 0, icon: Car, tone: "text-primary" },
    { label: "Active vendors", value: vendors.count ?? 0, icon: Building2, tone: "text-primary" },
    { label: "Trips today", value: tripsToday.count ?? 0, icon: CalendarClock, tone: "text-primary" },
    { label: "Open SOS", value: openSos.count ?? 0, icon: ShieldAlert, tone: "text-danger" },
    { label: "Docs expiring ≤15d", value: expiringDocs.count ?? 0, icon: FileWarning, tone: "text-warning" },
  ];

  return (
    <>
      <PageHeader
        title={`Welcome, ${session.profile.name.split(" ")[0]}`}
        description={`${session.org.name} — fleet health and today's movement at a glance.`}
      />
      <div className="grid gap-4 p-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl border bg-card p-5">
            <s.icon className={`size-5 ${s.tone}`} />
            <p className="mt-3 text-3xl font-semibold">{s.value}</p>
            <p className="mt-1 text-sm text-muted">{s.label}</p>
          </div>
        ))}
      </div>
    </>
  );
}
