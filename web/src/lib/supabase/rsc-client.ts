import { cookies } from "next/headers";

import { clientEnv } from "@/lib/env";

import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

export async function createSupabaseRscClient(): Promise<SupabaseClient> {
  const cookieStore = await Promise.resolve(cookies());
  const url = clientEnv.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error("Supabase server client requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.");
  }

  return createServerClient(url, anonKey, {
    cookies: {
      get(name) {
        return cookieStore.get(name)?.value;
      },
      set() {
        // Server components cannot modify cookies; handled via route handlers.
      },
      remove() {
        // No-op in server components.
      },
    },
  });
}
