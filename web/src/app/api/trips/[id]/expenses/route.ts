import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { createSupabaseRouteClient } from "@/lib/supabase/route-client";

const expensePayloadSchema = z.object({
  amount: z.union([z.number(), z.string()]).transform((value, ctx) => {
    if (typeof value === "number") {
      return value;
    }
    const parsed = Number.parseFloat(value);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid amount" });
      return z.NEVER;
    }
    return parsed;
  }),
  currency: z
    .string()
    .min(1, "Currency is required")
    .max(8)
    .optional()
    .transform((value) => value?.toUpperCase()),
  category: z
    .string()
    .max(32)
    .optional()
    .transform((value) => value?.toLowerCase()),
  description: z.string().max(500).optional(),
  incurredAt: z.string().datetime().optional(),
  source: z.string().max(32).optional().default("manual"),
});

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
    .from("trip_expenses")
    .select("id, amount, currency, category, description, source, incurred_at, created_at")
    .eq("trip_id", tripId)
    .order("incurred_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to load trip expenses", error);
    return NextResponse.json({ error: "Failed to load expenses" }, { status: 500 });
  }

  return applyCookies(
    NextResponse.json({
      expenses: data ?? [],
    })
  );
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { client: supabase, applyCookies } = createSupabaseRouteClient(request);
  const { id: tripId } = await context.params;

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parseResult = expensePayloadSchema.safeParse(payload);
  if (!parseResult.success) {
    return NextResponse.json(
      {
        error: "Invalid expense payload",
        details: parseResult.error.flatten(),
      },
      { status: 400 }
    );
  }

  const expense = parseResult.data;
  const currency = (expense.currency ?? "CNY").toUpperCase();
  const insertedPayload = {
    trip_id: tripId,
    amount: expense.amount,
    currency,
    category: expense.category ?? null,
    description: expense.description ?? null,
    source: expense.source ?? "manual",
    incurred_at: expense.incurredAt ?? null,
  };

  const { data, error } = await supabase
    .from("trip_expenses")
    .insert(insertedPayload)
    .select("id, amount, currency, category, description, source, incurred_at, created_at")
    .single();

  if (error) {
    console.error("Failed to insert trip expense", error);
    return NextResponse.json({ error: "Failed to create expense" }, { status: 500 });
  }

  return applyCookies(
    NextResponse.json(
      {
        expense: data,
      },
      { status: 201 }
    )
  );
}
