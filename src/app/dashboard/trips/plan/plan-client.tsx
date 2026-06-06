"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Users, Car } from "lucide-react";
import { toast } from "sonner";
import { inputClass, labelClass, btnPrimary } from "@/lib/ui";
import type { Employee, TripDirection } from "@/lib/types";
import { autoAllot } from "./actions";

const UNZONED = "Unzoned";

function localNow() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function PlanClient({
  employees,
  vehicleCount,
  driverCount,
}: {
  employees: Employee[];
  vehicleCount: number;
  driverCount: number;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const [scheduledAt, setScheduledAt] = useState(localNow());
  const [direction, setDirection] = useState<TripDirection>("login");
  const [shift, setShift] = useState("");
  const [capacity, setCapacity] = useState(4);
  const [assign, setAssign] = useState(true);
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const zones = useMemo(() => {
    const map = new Map<string, Employee[]>();
    for (const e of employees) {
      const z = e.zone?.trim() || UNZONED;
      if (!map.has(z)) map.set(z, []);
      map.get(z)!.push(e);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [employees]);

  const selectedIds = Object.keys(selected).filter((id) => selected[id]);

  const estimate = useMemo(() => {
    let cabs = 0;
    for (const [, list] of zones) {
      const n = list.filter((e) => selected[e.id]).length;
      cabs += Math.ceil(n / Math.max(1, capacity));
    }
    const occ = cabs > 0 ? Math.round((selectedIds.length / (cabs * capacity)) * 100) : 0;
    return { cabs, occ };
  }, [zones, selected, capacity, selectedIds.length]);

  function toggle(id: string) {
    setSelected((s) => ({ ...s, [id]: !s[id] }));
  }
  function toggleZone(list: Employee[], on: boolean) {
    setSelected((s) => {
      const next = { ...s };
      for (const e of list) next[e.id] = on;
      return next;
    });
  }
  function selectAll(on: boolean) {
    setSelected(() => {
      const next: Record<string, boolean> = {};
      if (on) for (const e of employees) next[e.id] = true;
      return next;
    });
  }

  function run() {
    if (selectedIds.length === 0) { toast.error("Select employees to allot"); return; }
    start(async () => {
      const res = await autoAllot({
        scheduled_at: scheduledAt,
        direction,
        shift,
        capacity,
        employee_ids: selectedIds,
        assign_resources: assign,
      });
      if (res?.error) { toast.error(res.error); return; }
      toast.success(`Created ${res.trips_created} cab(s) across ${res.zones} zone(s) for ${res.riders_placed} riders.`);
      router.push("/dashboard/trips");
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 p-8 lg:grid-cols-3">
      {/* Controls */}
      <div className="space-y-4 lg:col-span-1">
        <div className="space-y-3 rounded-xl border bg-card p-5">
          <div>
            <label className={labelClass}>Scheduled at</label>
            <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Direction</label>
              <select value={direction} onChange={(e) => setDirection(e.target.value as TripDirection)} className={inputClass}>
                <option value="login">Login (to office)</option>
                <option value="logout">Logout (from office)</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Cab capacity</label>
              <input type="number" min={1} max={20} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className={inputClass} />
            </div>
          </div>
          <div>
            <label className={labelClass}>Shift</label>
            <input value={shift} onChange={(e) => setShift(e.target.value)} className={inputClass} placeholder="Morning" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={assign} onChange={(e) => setAssign(e.target.checked)} />
            Auto-assign vehicles &amp; drivers ({vehicleCount} / {driverCount} active)
          </label>
        </div>

        <div className="rounded-xl border bg-card p-5">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="flex items-center justify-center gap-1 text-2xl font-semibold"><Users className="size-4 text-primary" />{selectedIds.length}</p>
              <p className="text-xs text-muted">Riders</p>
            </div>
            <div>
              <p className="flex items-center justify-center gap-1 text-2xl font-semibold"><Car className="size-4 text-primary" />{estimate.cabs}</p>
              <p className="text-xs text-muted">Cabs needed</p>
            </div>
            <div>
              <p className="text-2xl font-semibold">{estimate.occ}%</p>
              <p className="text-xs text-muted">Avg occupancy</p>
            </div>
          </div>
          <button onClick={run} disabled={pending || selectedIds.length === 0} className={`mt-4 w-full ${btnPrimary}`}>
            <Sparkles className="size-4" /> {pending ? "Allotting…" : "Auto-allot cabs"}
          </button>
        </div>
      </div>

      {/* Employee selection by zone */}
      <div className="space-y-4 lg:col-span-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium text-muted">Select employees (clubbed by zone)</h2>
          <div className="flex gap-2 text-sm">
            <button onClick={() => selectAll(true)} className="text-primary hover:underline">Select all</button>
            <button onClick={() => selectAll(false)} className="text-muted hover:underline">Clear</button>
          </div>
        </div>

        {employees.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-card p-12 text-center text-sm text-muted">
            No active employees. Add employees (with zones) first.
          </div>
        ) : (
          zones.map(([zone, list]) => {
            const chosen = list.filter((e) => selected[e.id]).length;
            return (
              <div key={zone} className="overflow-hidden rounded-xl border bg-card">
                <div className="flex items-center justify-between border-b bg-background px-4 py-2">
                  <span className="text-sm font-medium">
                    {zone} <span className="text-muted">· {chosen}/{list.length}</span>
                  </span>
                  <div className="flex gap-2 text-xs">
                    <button onClick={() => toggleZone(list, true)} className="text-primary hover:underline">All</button>
                    <button onClick={() => toggleZone(list, false)} className="text-muted hover:underline">None</button>
                  </div>
                </div>
                <ul className="divide-y">
                  {list.map((e) => (
                    <li key={e.id}>
                      <label className="flex cursor-pointer items-center gap-3 px-4 py-2 text-sm hover:bg-background">
                        <input type="checkbox" checked={!!selected[e.id]} onChange={() => toggle(e.id)} />
                        <span className="font-medium">{e.name}</span>
                        {e.home_address && <span className="text-muted">· {e.home_address}</span>}
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

