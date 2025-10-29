import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { clientEnv, serverEnv } from "@/lib/env";

let serviceClient: SupabaseClient | null = null;
let hasWarnedForMissingConfig = false;

export function getServiceSupabaseClient() {
  if (!clientEnv.NEXT_PUBLIC_SUPABASE_URL || !serverEnv.SUPABASE_SERVICE_ROLE_KEY) {
    if (!hasWarnedForMissingConfig) {
      if (!clientEnv.NEXT_PUBLIC_SUPABASE_URL) {
        console.warn("[supabase] NEXT_PUBLIC_SUPABASE_URL missing. Service client disabled.");
      }
      if (!serverEnv.SUPABASE_SERVICE_ROLE_KEY) {
        console.warn("[supabase] SUPABASE_SERVICE_ROLE_KEY missing. Service client disabled.");
      }
      hasWarnedForMissingConfig = true;
    }
    return null;
  }

  if (!serviceClient) {
    serviceClient = createClient(
      clientEnv.NEXT_PUBLIC_SUPABASE_URL,
      serverEnv.SUPABASE_SERVICE_ROLE_KEY,
      {
        auth: {
          persistSession: false,
        },
        global: {
          headers: {
            "X-Client-Info": "atlas-travel-ai-web",
          },
        },
      }
    );
  }

  return serviceClient;
}
