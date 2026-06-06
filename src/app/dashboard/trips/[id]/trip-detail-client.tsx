"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, KeyRound, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { inputClass, labelClass, btnPrimary, cellHead, cell } from "@/lib/ui";
import type { BoardingStatus, Employee } from "@/lib/types";
import { addRider, removeRider } from "./rider-actions";

export interface RiderRow {
  id: string;
  employee_id: string;
  boarding_status: BoardingStatus;
  employees: { name: string; phone: string | null } | null;
}

const BOARD_TONE: Record<BoardingStatus, string> = {
  pending: "bg-muted/10 text-muted",
  boarded: "bg-success/10 text-success",
  no_show: "bg-danger/10 text-danger",
  dropped: "bg-primary/10 text-primary",
};

export function TripDetailClient({
  tripId,
  riders,
  employees,
  capacity,
}: {
  tripId: string;
  riders: RiderRow[];
  employees: Employee[];
  capacity: number | null;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState("");
  const [pending, start] = useTransition();
  const [otps, setOtps] = useState<Record<string, { code: string; wa: string | null }>>({});

  const takenIds = new Set(riders.map((r) => r.employee_id));
  const available = employees.filter((e) => !takenIds.has(e.id));
  const seatsLeft = capacity != null ? capacity - riders.length : null;
  const occupancy = capacity ? Math.round((riders.length / capacity) * 100) : null;
  const full = seatsLeft != null && seatsLeft <= 0;

  function add() {
    if (!selected) { toast.error("Select an employee"); return; }
    if (full) { toast.error("Cab is full — assign a higher-capacity vehicle or create another trip."); return; }
    start(async () => {
      const res = await addRider(tripId, selected);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Rider added");
      setSelected("");
      router.refresh();
    });
  }

  function remove(r: RiderRow) {
    start(async () => {
      const res = await removeRider(r.id, tripId);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Rider removed");
      router.refresh();
    });
  }

  async function genOtp(r: RiderRow) {
    const res = await fetch("/api/otp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ trip_id: tripId, employee_id: r.employee_id }),
    });
    const json = (await res.json()) as { code?: string; wa_url?: string | null; error?: string };
    if (!res.ok || !json.code) {
      toast.error(json.error ?? "Could not generate OTP");
      return;
    }
    setOtps((m) => ({ ...m, [r.id]: { code: json.code!, wa: json.wa_url ?? null } }));
    toast.success(`OTP for ${r.employees?.name ?? "rider"}: ${json.code}`);
  }

  return (
    <div className="space-y-6 p-8">
      {capacity != null && (
        <div className="rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Cab occupancy</span>
            <span className={full ? "font-medium text-danger" : seatsLeft === 1 ? "font-medium text-warning" : "text-muted"}>
              {riders.length} / {capacity} seats{occupancy != null ? ` · ${occupancy}%` : ""}{full ? " · FULL" : ""}
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-background">
            <div className={`h-full ${full ? "bg-danger" : "bg-primary"}`} style={{ width: `${Math.min(100, occupancy ?? 0)}%` }} />
          </div>
        </div>
      )}

      <div className="flex items-end gap-3 rounded-xl border bg-card p-4">
        <div className="flex-1">
          <label className={labelClass}>
            Add rider{capacity != null ? ` (${Math.max(0, seatsLeft ?? 0)} seat${seatsLeft === 1 ? "" : "s"} left)` : ""}
          </label>
          <select value={selected} onChange={(e) => setSelected(e.target.value)} className={inputClass}>
            <option value="">— Select employee —</option>
            {available.map((e) => (
              <option key={e.id} value={e.id}>{e.name}{e.zone ? ` · ${e.zone}` : e.home_address ? ` · ${e.home_address}` : ""}</option>
            ))}
          </select>
        </div>
        <button onClick={add} disabled={pending || !selected || full} className={btnPrimary}>
          <Plus className="size-4" /> Add
        </button>
      </div>

      {riders.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center text-sm text-muted">
          No riders on this trip yet.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b bg-background">
              <tr>
                <th className={cellHead}>Rider</th>
                <th className={cellHead}>Phone</th>
                <th className={cellHead}>Boarding</th>
                <th className={cellHead}>Boarding OTP</th>
                <th className={cellHead}></th>
              </tr>
            </thead>
            <tbody>
              {riders.map((r) => {
                const otp = otps[r.id];
                return (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className={`${cell} font-medium`}>{r.employees?.name ?? "—"}</td>
                    <td className={`${cell} text-muted`}>{r.employees?.phone ?? "—"}</td>
                    <td className={cell}>
                      <span className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${BOARD_TONE[r.boarding_status]}`}>
                        {r.boarding_status.replace("_", " ")}
                      </span>
                    </td>
                    <td className={cell}>
                      {otp ? (
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-background px-2 py-1 font-mono text-base tracking-widest">{otp.code}</span>
                          {otp.wa && (
                            <a href={otp.wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-success hover:underline" title="Send via WhatsApp">
                              <MessageCircle className="size-4" />
                            </a>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                    <td className={`${cell} text-right`}>
                      <div className="flex justify-end gap-1">
                        <button onClick={() => genOtp(r)} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-primary hover:bg-background" title="Generate OTP">
                          <KeyRound className="size-4" /> OTP
                        </button>
                        <button onClick={() => remove(r)} className="rounded-md p-2 text-danger hover:bg-danger/10" title="Remove">
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

