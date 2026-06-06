"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, MapPin, Check } from "lucide-react";
import { toast } from "sonner";
import type { BoardingStatus, TripDirection, TripStatus } from "@/lib/types";

export interface DriverTrip {
  id: string;
  scheduled_at: string;
  direction: TripDirection;
  status: TripStatus;
  pickup_address: string | null;
  drop_address: string | null;
  riders: { id: string; employee_id: string; boarding_status: BoardingStatus; name: string }[];
}

export function DriverTrips({ trips }: { trips: DriverTrip[] }) {
  const router = useRouter();
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  async function verify(tripId: string, riderId: string, employeeId: string) {
    const code = (codes[riderId] ?? "").trim();
    if (!code) {
      toast.error("Enter the rider's OTP");
      return;
    }
    setBusy(riderId);
    try {
      const res = await fetch("/api/otp/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ trip_id: tripId, employee_id: employeeId, code }),
      });
      const json = (await res.json()) as { verified?: boolean; error?: string };
      if (!res.ok) {
        toast.error(json.error ?? "Verification failed");
        return;
      }
      if (json.verified) {
        toast.success("Verified — rider boarded.");
        setCodes((m) => ({ ...m, [riderId]: "" }));
        router.refresh();
      } else {
        toast.error("Invalid or expired OTP.");
      }
    } finally {
      setBusy(null);
    }
  }

  if (trips.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-card p-6 text-center text-sm text-muted">
        No assigned trips right now.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-medium text-muted">Your trips</h2>
      {trips.map((t) => (
        <div key={t.id} className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium capitalize">{t.direction} trip</span>
            <span className="rounded-full bg-background px-2 py-1 text-xs capitalize text-muted">{t.status}</span>
          </div>
          <p className="mt-2 flex items-center gap-1 text-sm text-muted">
            <Clock className="size-3.5" /> {new Date(t.scheduled_at).toLocaleString()}
          </p>
          <p className="mt-1 flex items-center gap-1 text-sm text-muted">
            <MapPin className="size-3.5" /> {t.pickup_address ?? "—"} → {t.drop_address ?? "—"}
          </p>

          <div className="mt-3 space-y-2 border-t pt-3">
            {t.riders.length === 0 ? (
              <p className="text-sm text-muted">No riders on this trip.</p>
            ) : (
              t.riders.map((r) => (
                <div key={r.id} className="flex items-center gap-2">
                  <span className="flex-1 text-sm">{r.name}</span>
                  {r.boarding_status === "boarded" ? (
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-success">
                      <Check className="size-4" /> Boarded
                    </span>
                  ) : (
                    <>
                      <input
                        inputMode="numeric"
                        placeholder="OTP"
                        value={codes[r.id] ?? ""}
                        onChange={(e) => setCodes((m) => ({ ...m, [r.id]: e.target.value }))}
                        className="w-24 rounded-md border bg-background px-2 py-1.5 text-center text-sm tracking-widest outline-none focus:border-primary"
                      />
                      <button
                        onClick={() => verify(t.id, r.id, r.employee_id)}
                        disabled={busy === r.id}
                        className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
                      >
                        {busy === r.id ? "…" : "Verify"}
                      </button>
                    </>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

