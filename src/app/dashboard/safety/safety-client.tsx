"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, Check, MapPin } from "lucide-react";
import { toast } from "sonner";
import { btnPrimary, btnGhost } from "@/lib/ui";
import { mapsUrl } from "@/lib/wa";
import type { SosEvent, SosStatus } from "@/lib/types";
import { acknowledgeSos, resolveSos } from "./actions";

const STATUS_TONE: Record<SosStatus, string> = {
  open: "bg-danger/10 text-danger",
  acknowledged: "bg-warning/10 text-warning",
  resolved: "bg-success/10 text-success",
};

export function SafetyClient({ events }: { events: SosEvent[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [resolving, setResolving] = useState<string | null>(null);
  const [notes, setNotes] = useState("");

  function ack(e: SosEvent) {
    start(async () => {
      const res = await acknowledgeSos(e.id);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Acknowledged");
      router.refresh();
    });
  }

  function resolve(id: string) {
    start(async () => {
      const res = await resolveSos(id, notes);
      if (res?.error) { toast.error(res.error); return; }
      toast.success("Resolved");
      setResolving(null);
      setNotes("");
      router.refresh();
    });
  }

  if (events.length === 0) {
    return (
      <div className="p-8">
        <div className="rounded-xl border border-dashed bg-card p-12 text-center text-sm text-muted">
          <ShieldAlert className="mx-auto size-6 text-success" />
          <p className="mt-2">No SOS events. All trips are running safely.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-8">
      {events.map((e) => {
        const loc = mapsUrl(e.lat, e.lng);
        return (
          <div key={e.id} className="rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between">
              <span className={`rounded-full px-2 py-1 text-xs font-medium capitalize ${STATUS_TONE[e.status]}`}>{e.status}</span>
              <span className="text-xs text-muted">{new Date(e.created_at).toLocaleString()}</span>
            </div>
            <p className="mt-2 text-sm">
              Raised by {e.raised_by_role ?? "rider"}
              {loc && (
                <>
                  {" · "}
                  <a href={loc} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                    <MapPin className="size-3.5" /> View location
                  </a>
                </>
              )}
            </p>
            {e.notes && <p className="mt-1 text-sm text-muted">{e.notes}</p>}

            {e.status !== "resolved" && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {e.status === "open" && (
                  <button onClick={() => ack(e)} disabled={pending} className={btnGhost}>
                    <Check className="size-4" /> Acknowledge
                  </button>
                )}
                {resolving === e.id ? (
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      value={notes}
                      onChange={(ev) => setNotes(ev.target.value)}
                      placeholder="Resolution notes…"
                      className="flex-1 rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                    />
                    <button onClick={() => resolve(e.id)} disabled={pending} className={btnPrimary}>Save</button>
                    <button onClick={() => setResolving(null)} className={btnGhost}>Cancel</button>
                  </div>
                ) : (
                  <button onClick={() => setResolving(e.id)} className={btnPrimary}>Resolve</button>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

