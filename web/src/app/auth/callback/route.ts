import { NextRequest, NextResponse } from "next/server";

import { createServerClient } from "@supabase/ssr";

import { clientEnv } from "@/lib/env";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/app";
  const redirectTo = new URL(next, origin);

  if (!code) {
    return NextResponse.redirect(redirectTo);
  }

  const url = clientEnv.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = clientEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    console.error("Supabase credentials are required to handle auth callback.");
    return NextResponse.redirect(redirectTo);
  }

  const response = NextResponse.redirect(redirectTo);

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      get(name) {
        return request.cookies.get(name)?.value;
      },
      set(name, value, options) {
        response.cookies.set({ name, value, ...options });
      },
      remove(name, options) {
        response.cookies.set({ name, value: "", ...options });
      },
    },
  });

  try {
    await supabase.auth.exchangeCodeForSession(code);
  } catch (error) {
    console.error("Supabase auth callback error", error);
  }

  return response;
}
