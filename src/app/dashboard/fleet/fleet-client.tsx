"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { inputClass, labelClass, btnPrimary, btnGhost, cellHead, cell } from "@/lib/ui";
import type { Vehicle, VehicleStatus, Vendor } from "@/lib/types";
import { createVehicle, updateVehicle, deleteVehicle, type VehicleInput } from "./actions";

const STATUS_TONE: Record<VehicleStatus, string> = {
  active: "bg-success/10 text-success",
  maintenance: "bg-warning/10 text-warning",
  retired: "bg-muted/10 text-muted",
};

const EMPTY: VehicleInput = {
  reg_number: "",
  make: "",
  model: "",
  vehicle_type: "sedan",
  seating_capacity: 4,
  odometer: 0,
  status: "active",
  vendor_id: "",
};

export function FleetClient({ vehicles, vendors }: { vehicles: Vehicle[]; vendors: Vendor[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [form, setForm] = useState<VehicleInput>(EMPTY);
  const [pending, start] = useTransition();

  const vendorName = (id: string | null) => vendors.find((x) => x.id === id)?.name ?? "In-house";

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }
  function openEdit(v: Vehicle) {
    setEditing(v);
    setForm({
      reg_number: v.reg_number,
      make: v.make ?? "",
      model: v.model ?? "",
      vehicle_type: v.vehicle_type,
      seating_capacity: v.seating_capacity,
      odometer: v.odometer,
      status: v.status,
      vendor_id: v.vendor_id ?? "",
    });
    setOpen(true);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = editing ? await updateVehicle(editing.id, form) : await createVehicle(form);
      if (res?.error) { toast.error(res.error); return; }
      toast.success(editing ? "Vehicle updated" : "Vehicle added");
      setOpen(false);
      router.refresh();
    });
  }

  function remove(v: Vehicle) {
    if (!confirm(`Delete ${v.reg_number}? This cannot be undone.`)) return;
    start(async () => {
      const res = await deleteVehicle(v.id);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Vehicle deleted");
      router.refresh();
    });
  }

  const set = (k: keyof VehicleInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="p-8">
      <div className="mb-4 flex justify-end">
        <button onClick={openCreate} className={btnPrimary}>
          <Plus className="size-4" /> Add vehicle
        </button>
      </div>

      {vehicles.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center text-sm text-muted">
          No vehicles yet. Add your first cab to start scheduling trips.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b bg-background">
              <tr>
                <th className={cellHead}>Reg. number</th>
                <th className={cellHead}>Vehicle</th>
                <th className={cellHead}>Type</th>
                <th className={cellHead}>Vendor</th>
                <th className={cellHead}>Seats</th>
                <th className={cellHead}>Status</th>
                <th className={cellHead}></th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v.id} className="border-b last:border-0">
                  <td className={`${cell} font-medium`}>{v.reg_number}</td>
                  <td className={`${cell} text-muted`}>{[v.make, v.model].filter(Boolean).join(" ") || "—"}</td>
                  <td className={`${cell} capitalize text-muted`}>{v.vehicle_type}</td>
                  <td className={`${cell} text-muted`}>{vendorName(v.vendor_id)}</td>
                  <td className={`${cell} text-muted`}>{v.seating_capacity}</td>
                  <td className={cell}>
                    <span className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${STATUS_TONE[v.status]}`}>
                      {v.status}
                    </span>
                  </td>
                  <td className={`${cell} text-right`}>
                    <div className="flex justify-end gap-1">
                      <Link href={`/dashboard/fleet/${v.id}`} className="rounded-md p-2 text-muted hover:bg-background" title="Documents">
                        <FileText className="size-4" />
                      </Link>
                      <button onClick={() => openEdit(v)} className="rounded-md p-2 text-muted hover:bg-background" title="Edit">
                        <Pencil className="size-4" />
                      </button>
                      <button onClick={() => remove(v)} className="rounded-md p-2 text-danger hover:bg-danger/10" title="Delete">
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

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit vehicle" : "Add vehicle"}>
        <form onSubmit={save} className="space-y-3">
          <div>
            <label className={labelClass}>Registration number</label>
            <input required value={form.reg_number} onChange={set("reg_number")} className={inputClass} placeholder="KA01AB1234" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Make</label>
              <input value={form.make} onChange={set("make")} className={inputClass} placeholder="Toyota" />
            </div>
            <div>
              <label className={labelClass}>Model</label>
              <input value={form.model} onChange={set("model")} className={inputClass} placeholder="Etios" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Type</label>
              <select value={form.vehicle_type} onChange={set("vehicle_type")} className={inputClass}>
                {["hatchback", "sedan", "suv", "tempo", "bus", "other"].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Seating capacity</label>
              <input type="number" min={1} value={form.seating_capacity} onChange={set("seating_capacity")} className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Odometer (km)</label>
              <input type="number" min={0} value={form.odometer} onChange={set("odometer")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select value={form.status} onChange={set("status")} className={inputClass}>
                {["active", "maintenance", "retired"].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Vendor (supplier)</label>
            <select value={form.vendor_id} onChange={set("vendor_id")} className={inputClass}>
              <option value="">In-house (no vendor)</option>
              {vendors.map((vn) => (
                <option key={vn.id} value={vn.id}>{vn.name}</option>
              ))}
            </select>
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

