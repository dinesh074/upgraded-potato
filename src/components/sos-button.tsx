"use client";

import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import { toast } from "sonner";

/** One-tap SOS: grabs GPS, raises the event, then opens WhatsApp alerts. */
export function SosButton({ tripId }: { tripId?: string }) {
  const [busy, setBusy] = useState(false);

  function getPosition(): Promise<GeolocationPosition | null> {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(pos),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });
  }

  async function raise() {
    setBusy(true);
    try {
      const pos = await getPosition();
      const res = await fetch("/api/sos", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          trip_id: tripId,
          lat: pos?.coords.latitude,
          lng: pos?.coords.longitude,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        alerts?: { name: string; wa_url: string | null }[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        toast.error(json.error ?? "Could not raise SOS");
        return;
      }
      toast.success("SOS raised. Alerting security…");
      const first = json.alerts?.find((a) => a.wa_url)?.wa_url;
      if (first) window.open(first, "_blank");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={raise}
      disabled={busy}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-danger py-4 text-lg font-semibold text-white shadow-lg active:scale-[0.99] disabled:opacity-60"
    >
      <ShieldAlert className="size-6" />
      {busy ? "Sending…" : "SOS — Emergency"}
    </button>
  );
}

