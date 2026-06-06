"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/**
 * Subscribes to new SOS events for the active org via Supabase Realtime and
 * surfaces a toast + refresh so admins/security see panic alerts instantly.
 * Requires `sos_events` to be in the `supabase_realtime` publication (schema.sql).
 */
export function SosRealtime({ orgId }: { orgId: string }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      .channel(`sos-${orgId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "sos_events", filter: `org_id=eq.${orgId}` },
        () => {
          toast.error("🚨 New SOS raised — open Safety to respond.", { duration: 10000 });
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orgId, router]);

  return null;
}

