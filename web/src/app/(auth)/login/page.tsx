import { redirect } from "next/navigation";
import type { Metadata } from "next";

import { LoginForm } from "@/components/auth/login-form";
import { createSupabaseRscClient } from "@/lib/supabase/rsc-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Log in – Atlas Planner",
  description: "Access the Atlas AI travel planner with your account.",
};

export default async function LoginPage() {
  const supabase = await createSupabaseRscClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (session) {
    redirect("/app");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-slate-100 px-4 py-16">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 lg:flex-row lg:items-center">
        <div className="max-w-xl space-y-6">
          <span className="inline-flex items-center rounded-full bg-indigo-500/10 px-3 py-1 text-sm font-medium text-indigo-600">
            Atlas Planner
          </span>
          <h1 className="text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
            Sign in to unlock itinerary collaboration, budgets, and voice copilots.
          </h1>
          <p className="text-base text-slate-600 sm:text-lg">
            Manage your travelers, iterate on AI-generated agendas, and sync across devices. Accounts are currently invite-only during the private beta.
          </p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
