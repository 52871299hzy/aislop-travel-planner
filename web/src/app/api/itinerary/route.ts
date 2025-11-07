import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";

import { generateItinerary } from "@/lib/ai/bailian";
import { tripRequestSchema } from "@/lib/schemas/trip";
import { createSupabaseRouteClient } from "@/lib/supabase/route-client";

export async function POST(request: NextRequest) {
  const { client: supabase, applyCookies } = createSupabaseRouteClient(request);

  try {
    const payload = await request.json();
    const trip = tripRequestSchema.parse(payload);
    const itinerary = await generateItinerary(trip);
    const { raw: rawPayload, ...itineraryForStorage } = itinerary;
    const tripLanguage = trip.language ?? "zh";

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session) {
      const prompt = typeof trip === "object" && "prompt" in trip ? trip.prompt : null;

      const { error: insertError } = await supabase.from("trips").insert({
        user_id: session.user.id,
        title: itinerary.title,
        prompt,
        language: tripLanguage,
        source: typeof trip === "object" && "prompt" in trip ? "prompt" : "structured",
        budget: itinerary.budget ?? null,
        itinerary: itineraryForStorage,
        provider: itinerary.provider,
        raw_payload: rawPayload ?? null,
      });

      if (insertError) {
        console.error("Failed to persist itinerary", insertError);
      }
    }

    return applyCookies(NextResponse.json({ itinerary }));
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Invalid trip payload",
          details: error.flatten(),
        },
        { status: 400 }
      );
    }

    const message =
      error instanceof Error ? error.message : "Unknown error generating itinerary";

    return NextResponse.json(
      {
        error: "Failed to generate itinerary",
        message,
      },
      { status: 500 }
    );
  }
}
