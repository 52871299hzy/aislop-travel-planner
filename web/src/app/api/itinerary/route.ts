import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";

import { generateItinerary } from "@/lib/ai/bailian";
import { tripRequestSchema } from "@/lib/schemas/trip";
import { createSupabaseRouteClient } from "@/lib/supabase/route-client";
import type { ItineraryBudget } from "@/lib/types/itinerary";
function extractBudgetCategories(budget?: ItineraryBudget | null) {
  if (!budget) {
    return [] as Array<{ category: string; amount: number; currency: string }>;
  }

  const currency = budget.currency ?? "CNY";
  const categories: Array<{ key: keyof ItineraryBudget; category: string }> = [
    { key: "totalEstimate", category: "total" },
    { key: "lodging", category: "lodging" },
    { key: "dining", category: "dining" },
    { key: "transport", category: "transport" },
    { key: "activities", category: "activities" },
    { key: "miscellaneous", category: "miscellaneous" },
  ];

  return categories.reduce<Array<{ category: string; amount: number; currency: string }>>(
    (accumulator, entry) => {
      const value = budget[entry.key];
      if (typeof value === "number" && Number.isFinite(value)) {
        accumulator.push({
          category: entry.category,
          amount: value,
          currency,
        });
      }
      return accumulator;
    },
    []
  );
}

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

      const insertPayload = {
        user_id: session.user.id,
        title: itinerary.title,
        prompt,
        language: tripLanguage,
        source: typeof trip === "object" && "prompt" in trip ? "prompt" : "structured",
        budget: itinerary.budget ?? null,
        itinerary: itineraryForStorage,
        provider: itinerary.provider,
        raw_payload: rawPayload ?? null,
      };

      const { data: insertedTrip, error: insertError } = await supabase
        .from("trips")
        .insert(insertPayload)
        .select("id")
        .single();

      if (insertError) {
        console.error("Failed to persist itinerary", insertError);
      } else if (insertedTrip?.id) {
  const plannedBudgets = extractBudgetCategories(itinerary.budget);
        if (plannedBudgets.length > 0) {
          const { error: budgetError } = await supabase
            .from("trip_budgets")
            .upsert(
              plannedBudgets.map((entry) => ({
                trip_id: insertedTrip.id,
                category: entry.category,
                planned_amount: entry.amount,
                currency: entry.currency,
              }))
            );
          if (budgetError) {
            console.error("Failed to persist trip budgets", budgetError);
          }
        }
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
