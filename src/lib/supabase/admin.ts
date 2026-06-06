import { createClient as createSbClient } from "@supabase/supabase-js";

/**
 * Service-role client — bypasses RLS. ONLY use in trusted server routes
 * (cron jobs, OTP/SOS handlers, inviting members). Never import in client code.
 */
export function createAdminClient() {
  return createSbClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

