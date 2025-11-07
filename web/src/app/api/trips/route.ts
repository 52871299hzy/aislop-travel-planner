import { type NextRequest, NextResponse } from "next/server";

import { createSupabaseRouteClient } from "@/lib/supabase/route-client";

const DEFAULT_LIMIT = 6;
const MAX_LIMIT = 50;

export async function GET(request: NextRequest) {
  const { client: supabase, applyCookies } = createSupabaseRouteClient(request);

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const searchParams = request.nextUrl.searchParams;
  const parsedLimit = Number.parseInt(searchParams.get("limit") ?? "", 10);
  const parsedOffset = Number.parseInt(searchParams.get("offset") ?? "", 10);

  const limit = Number.isFinite(parsedLimit)
    ? Math.min(Math.max(parsedLimit, 1), MAX_LIMIT)
    : DEFAULT_LIMIT;
  const offset = Number.isFinite(parsedOffset) && parsedOffset >= 0 ? parsedOffset : 0;

  const rangeStart = offset;
  const rangeEnd = offset + limit - 1;

  const { data, error, count } = await supabase
    .from("trips")
    .select("id, title, created_at, provider, itinerary", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(rangeStart, rangeEnd);

  if (error) {
    console.error("Failed to load trips", error);
    return NextResponse.json({ error: "Failed to load trips" }, { status: 500 });
  }

  const total = count ?? data?.length ?? 0;
  const hasMore = offset + limit < total;

  return applyCookies(
    NextResponse.json({
      trips: data ?? [],
      pagination: {
        limit,
        offset,
        total,
        hasMore,
      },
    })
  );
}
