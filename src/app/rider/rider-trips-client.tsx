"use client";

import { useState } from "react";
import { KeyRound, MapPin, Clock } from "lucide-react";
import { toast } from "sonner";
import { btnPrimary } from "@/lib/ui";
import type { BoardingStatus, TripDirection, TripStatus } from "@/lib/types";

export interface MyRide {
  id: string;
  boarding_status: BoardingStatus;
  trips: {
    id: string;
    scheduled_at: string;
    direction: TripDirection;
    status: TripStatus;
    pickup_address: string | null;
    drop_address: string | null;
  } | null;
}

export function RiderTrips({ employeeId, rides }: { employeeId: string; rides: MyRide[] }) {
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  async function getOtp(ride: MyRide) {
    if (!ride.trips) return;
    setBusy(ride.id);
    try {
      const res = await fetch("/api/otp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ trip_id: ride.trips.id, employee_id: employeeId }),
      });
      const json = (await res.json()) as { code?: string; error?: string };
      if (!res.ok || !json.code) {
        toast.error(json.error ?? "Could not get OTP");
        return;
      }
      setCodes((m) => ({ ...m, [ride.id]: json.code! }));
    } finally {
      setBusy(null);
    }
  }

  if (rides.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-card p-6 text-center text-sm text-muted">
        No upcoming trips. You&apos;ll see your scheduled cabs here.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-medium text-muted">Upcoming trips</h2>
      {rides.map((r) => {
        const t = r.trips!;
        const code = codes[r.id];
        return (
          <div key={r.id} className="rounded-xl border bg-card p-4">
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

            {code ? (
              <div className="mt-3 rounded-lg bg-primary/10 p-3 text-center">
                <p className="text-xs text-muted">Show this OTP to your driver</p>
                <p className="font-mono text-3xl font-semibold tracking-[0.3em] text-primary">{code}</p>
              </div>
            ) : (
              <button onClick={() => getOtp(r)} disabled={busy === r.id} className={`mt-3 w-full ${btnPrimary}`}>
                <KeyRound className="size-4" /> {busy === r.id ? "Getting…" : "Get boarding OTP"}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

