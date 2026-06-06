import { redirect } from "next/navigation";
import { Car } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createOrg } from "./actions";

export default async function OnboardingPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Already a member of an org? Go straight to the dashboard.
  const { count } = await supabase
    .from("memberships")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);
  if (count && count > 0) redirect("/dashboard");

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-md rounded-xl border bg-card p-8">
        <div className="mb-6 flex items-center gap-2 font-semibold">
          <Car className="size-6 text-primary" /> Convoy
        </div>
        <h1 className="text-xl font-semibold">Name your workspace</h1>
        <p className="mt-1 text-sm text-muted">
          This is your company&apos;s isolated tenant. You&apos;ll be the owner.
        </p>
        <form action={createOrg} className="mt-6 space-y-4">
          <input
            name="name"
            required
            placeholder="e.g. Acme Corp"
            className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <button
            type="submit"
            className="w-full rounded-md bg-primary py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            Create workspace
          </button>
        </form>
      </div>
    </main>
  );
}

