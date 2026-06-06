import { createBrowserClient } from "@supabase/ssr";

/** Browser Supabase client — use in Client Components (auth, realtime, GPS uploads). */
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

