import type { NextRequest, NextResponse } from "next/server";

import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { clientEnv } from "@/lib/env";

type PendingCookie = {
  name: string;
  value: string;
  options?: Record<string, unknown>;
};

export function createSupabaseRouteClient(
  request: NextRequest
): { client: SupabaseClient; applyCookies: (response: NextResponse) => NextResponse } {
  const url = clientEnv.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Supabase route client requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }

  const pendingCookies: PendingCookie[] = [];

  const client = createServerClient(url, anonKey, {
    cookies: {
      get(name) {
        return request.cookies.get(name)?.value;
      },
      set(name, value, options) {
        pendingCookies.push({ name, value, options });
      },
      remove(name, options) {
        pendingCookies.push({ name, value: "", options });
      },
    },
  });

  const applyCookies = (response: NextResponse) => {
    for (const cookie of pendingCookies) {
      response.cookies.set({ name: cookie.name, value: cookie.value, ...(cookie.options ?? {}) });
    }
    return response;
  };

  return { client, applyCookies } as const;
}
