import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { Vehicle, VehicleDocument } from "@/lib/types";
import { DocsClient } from "./docs-client";

export default async function VehicleDocsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  const supabase = await createSupabaseServerClient();

  const { data: vehicle } = await supabase
    .from("vehicles")
    .select("*")
    .eq("id", id)
    .eq("org_id", session!.org.id)
    .single<Vehicle>();
  if (!vehicle) notFound();

  const { data: docs } = await supabase
    .from("vehicle_documents")
    .select("*")
    .eq("vehicle_id", id)
    .order("expires_on", { ascending: true })
    .returns<VehicleDocument[]>();

  // Sign stored (private bucket) files so the UI can open them.
  const stored = (docs ?? []).filter((d) => d.file_url && !d.file_url.startsWith("http"));
  const signedUrls: Record<string, string> = {};
  if (stored.length) {
    const { data: signed } = await supabase.storage
      .from("vehicle-docs")
      .createSignedUrls(stored.map((d) => d.file_url as string), 3600);
    signed?.forEach((s, i) => {
      if (s.signedUrl) signedUrls[stored[i].id] = s.signedUrl;
    });
  }

  return (
    <>
      <div className="px-8 pt-6">
        <Link href="/dashboard/fleet" className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="size-4" /> Back to fleet
        </Link>
      </div>
      <PageHeader
        title={`${vehicle.reg_number} — Documents`}
        description={[vehicle.make, vehicle.model].filter(Boolean).join(" ") || "Vehicle documents & expiry."}
      />
      <DocsClient vehicleId={id} orgId={session!.org.id} docs={docs ?? []} signedUrls={signedUrls} />
    </>
  );
}

