import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { askTripAssistant } from "@/lib/ai/bailian";
import { createSupabaseRouteClient } from "@/lib/supabase/route-client";
import type { ItineraryResponse, PlannerLanguage } from "@/lib/types/itinerary";

const assistantSchema = z.object({
  question: z.string().min(2, "Question must contain at least 2 characters"),
  language: z.enum(["zh", "en"]).optional(),
});

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { client: supabase, applyCookies } = createSupabaseRouteClient(request);
  const { id: tripId } = await context.params;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parseResult = assistantSchema.safeParse(payload);
  if (!parseResult.success) {
    return NextResponse.json(
      {
        error: "Invalid assistant payload",
        details: parseResult.error.flatten(),
      },
      { status: 400 }
    );
  }

  const { question, language = "zh" } = parseResult.data;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: trip, error } = await supabase
    .from("trips")
    .select("itinerary, language")
    .eq("id", tripId)
    .eq("user_id", session.user.id)
    .single();

  if (error || !trip) {
    return NextResponse.json({ error: "Trip not found" }, { status: 404 });
  }

  const itinerary = trip.itinerary as ItineraryResponse | null;
  if (!itinerary) {
    return NextResponse.json(
      {
        error: "Itinerary is not available for this trip",
      },
      { status: 400 }
    );
  }

  try {
    const assistantLanguage = (trip.language as PlannerLanguage | null) ?? language;
    const result = await askTripAssistant(itinerary, question, assistantLanguage ?? "zh");
    return applyCookies(
      NextResponse.json({
        answer: result.answer,
        provider: result.provider,
      })
    );
  } catch (exception) {
    const message =
      exception instanceof Error ? exception.message : "Unexpected assistant error";
    return NextResponse.json(
      {
        error: message,
      },
      { status: 500 }
    );
  }
}
