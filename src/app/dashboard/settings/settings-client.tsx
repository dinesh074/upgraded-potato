"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, UserPlus, Copy } from "lucide-react";
import { toast } from "sonner";
import { inputClass, labelClass, btnPrimary, btnGhost } from "@/lib/ui";
import type { OrgSettings, Role } from "@/lib/types";
import { updateSettings, inviteMember, removeMember, type SettingsInput } from "./actions";

export interface MemberRow {
  id: string;
  role: Role;
  user_id: string;
  profiles: { name: string; phone: string | null } | null;
}

const INVITABLE: Role[] = ["admin", "coordinator", "driver", "employee", "security"];

export function SettingsClient({
  org,
  role,
  userId,
  settings,
  members,
}: {
  org: { name: string; slug: string };
  role: Role;
  userId: string;
  settings: OrgSettings | null;
  members: MemberRow[];
}) {
  const router = useRouter();
  const canManage = role === "owner" || role === "admin";
  const [pending, start] = useTransition();

  const [form, setForm] = useState<SettingsInput>({
    sos_contacts: settings?.sos_contacts?.length ? settings.sos_contacts : [{ name: "", phone: "" }],
    otp_length: settings?.otp_length ?? 4,
    otp_ttl_seconds: settings?.otp_ttl_seconds ?? 300,
    reminder_lead_days: settings?.reminder_lead_days ?? 15,
  });

  const [invite, setInvite] = useState<{ email: string; name: string; role: Role }>({ email: "", name: "", role: "coordinator" });
  const [tempPw, setTempPw] = useState<string | null>(null);

  function saveSettings() {
    start(async () => {
      const res = await updateSettings(form);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Settings saved");
      router.refresh();
    });
  }

  function sendInvite(e: React.FormEvent) {
    e.preventDefault();
    start(async () => {
      const res = await inviteMember(invite);
      if (res?.error) { toast.error(res.error); return; }
      setTempPw(res.tempPassword ?? null);
      toast.success(`Invited ${invite.email}`);
      setInvite({ email: "", name: "", role: "coordinator" });
      router.refresh();
    });
  }

  function kick(m: MemberRow) {
    if (!confirm(`Remove ${m.profiles?.name ?? "this member"}?`)) return;
    start(async () => {
      const res = await removeMember(m.id);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Member removed");
      router.refresh();
    });
  }

  function setContact(i: number, k: "name" | "phone", v: string) {
    setForm((f) => {
      const sos_contacts = [...f.sos_contacts];
      sos_contacts[i] = { ...sos_contacts[i], [k]: v };
      return { ...f, sos_contacts };
    });
  }

  return (
    <div className="space-y-4 p-8">
      {/* Workspace */}
      <section className="rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Workspace</h2>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
          <dt className="text-muted">Name</dt>
          <dd>{org.name}</dd>
          <dt className="text-muted">Slug</dt>
          <dd>{org.slug}</dd>
          <dt className="text-muted">Your role</dt>
          <dd className="capitalize">{role}</dd>
        </dl>
      </section>

      {/* Safety & OTP */}
      <section className="rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Safety & OTP</h2>
        <div className="mt-4 space-y-4">
          <div>
            <label className={labelClass}>SOS contacts (alerted over WhatsApp)</label>
            <div className="space-y-2">
              {form.sos_contacts.map((c, i) => (
                <div key={i} className="flex gap-2">
                  <input disabled={!canManage} value={c.name} onChange={(e) => setContact(i, "name", e.target.value)} className={inputClass} placeholder="Name" />
                  <input disabled={!canManage} value={c.phone} onChange={(e) => setContact(i, "phone", e.target.value)} className={inputClass} placeholder="Phone" />
                  {canManage && (
                    <button type="button" onClick={() => setForm((f) => ({ ...f, sos_contacts: f.sos_contacts.filter((_, j) => j !== i) }))} className="rounded-md p-2 text-danger hover:bg-danger/10">
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            {canManage && (
              <button type="button" onClick={() => setForm((f) => ({ ...f, sos_contacts: [...f.sos_contacts, { name: "", phone: "" }] }))} className="mt-2 inline-flex items-center gap-1 text-sm text-primary hover:underline">
                <Plus className="size-4" /> Add contact
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelClass}>OTP length</label>
              <input type="number" min={4} max={8} disabled={!canManage} value={form.otp_length} onChange={(e) => setForm((f) => ({ ...f, otp_length: Number(e.target.value) }))} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>OTP validity (sec)</label>
              <input type="number" min={60} disabled={!canManage} value={form.otp_ttl_seconds} onChange={(e) => setForm((f) => ({ ...f, otp_ttl_seconds: Number(e.target.value) }))} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Reminder lead (days)</label>
              <input type="number" min={1} disabled={!canManage} value={form.reminder_lead_days} onChange={(e) => setForm((f) => ({ ...f, reminder_lead_days: Number(e.target.value) }))} className={inputClass} />
            </div>
          </div>
          {canManage && (
            <div className="flex justify-end">
              <button onClick={saveSettings} disabled={pending} className={btnPrimary}>{pending ? "Saving…" : "Save settings"}</button>
            </div>
          )}
        </div>
      </section>

      {/* Team */}
      <section className="rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Team</h2>
        {tempPw && (
          <div className="mt-3 flex items-center justify-between rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm">
            <span>Temp password: <span className="font-mono">{tempPw}</span> — share it securely.</span>
            <button onClick={() => { navigator.clipboard.writeText(tempPw!); toast.success("Copied"); }} className="inline-flex items-center gap-1 text-primary hover:underline">
              <Copy className="size-4" /> Copy
            </button>
          </div>
        )}
        {canManage && (
          <form onSubmit={sendInvite} className="mt-4 flex flex-wrap items-end gap-2">
            <div className="flex-1">
              <label className={labelClass}>Email</label>
              <input type="email" required value={invite.email} onChange={(e) => setInvite((v) => ({ ...v, email: e.target.value }))} className={inputClass} />
            </div>
            <div className="flex-1">
              <label className={labelClass}>Name</label>
              <input value={invite.name} onChange={(e) => setInvite((v) => ({ ...v, name: e.target.value }))} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>Role</label>
              <select value={invite.role} onChange={(e) => setInvite((v) => ({ ...v, role: e.target.value as Role }))} className={inputClass}>
                {INVITABLE.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <button type="submit" disabled={pending} className={btnPrimary}>
              <UserPlus className="size-4" /> Invite
            </button>
          </form>
        )}

        <ul className="mt-4 divide-y">
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between py-2 text-sm">
              <div>
                <span className="font-medium">{m.profiles?.name ?? "—"}</span>
                <span className="ml-2 rounded-full bg-background px-2 py-0.5 text-xs capitalize text-muted">{m.role}</span>
                {m.user_id === userId && <span className="ml-2 text-xs text-muted">(you)</span>}
              </div>
              {canManage && m.user_id !== userId && m.role !== "owner" && (
                <button onClick={() => kick(m)} className="rounded-md p-2 text-danger hover:bg-danger/10" title="Remove">
                  <Trash2 className="size-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

