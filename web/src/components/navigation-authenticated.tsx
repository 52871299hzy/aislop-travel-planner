"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useSupabaseClient } from "@/components/providers/supabase-provider";

export function AuthenticatedNavigation({
  userEmail,
}: {
  userEmail?: string | null;
}) {
  const supabase = useSupabaseClient();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const initials = userEmail?.slice(0, 2).toUpperCase() ?? "AT";
  const emailLabel = userEmail ?? "Atlas member";

  const handleSignOut = async () => {
    try {
      setIsSigningOut(true);
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <header className="border-b border-indigo-500/20 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/app" className="inline-flex items-center gap-3 text-base font-semibold text-indigo-200">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-indigo-500/20 text-sm uppercase text-indigo-100">
            🧭
          </span>
          <span>Atlas Planner</span>
        </Link>
        <div className="flex items-center gap-4 text-sm text-indigo-100">
          <span className="hidden text-indigo-200 sm:inline-flex">{emailLabel}</span>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-500/30 text-xs font-semibold uppercase text-indigo-100">
            {initials}
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="rounded-full border border-indigo-400/60 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-200 transition hover:border-indigo-300 hover:bg-indigo-500/10 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSigningOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </div>
    </header>
  );
}
