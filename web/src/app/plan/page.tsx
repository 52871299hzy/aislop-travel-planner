import { redirect } from "next/navigation";

import { createSupabaseRscClient } from "@/lib/supabase/rsc-client";

export const dynamic = "force-dynamic";

export default async function PlannerEntryPoint() {
  const supabase = await createSupabaseRscClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (session) {
    redirect("/app");
  }

  redirect("/login?next=/app");
}
