import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Clock, Car, User } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { Trip, Employee, Vehicle, Driver } from "@/lib/types";
import { TripDetailClient, type RiderRow } from "./trip-detail-client";

export default async function TripDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  const supabase = await createSupabaseServerClient();

  const { data: trip } = await supabase
    .from("trips")
    .select("*")
    .eq("id", id)
    .eq("org_id", session!.org.id)
    .single<Trip>();
  if (!trip) notFound();

  const [{ data: riders }, { data: employees }, { data: vehicle }, { data: driver }] = await Promise.all([
    supabase
      .from("trip_riders")
      .select("id, employee_id, boarding_status, employees(name, phone)")
      .eq("trip_id", id)
      .order("created_at", { ascending: true })
      .returns<RiderRow[]>(),
    supabase.from("employees").select("*").eq("org_id", session!.org.id).eq("status", "active").order("name").returns<Employee[]>(),
    trip.vehicle_id
      ? supabase.from("vehicles").select("*").eq("id", trip.vehicle_id).single<Vehicle>()
      : Promise.resolve({ data: null }),
    trip.driver_id
      ? supabase.from("drivers").select("*").eq("id", trip.driver_id).single<Driver>()
      : Promise.resolve({ data: null }),
  ]);

  return (
    <>
      <div className="px-8 pt-6">
        <Link href="/dashboard/trips" className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="size-4" /> Back to trips
        </Link>
      </div>
      <PageHeader
        title={`${trip.direction === "login" ? "Login" : "Logout"} trip`}
        description="Manage riders and issue boarding OTPs."
      />
      <div className="grid gap-3 px-8 pt-6 sm:grid-cols-2 lg:grid-cols-4">
        <Info icon={<Clock className="size-4" />} label="Scheduled" value={new Date(trip.scheduled_at).toLocaleString()} />
        <Info icon={<Car className="size-4" />} label="Vehicle" value={(vehicle as Vehicle | null)?.reg_number ?? "Unassigned"} />
        <Info icon={<User className="size-4" />} label="Driver" value={(driver as Driver | null)?.name ?? "Unassigned"} />
        <Info icon={<MapPin className="size-4" />} label="Route" value={`${trip.pickup_address ?? "—"} → ${trip.drop_address ?? "—"}`} />
      </div>
      <TripDetailClient
        tripId={id}
        riders={riders ?? []}
        employees={employees ?? []}
        capacity={(vehicle as Vehicle | null)?.seating_capacity ?? null}
      />
    </>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2 text-xs text-muted">
        {icon} {label}
      </div>
      <p className="mt-1 truncate text-sm font-medium">{value}</p>
    </div>
  );
}

