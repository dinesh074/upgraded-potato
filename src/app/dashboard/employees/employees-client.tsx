"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { inputClass, labelClass, btnPrimary, btnGhost, cellHead, cell } from "@/lib/ui";
import type { Employee } from "@/lib/types";
import { createEmployee, updateEmployee, deleteEmployee, type EmployeeInput } from "./actions";

const EMPTY: EmployeeInput = {
  name: "",
  phone: "",
  emergency_contact: "",
  home_address: "",
  zone: "",
  default_shift: "",
  status: "active",
};

export function EmployeesClient({ employees }: { employees: Employee[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState<EmployeeInput>(EMPTY);
  const [pending, start] = useTransition();

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }
  function openEdit(emp: Employee) {
    setEditing(emp);
    setForm({
      name: emp.name,
      phone: emp.phone ?? "",
      emergency_contact: emp.emergency_contact ?? "",
      home_address: emp.home_address ?? "",
      zone: emp.zone ?? "",
      default_shift: emp.default_shift ?? "",
      status: emp.status,
    });
    setOpen(true);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = editing ? await updateEmployee(editing.id, form) : await createEmployee(form);
      if (res?.error) { toast.error(res.error); return; }
      toast.success(editing ? "Employee updated" : "Employee added");
      setOpen(false);
      router.refresh();
    });
  }

  function remove(emp: Employee) {
    if (!confirm(`Delete ${emp.name}?`)) return;
    start(async () => {
      const res = await deleteEmployee(emp.id);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Employee deleted");
      router.refresh();
    });
  }

  const set = (k: keyof EmployeeInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="p-8">
      <div className="mb-4 flex justify-end">
        <button onClick={openCreate} className={btnPrimary}>
          <Plus className="size-4" /> Add employee
        </button>
      </div>

      {employees.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center text-sm text-muted">
          No employees yet. Add riders to schedule them onto trips.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b bg-background">
              <tr>
                <th className={cellHead}>Name</th>
                <th className={cellHead}>Phone</th>
                <th className={cellHead}>Zone</th>
                <th className={cellHead}>Home area</th>
                <th className={cellHead}>Shift</th>
                <th className={cellHead}>Status</th>
                <th className={cellHead}></th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp.id} className="border-b last:border-0">
                  <td className={`${cell} font-medium`}>{emp.name}</td>
                  <td className={`${cell} text-muted`}>{emp.phone || "—"}</td>
                  <td className={cell}>
                    {emp.zone ? (
                      <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">{emp.zone}</span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className={`${cell} text-muted`}>{emp.home_address || "—"}</td>
                  <td className={`${cell} text-muted`}>{emp.default_shift || "—"}</td>
                  <td className={cell}>
                    <span className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${emp.status === "active" ? "bg-success/10 text-success" : "bg-muted/10 text-muted"}`}>
                      {emp.status}
                    </span>
                  </td>
                  <td className={`${cell} text-right`}>
                    <div className="flex justify-end gap-1">
                      <button onClick={() => openEdit(emp)} className="rounded-md p-2 text-muted hover:bg-background" title="Edit">
                        <Pencil className="size-4" />
                      </button>
                      <button onClick={() => remove(emp)} className="rounded-md p-2 text-danger hover:bg-danger/10" title="Delete">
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

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit employee" : "Add employee"}>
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
              <label className={labelClass}>Emergency contact</label>
              <input value={form.emergency_contact} onChange={set("emergency_contact")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Default shift</label>
              <input value={form.default_shift} onChange={set("default_shift")} className={inputClass} placeholder="9:00–18:00" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Home address / area</label>
              <input value={form.home_address} onChange={set("home_address")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Zone (for pooling)</label>
              <input value={form.zone} onChange={set("zone")} className={inputClass} placeholder="North / Whitefield" />
            </div>
          </div>
          <div>
            <label className={labelClass}>Status</label>
            <select value={form.status} onChange={set("status")} className={inputClass}>
              <option value="active">active</option>
              <option value="inactive">inactive</option>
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

