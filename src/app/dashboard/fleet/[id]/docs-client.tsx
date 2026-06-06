"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { inputClass, labelClass, btnPrimary, btnGhost, cellHead, cell } from "@/lib/ui";
import type { VehicleDocument } from "@/lib/types";
import { addDocument, deleteDocument, type DocInput } from "./doc-actions";

const EMPTY: DocInput = { doc_type: "insurance", doc_number: "", issued_on: "", expires_on: "", file_url: "" };

function expiryTone(expires: string | null): string {
  if (!expires) return "text-muted";
  const days = (new Date(expires).getTime() - Date.now()) / 86400000;
  if (days < 0) return "text-danger font-medium";
  if (days < 15) return "text-warning font-medium";
  return "text-foreground";
}

export function DocsClient({
  vehicleId,
  orgId,
  docs,
  signedUrls,
}: {
  vehicleId: string;
  orgId: string;
  docs: VehicleDocument[];
  signedUrls: Record<string, string>;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<DocInput>(EMPTY);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);

  const fileHref = (d: VehicleDocument) =>
    signedUrls[d.id] ?? (d.file_url && d.file_url.startsWith("http") ? d.file_url : null);

  async function uploadFile(file: File) {
    setUploading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${orgId}/${vehicleId}/${Date.now()}-${safe}`;
      const { error } = await supabase.storage.from("vehicle-docs").upload(path, file, { upsert: false });
      if (error) { toast.error(error.message); return; }
      setForm((f) => ({ ...f, file_url: path }));
      toast.success("File uploaded");
    } finally {
      setUploading(false);
    }
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = await addDocument(vehicleId, form);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Document added");
      setForm(EMPTY);
      setOpen(false);
      router.refresh();
    });
  }

  function remove(d: VehicleDocument) {
    if (!confirm(`Delete this ${d.doc_type} document?`)) return;
    start(async () => {
      const res = await deleteDocument(d.id, vehicleId);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Document deleted");
      router.refresh();
    });
  }

  const set = (k: keyof DocInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <div className="p-8">
      <div className="mb-4 flex justify-end">
        <button onClick={() => setOpen(true)} className={btnPrimary}>
          <Plus className="size-4" /> Add document
        </button>
      </div>

      {docs.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-card p-12 text-center text-sm text-muted">
          No documents on file. Add insurance, PUC, registration, fitness or permit to enable expiry reminders.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <table className="w-full text-sm">
            <thead className="border-b bg-background">
              <tr>
                <th className={cellHead}>Type</th>
                <th className={cellHead}>Number</th>
                <th className={cellHead}>Issued</th>
                <th className={cellHead}>Expires</th>
                <th className={cellHead}></th>
              </tr>
            </thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id} className="border-b last:border-0">
                  <td className={`${cell} font-medium capitalize`}>{d.doc_type}</td>
                  <td className={`${cell} text-muted`}>{d.doc_number || "—"}</td>
                  <td className={`${cell} text-muted`}>{d.issued_on || "—"}</td>
                  <td className={`${cell} ${expiryTone(d.expires_on)}`}>{d.expires_on || "—"}</td>
                  <td className={`${cell} text-right`}>
                    <div className="flex justify-end gap-1">
                      {fileHref(d) && (
                        <a href={fileHref(d)!} target="_blank" rel="noreferrer" className="rounded-md p-2 text-muted hover:bg-background" title="Open file">
                          <ExternalLink className="size-4" />
                        </a>
                      )}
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

      <Modal open={open} onClose={() => setOpen(false)} title="Add document">
        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Type</label>
              <select value={form.doc_type} onChange={set("doc_type")} className={inputClass}>
                {["insurance", "puc", "registration", "fitness", "permit", "other"].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Document number</label>
              <input value={form.doc_number} onChange={set("doc_number")} className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Issued on</label>
              <input type="date" value={form.issued_on} onChange={set("issued_on")} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Expires on</label>
              <input type="date" value={form.expires_on} onChange={set("expires_on")} className={inputClass} />
            </div>
          </div>
          <div>
            <label className={labelClass}>Upload file (optional)</label>
            <input
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadFile(f);
              }}
              className={inputClass}
            />
            {uploading && <p className="mt-1 text-xs text-muted">Uploading…</p>}
            {form.file_url && (
              <p className="mt-1 truncate text-xs text-success">Attached: {form.file_url.split("/").pop()}</p>
            )}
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

