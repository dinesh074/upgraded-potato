"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";

/** Driver-side: type the rider's boarding OTP to verify & start the trip. */
export function OtpVerify() {
  const [tripId, setTripId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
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
        toast.success("Verified — rider boarded, trip started.");
        setCode("");
      } else {
        toast.error("Invalid or expired OTP.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={verify} className="space-y-3 rounded-xl border bg-card p-5">
      <div className="flex items-center gap-2 font-medium">
        <KeyRound className="size-5 text-primary" /> Verify boarding OTP
      </div>
      <input
        required
        placeholder="Trip ID"
        value={tripId}
        onChange={(e) => setTripId(e.target.value)}
        className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
      />
      <input
        required
        placeholder="Employee ID"
        value={employeeId}
        onChange={(e) => setEmployeeId(e.target.value)}
        className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
      />
      <input
        required
        inputMode="numeric"
        placeholder="OTP from rider"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        className="w-full rounded-md border bg-background px-3 py-2 text-center text-lg tracking-widest outline-none focus:border-primary"
      />
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-md bg-primary py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
      >
        {busy ? "Verifying…" : "Verify & start trip"}
      </button>
    </form>
  );
}
