"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { inputClass, labelClass, btnPrimary, btnGhost, cellHead, cell } from "@/lib/ui";
import type { Driver, Vehicle, Vendor } from "@/lib/types";
import { createDriver, updateDriver, deleteDriver, type DriverInput } from "./actions";

const EMPTY: DriverInput = {
  name: "",
  phone: "",
  license_number: "",
  license_expiry: "",
  assigned_vehicle_id: "",
  vendor_id: "",
  status: "active",
};

export function DriversClient({ drivers, vehicles, vendors }: { drivers: Driver[]; vehicles: Vehicle[]; vendors: Vendor[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Driver | null>(null);
  const [form, setForm] = useState<DriverInput>(EMPTY);
  const [pending, start] = useTransition();

  const vehicleName = (id: string | null) => {
    if (!id) return "—";
    const v = vehicles.find((x) => x.id === id);
    return v ? v.reg_number : "—";
  };
  const vendorName = (id: string | null) => vendors.find((x) => x.id === id)?.name ?? "In-house";

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }
  function openEdit(d: Driver) {
    setEditing(d);
    setForm({
      name: d.name,
      phone: d.phone ?? "",
      license_number: d.license_number ?? "",
      license_expiry: d.license_expiry ?? "",
      assigned_vehicle_id: d.assigned_vehicle_id ?? "",
      vendor_id: d.vendor_id ?? "",
      status: d.status,
    });
    setOpen(true);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = editing ? await updateDriver(editing.id, form) : await createDriver(form);
      if (res?.error) { toast.error(res.error); return; }
      toast.success(editing ? "Driver updated" : "Driver added");
      setOpen(false);
      router.refresh();
    });
  }

  function remove(d: Driver) {
    if (!confirm(`Delete ${d.name}?`)) return;
    start(async () => {
      const res = await deleteDriver(d.id);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Driver deleted");
      router.refresh();
    });
  }

  const set = (k: keyof DriverInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="p-8">
      <div className="mb-4 flex justify-end">
        <button onClick={openCreate} className={btnPrimary}>
          <Plus className="size-4" /> Add driver
        </button>
      </div>

      {drivers.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center text-sm text-muted">
          No drivers yet. Add drivers to assign them to trips.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b bg-background">
              <tr>
                <th className={cellHead}>Name</th>
                <th className={cellHead}>Phone</th>
                <th className={cellHead}>Licence</th>
                <th className={cellHead}>Vendor</th>
                <th className={cellHead}>Vehicle</th>
                <th className={cellHead}>Status</th>
                <th className={cellHead}></th>
              </tr>
            </thead>
            <tbody>
              {drivers.map((d) => (
                <tr key={d.id} className="border-b last:border-0">
                  <td className={`${cell} font-medium`}>{d.name}</td>
                  <td className={`${cell} text-muted`}>{d.phone || "—"}</td>
                  <td className={`${cell} text-muted`}>{d.license_number || "—"}</td>
                  <td className={`${cell} text-muted`}>{vendorName(d.vendor_id)}</td>
                  <td className={`${cell} text-muted`}>{vehicleName(d.assigned_vehicle_id)}</td>
                  <td className={cell}>
                    <span className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${d.status === "active" ? "bg-success/10 text-success" : "bg-muted/10 text-muted"}`}>
                      {d.status}
                    </span>
                  </td>
                  <td className={`${cell} text-right`}>
                    <div className="flex justify-end gap-1">
                      <button onClick={() => openEdit(d)} className="rounded-md p-2 text-muted hover:bg-background" title="Edit">
                        <Pencil className="size-4" />
                      </button>
                      <button onClick={() => remove(d)} className="rounded-md p-2 text-danger hover:bg-danger/10" title="Delete">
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

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit driver" : "Add driver"}>
        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Name</label>
              <input required value={form.name} onChange={set("name")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Phone</label>
              <input value={form.phone} onChange={set("phone")} className={inputClass} placeholder="9876543210" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Licence number</label>
              <input value={form.license_number} onChange={set("license_number")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Licence expiry</label>
              <input type="date" value={form.license_expiry} onChange={set("license_expiry")} className={inputClass} />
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Assigned vehicle</label>
              <select value={form.assigned_vehicle_id} onChange={set("assigned_vehicle_id")} className={inputClass}>
                <option value="">— None —</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.reg_number}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select value={form.status} onChange={set("status")} className={inputClass}>
                <option value="active">active</option>
                <option value="inactive">inactive</option>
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

