import { PageHeader } from "@/components/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { Vendor } from "@/lib/types";
import { VendorsClient } from "./vendors-client";

export default async function VendorsPage() {
  const session = await getSession();
  const supabase = await createSupabaseServerClient();
  const { data: vendors } = await supabase
    .from("vendors")
    .select("*")
    .eq("org_id", session!.org.id)
    .order("created_at", { ascending: false })
    .returns<Vendor[]>();

  return (
    <>
      <PageHeader
        title="Vendors"
        description="Third-party transport contractors that supply your cabs and drivers."
      />
      <VendorsClient vendors={vendors ?? []} />
    </>
  );
}

