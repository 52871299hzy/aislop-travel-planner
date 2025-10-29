import { NextResponse } from "next/server";
import { ZodError, z } from "zod";

import { getServiceSupabaseClient } from "@/lib/supabase/server";

const waitlistSchema = z.object({
  email: z.string().email({ message: "Please provide a valid email" }),
  company: z.string().max(120).optional(),
  message: z.string().max(500).optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const payload = waitlistSchema.parse(raw);

    const supabase = getServiceSupabaseClient();

    if (!supabase) {
      return NextResponse.json(
        {
          status: "queued",
          message:
            "Supabase credentials are not configured. Record the lead manually in the interim.",
          lead: payload,
        },
        { status: 202 }
      );
    }

    const { error } = await supabase.from("waitlist_leads").insert({
      email: payload.email.toLowerCase(),
      company: payload.company,
      message: payload.message,
      source: "web",
      created_at: new Date().toISOString(),
    });

    if (error) {
      return NextResponse.json(
        {
          status: "error",
          message: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ status: "success" }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          status: "invalid",
          details: error.flatten(),
        },
        { status: 400 }
      );
    }

    const message =
      error instanceof Error ? error.message : "Unknown waitlist submission error";

    return NextResponse.json(
      {
        status: "error",
        message,
      },
      { status: 500 }
    );
  }
}
