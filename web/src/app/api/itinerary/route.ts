import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { generateItinerary } from "@/lib/ai/bailian";
import { tripRequestSchema } from "@/lib/schemas/trip";

export async function POST(request: Request) {
  try {
    const payload = await request.json();
    const trip = tripRequestSchema.parse(payload);
    const itinerary = await generateItinerary(trip);

    return NextResponse.json({ itinerary });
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
