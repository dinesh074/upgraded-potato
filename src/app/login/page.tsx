"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Car, KeyRound, ShieldAlert, ShieldCheck, MapPin } from "lucide-react";
import { toast } from "sonner";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const BENEFITS = [
  { icon: KeyRound, text: "OTP-verified boarding for every rider" },
  { icon: ShieldAlert, text: "One-tap SOS escalates straight to security" },
  { icon: ShieldCheck, text: "Vehicles stay road-legal with expiry alerts" },
  { icon: MapPin, text: "Shift rostering with live trip tracking" },
];

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    router.push(params.get("next") || "/dashboard");
    router.refresh();
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      {/* Brand / benefits panel */}
      <aside className="relative hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold">
          <Car className="size-6" /> Convoy
        </Link>
        <div>
          <h2 className="max-w-sm text-3xl font-bold leading-tight">
            Move your people safely, every single shift.
          </h2>
          <ul className="mt-8 space-y-4 text-sm">
            {BENEFITS.map((b) => (
              <li key={b.text} className="flex items-center gap-3">
                <span className="flex size-9 items-center justify-center rounded-lg bg-primary-foreground/15">
                  <b.icon className="size-5" />
                </span>
                {b.text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm opacity-80">
          Per-vehicle pricing · GST invoices · Cancel anytime
        </p>
      </aside>

      {/* Login form */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Link
            href="/"
            className="mb-6 flex items-center gap-2 font-semibold lg:hidden"
          >
            <Car className="size-6 text-primary" /> Convoy
          </Link>
          <h1 className="text-2xl font-semibold">Welcome back</h1>
          <p className="mt-1 text-sm text-muted">Log in to your workspace.</p>
          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <input
              type="email"
              required
              placeholder="Work email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-primary py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Logging in…" : "Log in"}
            </button>
          </form>
          <p className="mt-4 text-center text-sm text-muted">
            New here?{" "}
            <Link href="/signup" className="text-primary hover:underline">
              Create a workspace
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

