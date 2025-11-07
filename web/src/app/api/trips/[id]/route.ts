import { type NextRequest, NextResponse } from "next/server";

import { createSupabaseRouteClient } from "@/lib/supabase/route-client";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const { client: supabase, applyCookies } = createSupabaseRouteClient(request);
  const { id: tripId } = await context.params;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("trips")
    .select(
      "id, title, prompt, language, source, budget, itinerary, provider, raw_payload, created_at"
    )
    .eq("id", tripId)
    .single();

  if (error) {
    console.error("Failed to load trip", error);
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  return applyCookies(NextResponse.json({ trip: data }));
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const { client: supabase, applyCookies } = createSupabaseRouteClient(request);
  const { id: tripId } = await context.params;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase.from("trips").delete().eq("id", tripId);

  if (error) {
    console.error("Failed to delete trip", error);
    return NextResponse.json({ error: "Failed to delete trip" }, { status: 500 });
  }

  return applyCookies(new NextResponse(null, { status: 204 }));
}
