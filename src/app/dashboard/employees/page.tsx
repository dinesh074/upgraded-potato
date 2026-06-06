import { PageHeader } from "@/components/page-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/tenant";
import type { Employee } from "@/lib/types";
import { EmployeesClient } from "./employees-client";

export default async function EmployeesPage() {
  const session = await getSession();
  const supabase = await createSupabaseServerClient();
  const { data: employees } = await supabase
    .from("employees")
    .select("*")
    .eq("org_id", session!.org.id)
    .order("created_at", { ascending: false })
    .returns<Employee[]>();

  return (
    <>
      <PageHeader title="Employees" description="Riders, home areas and emergency contacts." />
      <EmployeesClient employees={employees ?? []} />
    </>
  );
}

