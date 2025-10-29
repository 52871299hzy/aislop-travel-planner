import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import { AuthenticatedNavigation } from "@/components/navigation-authenticated";
import { createSupabaseRscClient } from "@/lib/supabase/rsc-client";

export default async function AuthenticatedLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createSupabaseRscClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    redirect("/login?next=/app");
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <AuthenticatedNavigation userEmail={session.user.email} />
      <main className="mx-auto w-full max-w-6xl px-4 pb-20 pt-12 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
