import Link from "next/link";
import { notFound } from "next/navigation";

import { createSupabaseRscClient } from "@/lib/supabase/rsc-client";
import type { ItineraryResponse, PlannerLanguage } from "@/lib/types/itinerary";
import { TripMapSection } from "./trip-map-section";

export const dynamic = "force-dynamic";

const FALLBACK_BUDGET_AMOUNT = 8000;
const FALLBACK_BUDGET_CURRENCY = "CNY";

const LANGUAGE_DISPLAY: Record<PlannerLanguage, string> = {
  zh: "中文",
  en: "English",
};

type TripRow = {
  id: string;
  title: string;
  prompt: string | null;
  language: PlannerLanguage | null;
  source: string | null;
  budget: ItineraryResponse["budget"] | null;
  itinerary: ItineraryResponse | null;
  provider: string | null;
  raw_payload: unknown;
  created_at: string;
};

function formatDateTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleString();
  } catch {
    return isoString;
  }
}

export default async function TripDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createSupabaseRscClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    notFound();
  }

  const { data, error } = await supabase
    .from("trips")
    .select(
      "id, title, prompt, language, source, budget, itinerary, provider, raw_payload, created_at"
    )
    .eq("id", id)
    .eq("user_id", session.user.id)
    .single();

  if (error || !data) {
    notFound();
  }

  const trip = data as TripRow;

  const itinerary = trip.itinerary;
  const days: ItineraryResponse["days"] = itinerary?.days ?? [];
  const summary = itinerary?.travelerSummary ?? "This itinerary does not include a summary.";
  const provider = trip.provider ?? itinerary?.provider ?? "Unknown provider";
  const itineraryForMap = itinerary ? { ...itinerary, provider } : null;
  const budget = itinerary?.budget ?? trip.budget ?? null;
  const budgetEstimate = budget?.totalEstimate ?? FALLBACK_BUDGET_AMOUNT;
  const budgetCurrency = budget?.currency ?? FALLBACK_BUDGET_CURRENCY;
  const createdAt = formatDateTime(trip.created_at);
  const languageLabel = trip.language
    ? LANGUAGE_DISPLAY[trip.language as PlannerLanguage] ?? trip.language
    : "Unknown";
  const rawJson = trip.raw_payload != null ? JSON.stringify(trip.raw_payload, null, 2) : null;
  const prompt = trip.prompt?.trim();
  const itineraryTitle = itinerary?.title ?? trip.title;
  const sourceLabel = trip.source ? trip.source.replace(/_/g, " ") : "prompt";

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <Link
          href="/app"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300 transition hover:text-indigo-200"
        >
          &larr; Back to planner
        </Link>
        <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-indigo-400">
          Saved itinerary
        </span>
      </div>

      <section className="rounded-3xl border border-indigo-200/60 bg-white/90 p-8 shadow-xl shadow-indigo-100/50">
        <header className="flex flex-col gap-4 border-b border-indigo-100 pb-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h1 className="text-3xl font-semibold text-slate-900">{itineraryTitle}</h1>
            <span className="rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.3em] text-indigo-500">
              {provider}
            </span>
          </div>
          <p className="text-sm text-slate-600">{summary}</p>
          <dl className="grid gap-4 text-sm text-slate-600 sm:grid-cols-4">
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.35em] text-indigo-400">
                Created at
              </dt>
              <dd>{createdAt}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.35em] text-indigo-400">
                Language
              </dt>
              <dd>{languageLabel}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.35em] text-indigo-400">
                Estimated budget
              </dt>
              <dd>
                {budgetEstimate} {budgetCurrency}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.35em] text-indigo-400">
                Source
              </dt>
              <dd className="capitalize">{sourceLabel}</dd>
            </div>
          </dl>
        </header>

        {prompt ? (
          <div className="mt-6 space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-400">
              Original prompt
            </h2>
            <p className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm text-slate-700">
              {prompt}
            </p>
          </div>
        ) : null}
      </section>

      {itineraryForMap ? <TripMapSection itinerary={itineraryForMap} /> : null}

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-white">Day-by-day itinerary</h2>
        {days.length > 0 ? (
          <div className="grid gap-4">
            {days.map((day) => (
              <article
                key={day.day}
                className="rounded-3xl border border-indigo-100 bg-white/90 p-6 shadow-lg shadow-indigo-100/50"
              >
                <header className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">
                    Day {day.day} · {day.theme}
                  </p>
                </header>
                <p className="mt-3 text-sm text-slate-600">{day.summary}</p>
                {day.items?.length ? (
                  <ul className="mt-4 space-y-3 text-sm text-slate-600">
                    {day.items.map((item, index) => (
                      <li
                        key={`${day.day}-${index}`}
                        className="rounded-2xl border border-indigo-100 bg-white/80 p-4 shadow-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.25em] text-indigo-300">
                          <span>{item.time ?? "Anytime"}</span>
                          {item.location ? <span>{item.location}</span> : null}
                        </div>
                        <p className="mt-2 text-sm font-semibold text-indigo-700">{item.title}</p>
                        {item.description ? (
                          <p className="mt-1 text-sm text-slate-600">{item.description}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-indigo-200 bg-white/60 p-6 text-sm text-indigo-300">
            This itinerary does not include day-level details yet.
          </div>
        )}
      </section>

      {rawJson ? (
        <section className="space-y-2">
          <details className="rounded-3xl border border-indigo-200 bg-slate-950/60 p-4 text-slate-200">
            <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.3em] text-indigo-200">
              Raw payload
            </summary>
            <pre className="mt-4 max-h-80 overflow-auto rounded-2xl bg-slate-950/80 p-4 text-[11px] leading-relaxed text-indigo-100">
              {rawJson}
            </pre>
          </details>
        </section>
      ) : null}
    </div>
  );
}
