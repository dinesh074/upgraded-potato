"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Users, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { inputClass, labelClass, btnPrimary, btnGhost, cellHead, cell } from "@/lib/ui";
import type { Trip, TripStatus, Vehicle, Driver } from "@/lib/types";
import { createTrip, updateTrip, deleteTrip, setTripStatus, type TripInput } from "./actions";

export type TripRow = Trip & { rider_count: number };

const STATUS_TONE: Record<TripStatus, string> = {
  scheduled: "bg-muted/10 text-muted",
  assigned: "bg-primary/10 text-primary",
  started: "bg-warning/10 text-warning",
  completed: "bg-success/10 text-success",
  cancelled: "bg-danger/10 text-danger",
  no_show: "bg-danger/10 text-danger",
};

const STATUSES: TripStatus[] = ["scheduled", "assigned", "started", "completed", "cancelled", "no_show"];

function toLocalInput(iso: string) {
  const d = new Date(iso);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
}

const EMPTY: TripInput = {
  direction: "login",
  shift: "",
  zone: "",
  scheduled_at: toLocalInput(new Date().toISOString()),
  pickup_address: "",
  drop_address: "",
  vehicle_id: "",
  driver_id: "",
};

export function TripsClient({ trips, vehicles, drivers }: { trips: TripRow[]; vehicles: Vehicle[]; drivers: Driver[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Trip | null>(null);
  const [form, setForm] = useState<TripInput>(EMPTY);
  const [pending, start] = useTransition();

  const vName = (id: string | null) => vehicles.find((v) => v.id === id)?.reg_number ?? "—";
  const dName = (id: string | null) => drivers.find((d) => d.id === id)?.name ?? "—";

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY, scheduled_at: toLocalInput(new Date().toISOString()) });
    setOpen(true);
  }
  function openEdit(t: Trip) {
    setEditing(t);
    setForm({
      direction: t.direction,
      shift: t.shift ?? "",
      zone: t.zone ?? "",
      scheduled_at: toLocalInput(t.scheduled_at),
      pickup_address: t.pickup_address ?? "",
      drop_address: t.drop_address ?? "",
      vehicle_id: t.vehicle_id ?? "",
      driver_id: t.driver_id ?? "",
    });
    setOpen(true);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = editing ? await updateTrip(editing.id, form) : await createTrip(form);
      if (res?.error) { toast.error(res.error); return; }
      toast.success(editing ? "Trip updated" : "Trip scheduled");
      setOpen(false);
      router.refresh();
    });
  }

  function changeStatus(t: Trip, status: TripStatus) {
    start(async () => {
      const res = await setTripStatus(t.id, status);
      if (res?.error) { toast.error(res.error); return; }
      router.refresh();
    });
  }

  function remove(t: Trip) {
    if (!confirm("Delete this trip?")) return;
    start(async () => {
      const res = await deleteTrip(t.id);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Trip deleted");
      router.refresh();
    });
  }

  const set = (k: keyof TripInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="p-8">
      <div className="mb-4 flex justify-end gap-2">
        <Link href="/dashboard/trips/plan" className={btnGhost}>
          <Sparkles className="size-4" /> Plan roster
        </Link>
        <button onClick={openCreate} className={btnPrimary}>
          <Plus className="size-4" /> Schedule trip
        </button>
      </div>

      {trips.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center text-sm text-muted">
          No trips scheduled. Create a trip, assign a cab and driver, then add riders.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b bg-background">
              <tr>
                <th className={cellHead}>Scheduled</th>
                <th className={cellHead}>Direction</th>
                <th className={cellHead}>Zone</th>
                <th className={cellHead}>Vehicle</th>
                <th className={cellHead}>Driver</th>
                <th className={cellHead}>Riders</th>
                <th className={cellHead}>Status</th>
                <th className={cellHead}></th>
              </tr>
            </thead>
            <tbody>
              {trips.map((t) => (
                <tr key={t.id} className="border-b last:border-0">
                  <td className={`${cell} text-muted`}>{new Date(t.scheduled_at).toLocaleString()}</td>
                  <td className={`${cell} capitalize`}>{t.direction}</td>
                  <td className={`${cell} text-muted`}>{t.zone || "—"}</td>
                  <td className={`${cell} text-muted`}>{vName(t.vehicle_id)}</td>
                  <td className={`${cell} text-muted`}>{dName(t.driver_id)}</td>
                  <td className={cell}>
                    <Link href={`/dashboard/trips/${t.id}`} className="inline-flex items-center gap-1 text-primary hover:underline">
                      <Users className="size-3.5" /> {t.rider_count}
                    </Link>
                  </td>
                  <td className={cell}>
                    <select
                      value={t.status}
                      onChange={(e) => changeStatus(t, e.target.value as TripStatus)}
                      className={`rounded-full border-0 px-2 py-1 text-xs font-medium capitalize ${STATUS_TONE[t.status]}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s.replace("_", " ")}</option>
                      ))}
                    </select>
                  </td>
                  <td className={`${cell} text-right`}>
                    <div className="flex justify-end gap-1">
                      <Link href={`/dashboard/trips/${t.id}`} className="rounded-md px-2 py-1 text-xs text-primary hover:bg-background">Manage</Link>
                      <button onClick={() => openEdit(t)} className="rounded-md p-2 text-muted hover:bg-background" title="Edit">
                        <Pencil className="size-4" />
                      </button>
                      <button onClick={() => remove(t)} className="rounded-md p-2 text-danger hover:bg-danger/10" title="Delete">
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit trip" : "Schedule trip"}>
        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Direction</label>
              <select value={form.direction} onChange={set("direction")} className={inputClass}>
                <option value="login">Login (to office)</option>
                <option value="logout">Logout (from office)</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Shift</label>
              <input value={form.shift} onChange={set("shift")} className={inputClass} placeholder="Morning" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Zone</label>
              <input value={form.zone} onChange={set("zone")} className={inputClass} placeholder="North / Whitefield" />
            </div>
            <div>
              <label className={labelClass}>Scheduled at</label>
              <input type="datetime-local" value={form.scheduled_at} onChange={set("scheduled_at")} className={inputClass} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Pickup</label>
              <input value={form.pickup_address} onChange={set("pickup_address")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Drop</label>
              <input value={form.drop_address} onChange={set("drop_address")} className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Vehicle</label>
              <select value={form.vehicle_id} onChange={set("vehicle_id")} className={inputClass}>
                <option value="">— Unassigned —</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.reg_number}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Driver</label>
              <select value={form.driver_id} onChange={set("driver_id")} className={inputClass}>
                <option value="">— Unassigned —</option>
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className={btnGhost}>Cancel</button>
            <button type="submit" disabled={pending} className={btnPrimary}>{pending ? "Saving…" : "Save"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

