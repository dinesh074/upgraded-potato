"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { inputClass, labelClass, btnPrimary, btnGhost, cellHead, cell } from "@/lib/ui";
import type { Vendor } from "@/lib/types";
import { createVendor, updateVendor, deleteVendor, type VendorInput } from "./actions";

const EMPTY: VendorInput = {
  name: "",
  contact_person: "",
  phone: "",
  email: "",
  contract_start: "",
  contract_end: "",
  status: "active",
  notes: "",
};

function contractTone(end: string | null): string {
  if (!end) return "text-muted";
  const days = (new Date(end).getTime() - Date.now()) / 86400000;
  if (days < 0) return "text-danger font-medium";
  if (days < 30) return "text-warning font-medium";
  return "text-foreground";
}

export function VendorsClient({ vendors }: { vendors: Vendor[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Vendor | null>(null);
  const [form, setForm] = useState<VendorInput>(EMPTY);
  const [pending, start] = useTransition();

  function openCreate() {
    setEditing(null);
    setForm(EMPTY);
    setOpen(true);
  }
  function openEdit(v: Vendor) {
    setEditing(v);
    setForm({
      name: v.name,
      contact_person: v.contact_person ?? "",
      phone: v.phone ?? "",
      email: v.email ?? "",
      contract_start: v.contract_start ?? "",
      contract_end: v.contract_end ?? "",
      status: v.status,
      notes: v.notes ?? "",
    });
    setOpen(true);
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = editing ? await updateVendor(editing.id, form) : await createVendor(form);
      if (res?.error) { toast.error(res.error); return; }
      toast.success(editing ? "Vendor updated" : "Vendor added");
      setOpen(false);
      router.refresh();
    });
  }

  function remove(v: Vendor) {
    if (!confirm(`Delete ${v.name}? Vehicles/drivers will be unlinked, not deleted.`)) return;
    start(async () => {
      const res = await deleteVendor(v.id);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Vendor deleted");
      router.refresh();
    });
  }

  const set = (k: keyof VendorInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="p-8">
      <div className="mb-4 flex justify-end">
        <button onClick={openCreate} className={btnPrimary}>
          <Plus className="size-4" /> Add vendor
        </button>
      </div>

      {vendors.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center text-sm text-muted">
          No vendors yet. Add the transport contractors that supply your cabs &amp; drivers.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b bg-background">
              <tr>
                <th className={cellHead}>Vendor</th>
                <th className={cellHead}>Contact</th>
                <th className={cellHead}>Phone</th>
                <th className={cellHead}>Contract ends</th>
                <th className={cellHead}>Status</th>
                <th className={cellHead}></th>
              </tr>
            </thead>
            <tbody>
              {vendors.map((v) => (
                <tr key={v.id} className="border-b last:border-0">
                  <td className={`${cell} font-medium`}>{v.name}</td>
                  <td className={`${cell} text-muted`}>{v.contact_person || "—"}</td>
                  <td className={`${cell} text-muted`}>{v.phone || "—"}</td>
                  <td className={`${cell} ${contractTone(v.contract_end)}`}>{v.contract_end || "—"}</td>
                  <td className={cell}>
                    <span className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${v.status === "active" ? "bg-success/10 text-success" : "bg-muted/10 text-muted"}`}>
                      {v.status}
                    </span>
                  </td>
                  <td className={`${cell} text-right`}>
                    <div className="flex justify-end gap-1">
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

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? "Edit vendor" : "Add vendor"}>
        <form onSubmit={save} className="space-y-3">
          <div>
            <label className={labelClass}>Vendor name</label>
            <input required value={form.name} onChange={set("name")} className={inputClass} placeholder="Acme Travels Pvt Ltd" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Contact person</label>
              <input value={form.contact_person} onChange={set("contact_person")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Phone</label>
              <input value={form.phone} onChange={set("phone")} className={inputClass} placeholder="9876543210" />
            </div>
          </div>
          <div>
            <label className={labelClass}>Email</label>
            <input type="email" value={form.email} onChange={set("email")} className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Contract start</label>
              <input type="date" value={form.contract_start} onChange={set("contract_start")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Contract end</label>
              <input type="date" value={form.contract_end} onChange={set("contract_end")} className={inputClass} />
            </div>
          </div>
          <div>
            <label className={labelClass}>Status</label>
            <select value={form.status} onChange={set("status")} className={inputClass}>
              <option value="active">active</option>
              <option value="inactive">inactive</option>
            </select>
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

