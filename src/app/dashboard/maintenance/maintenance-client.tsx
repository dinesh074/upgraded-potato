"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { inputClass, labelClass, btnPrimary, btnGhost, cellHead, cell } from "@/lib/ui";
import type { MaintenanceRecord, Vehicle } from "@/lib/types";
import { createMaintenance, updateMaintenance, deleteMaintenance, type MaintenanceInput } from "./actions";

const EMPTY: MaintenanceInput = {
  vehicle_id: "",
  service_date: new Date().toISOString().slice(0, 10),
  service_type: "",
  cost: 0,
  odometer: "",
  vendor: "",
  next_service_on: "",
  notes: "",
};

export function MaintenanceClient({ records, vehicles }: { records: MaintenanceRecord[]; vehicles: Vehicle[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MaintenanceRecord | null>(null);
  const [form, setForm] = useState<MaintenanceInput>(EMPTY);
  const [pending, start] = useTransition();

  const vehicleName = (id: string) => vehicles.find((v) => v.id === id)?.reg_number ?? "—";

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY, vehicle_id: vehicles[0]?.id ?? "" });
    setOpen(true);
  }
  function openEdit(r: MaintenanceRecord) {
    setEditing(r);
    setForm({
      vehicle_id: r.vehicle_id,
      service_date: r.service_date,
      service_type: r.service_type ?? "",
      cost: r.cost,
      odometer: r.odometer != null ? String(r.odometer) : "",
      vendor: r.vendor ?? "",
      next_service_on: r.next_service_on ?? "",
      notes: r.notes ?? "",
    });
    setOpen(true);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = editing ? await updateMaintenance(editing.id, form) : await createMaintenance(form);
      if (res?.error) { toast.error(res.error); return; }
      toast.success(editing ? "Record updated" : "Service logged");
      setOpen(false);
      router.refresh();
    });
  }

  function remove(r: MaintenanceRecord) {
    if (!confirm("Delete this service record?")) return;
    start(async () => {
      const res = await deleteMaintenance(r.id);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Record deleted");
      router.refresh();
    });
  }

  const set = (k: keyof MaintenanceInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="p-8">
      <div className="mb-4 flex justify-end">
        <button onClick={openCreate} disabled={vehicles.length === 0} className={btnPrimary} title={vehicles.length === 0 ? "Add a vehicle first" : ""}>
          <Plus className="size-4" /> Log service
        </button>
      </div>

      {records.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center text-sm text-muted">
          No service records yet. Log maintenance to track costs and next-service dates.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b bg-background">
              <tr>
                <th className={cellHead}>Date</th>
                <th className={cellHead}>Vehicle</th>
                <th className={cellHead}>Type</th>
                <th className={cellHead}>Cost</th>
                <th className={cellHead}>Next due</th>
                <th className={cellHead}></th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-b last:border-0">
                  <td className={`${cell} text-muted`}>{r.service_date}</td>
                  <td className={`${cell} font-medium`}>{vehicleName(r.vehicle_id)}</td>
                  <td className={`${cell} text-muted`}>{r.service_type || "—"}</td>
                  <td className={cell}>₹{Number(r.cost).toLocaleString("en-IN")}</td>
                  <td className={`${cell} text-muted`}>{r.next_service_on || "—"}</td>
                  <td className={`${cell} text-right`}>
                    <div className="flex justify-end gap-1">
                      <button onClick={() => openEdit(r)} className="rounded-md p-2 text-muted hover:bg-background" title="Edit">
                        <Pencil className="size-4" />
                      </button>
                      <button onClick={() => remove(r)} className="rounded-md p-2 text-danger hover:bg-danger/10" title="Delete">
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

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit service record" : "Log service"}>
        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Vehicle</label>
              <select required value={form.vehicle_id} onChange={set("vehicle_id")} className={inputClass}>
                <option value="">— Select —</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.reg_number}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Service date</label>
              <input type="date" value={form.service_date} onChange={set("service_date")} className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Service type</label>
              <input value={form.service_type} onChange={set("service_type")} className={inputClass} placeholder="Oil change" />
            </div>
            <div>
              <label className={labelClass}>Cost (₹)</label>
              <input type="number" min={0} value={form.cost} onChange={set("cost")} className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Odometer (km)</label>
              <input type="number" min={0} value={form.odometer} onChange={set("odometer")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Next service on</label>
              <input type="date" value={form.next_service_on} onChange={set("next_service_on")} className={inputClass} />
            </div>
          </div>
          <div>
            <label className={labelClass}>Vendor</label>
            <input value={form.vendor} onChange={set("vendor")} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Notes</label>
            <textarea value={form.notes} onChange={set("notes")} className={inputClass} rows={2} />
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

