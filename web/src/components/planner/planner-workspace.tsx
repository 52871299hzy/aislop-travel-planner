"use client";

import { useMemo, useState, useTransition } from "react";
import type { Dispatch, FormEvent, SetStateAction } from "react";

import {
  DEFAULT_PLANNER_STATE,
  PLANNER_SAMPLE_PROMPTS,
} from "@/lib/planner/sample-prompts";
import type {
  ItineraryResponse,
  PlannerFormState,
  PlannerLanguage,
} from "@/lib/types/itinerary";

const FALLBACK_BUDGET_AMOUNT = 8000;
const FALLBACK_BUDGET_CURRENCY = "CNY";

export function PlannerWorkspace() {
  const [form, setForm] = useState<PlannerFormState>(DEFAULT_PLANNER_STATE);
  const [isPending, startTransition] = useTransition();
  const [itinerary, setItinerary] = useState<ItineraryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showRaw, setShowRaw] = useState(false);

  const canSubmit = form.prompt.trim().length >= 10 && !isPending;

  const handleUpdate = <Key extends keyof PlannerFormState>(
    key: Key,
    value: PlannerFormState[Key]
  ) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const handleSampleClick = (sample: (typeof PLANNER_SAMPLE_PROMPTS)[number]) => {
    setForm({ prompt: sample.value, language: sample.language });
    setError(null);
    setShowRaw(false);
    setItinerary(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    startTransition(async () => {
      setError(null);
      setShowRaw(false);
      setItinerary(null);

      try {
        const response = await fetch("/api/itinerary", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: form.prompt.trim(),
            language: form.language,
          }),
        });

        const payload = await response.json();
        const itineraryPayload =
          (payload && typeof payload === "object" && "itinerary" in payload
            ? (payload as { itinerary: ItineraryResponse }).itinerary
            : (payload as ItineraryResponse)) ?? null;

        if (!response.ok || !itineraryPayload) {
          throw new Error(
            (payload as { error?: string; message?: string })?.error ||
              (payload as { error?: string; message?: string })?.message ||
              "Failed to generate itinerary"
          );
        }

        setItinerary(itineraryPayload);
      } catch (exception) {
        const message =
          exception instanceof Error ? exception.message : "Unexpected itinerary error";
        setError(message);
      }
    });
  };

  const handleReset = () => {
    setForm(DEFAULT_PLANNER_STATE);
    setError(null);
    setShowRaw(false);
    setItinerary(null);
  };

  const days = useMemo(() => itinerary?.days ?? [], [itinerary]);
  const promptLength = form.prompt.trim().length;
  const budgetEstimate = itinerary?.budget?.totalEstimate ?? FALLBACK_BUDGET_AMOUNT;
  const budgetCurrency = itinerary?.budget?.currency ?? FALLBACK_BUDGET_CURRENCY;
  const isMockProvider = itinerary?.provider === "mock";
  const formattedRaw = useMemo(() => {
    if (!showRaw || !itinerary?.raw) return null;
    return JSON.stringify(itinerary.raw, null, 2);
  }, [showRaw, itinerary]);

  return (
    <div className="relative overflow-hidden rounded-[40px] border border-indigo-100 bg-white/80 shadow-2xl shadow-indigo-100/50 backdrop-blur">
      <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-r from-indigo-100 via-white to-indigo-100 opacity-70" aria-hidden />
      <div className="relative z-10 grid gap-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-14">
        <PlannerComposer
          canSubmit={canSubmit}
          error={error}
          form={form}
          handleReset={handleReset}
          handleSampleClick={handleSampleClick}
          handleSubmit={handleSubmit}
          handleUpdate={handleUpdate}
          isPending={isPending}
          promptLength={promptLength}
        />
        <PlannerResults
          budgetCurrency={budgetCurrency}
          budgetEstimate={budgetEstimate}
          days={days}
          formattedRaw={formattedRaw}
          isMockProvider={isMockProvider}
          isPending={isPending}
          itinerary={itinerary}
          setShowRaw={setShowRaw}
          showRaw={showRaw}
        />
      </div>
      <PlannerHistoryPlaceholder />
    </div>
  );
}

type ComposerProps = {
  canSubmit: boolean;
  error: string | null;
  form: PlannerFormState;
  handleReset: () => void;
  handleSampleClick: (sample: (typeof PLANNER_SAMPLE_PROMPTS)[number]) => void;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
  handleUpdate: <Key extends keyof PlannerFormState>(
    key: Key,
    value: PlannerFormState[Key]
  ) => void;
  isPending: boolean;
  promptLength: number;
};

function PlannerComposer({
  canSubmit,
  error,
  form,
  handleReset,
  handleSampleClick,
  handleSubmit,
  handleUpdate,
  isPending,
  promptLength,
}: ComposerProps) {
  return (
    <aside className="rounded-3xl border border-indigo-200/60 bg-white/80 p-6 shadow-lg shadow-indigo-100/50">
      <header className="flex flex-col gap-1 border-b border-indigo-100/60 pb-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-indigo-400">
          Planner composer
        </p>
        <h1 className="text-2xl font-semibold text-slate-900">Craft your perfect getaway</h1>
        <p className="text-sm text-slate-500">
          Describe the trip in natural language or begin with a template. We’ll infer missing details
          and ask the itinerary engine for a structured plan.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-5">
        <label className="grid gap-2 text-left text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500">
          Prompt
          <textarea
            value={form.prompt}
            onChange={(event) => handleUpdate("prompt", event.target.value)}
            maxLength={700}
            rows={8}
            className="rounded-2xl border border-indigo-100 px-4 py-3 text-sm text-slate-900 focus:border-indigo-300 focus:outline-none"
            placeholder="示例：帮我规划一个为期5天、预算一万元的亲子旅行，想体验当地文化和美食。"
          />
          <div className="flex flex-wrap items-center justify-between text-[11px] font-semibold uppercase tracking-[0.25em] text-indigo-300">
            <span>{promptLength} / 700</span>
            <span>{form.language === "zh" ? "中文" : "English"} output</span>
          </div>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          {PLANNER_SAMPLE_PROMPTS.map((sample) => {
            const isActive = form.prompt === sample.value && form.language === sample.language;
            return (
              <button
                key={sample.label}
                type="button"
                onClick={() => handleSampleClick(sample)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] transition ${
                  isActive
                    ? "border-indigo-500 bg-indigo-500 text-white shadow-sm"
                    : "border-indigo-200/70 bg-white/60 text-indigo-500 hover:border-indigo-300 hover:bg-white"
                }`}
                aria-pressed={isActive}
              >
                {sample.label}
              </button>
            );
          })}
        </div>

        <div className="grid gap-3 rounded-2xl border border-dashed border-indigo-200/80 bg-indigo-50/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.35em] text-indigo-400">
              Quick tools
            </span>
            <span className="rounded-full bg-indigo-200/50 px-2 py-0.5 text-[10px] font-medium text-indigo-600">
              Coming soon
            </span>
          </div>
          <div className="grid gap-2 text-xs text-slate-500">
            <button
              type="button"
              className="flex items-center justify-between rounded-xl border border-indigo-200/60 bg-white px-3 py-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50/80"
              title="Voice capture will let travelers speak requests on the go"
              disabled
            >
              <span className="font-semibold text-indigo-600">🎙️ Voice capture</span>
              <span className="text-[10px] uppercase tracking-[0.3em] text-indigo-300">Soon</span>
            </button>
            <button
              type="button"
              className="flex items-center justify-between rounded-xl border border-indigo-200/60 bg-white px-3 py-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50/80"
              title="Structured fields will unlock budget sliders, date pickers, and traveler personas"
              disabled
            >
              <span className="font-semibold text-indigo-600">🧭 Structured fields</span>
              <span className="text-[10px] uppercase tracking-[0.3em] text-indigo-300">Soon</span>
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-white px-4 py-3 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">
            Language
            <select
              value={form.language}
              onChange={(event) => handleUpdate("language", event.target.value as PlannerLanguage)}
              className="rounded-xl border border-indigo-100 px-3 py-1 text-[11px] font-semibold text-slate-700 focus:border-indigo-300 focus:outline-none"
            >
              <option value="zh">中文</option>
              <option value="en">English</option>
            </select>
          </label>
          <button
            type="button"
            onClick={handleReset}
            className="rounded-2xl border border-indigo-100 px-4 py-3 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500 transition hover:border-indigo-300 hover:bg-white"
          >
            Reset sample
          </button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center justify-center rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-400/30 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Generating itinerary..." : "Generate itinerary"}
          </button>
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-indigo-300">
            Average turnaround ≈ 6s
          </p>
        </div>
        {error ? <span className="text-xs text-rose-500">{error}</span> : null}
      </form>
    </aside>
  );
}

type ResultsProps = {
  budgetCurrency: string;
  budgetEstimate: number;
  days: ItineraryResponse["days"];
  formattedRaw: string | null;
  isMockProvider: boolean;
  isPending: boolean;
  itinerary: ItineraryResponse | null;
  setShowRaw: Dispatch<SetStateAction<boolean>>;
  showRaw: boolean;
};

function PlannerResults({
  budgetCurrency,
  budgetEstimate,
  days,
  formattedRaw,
  isMockProvider,
  isPending,
  itinerary,
  setShowRaw,
  showRaw,
}: ResultsProps) {
  return (
    <section className="flex flex-col gap-6">
      <header className="rounded-3xl border border-indigo-100 bg-indigo-50/50 p-6 shadow-inner shadow-indigo-100">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-indigo-400">
              AI itinerary canvas
            </p>
            <h2 className="text-3xl font-semibold text-indigo-900">
              {itinerary ? itinerary.title : "Preview itinerary"}
            </h2>
            <p className="mt-2 text-sm text-indigo-700">
              {itinerary
                ? itinerary.travelerSummary
                : "Generate a plan to see the summary, day-by-day agenda, and budget insights."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-indigo-200/60 px-3 py-1 font-medium text-indigo-700">
              {isPending
                ? "Generating..."
                : itinerary
                ? `Provider: ${itinerary.provider}`
                : "Waiting for request"}
            </span>
            {isMockProvider ? (
              <span className="rounded-full bg-amber-200/70 px-3 py-1 font-semibold text-amber-700">
                Template preview
              </span>
            ) : null}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-indigo-600">
          <span>
            Budget ≈ {budgetEstimate} {budgetCurrency}
          </span>
          <span className="rounded-full bg-white/70 px-3 py-1 font-medium text-indigo-500">
            Turnaround target &lt; 10s
          </span>
        </div>
      </header>

      <div className="space-y-4">
        {isPending ? (
          <LoadingSkeleton />
        ) : itinerary ? (
          days.map((day) => (
            <article key={day.day} className="rounded-3xl border border-indigo-100 bg-white/90 p-5 shadow">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">
                  Day {day.day} · {day.theme}
                </p>
              </div>
              <p className="mt-2 text-sm text-slate-700">{day.summary}</p>
              {day.items && day.items.length > 0 ? (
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
          ))
        ) : (
          <div className="rounded-3xl border border-dashed border-indigo-200 bg-white/70 p-8 text-sm text-indigo-300">
            Submit a detailed prompt to generate the multi-day itinerary timeline. Days will appear here
            with time-boxed activities and locations.
          </div>
        )}
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setShowRaw((previous) => !previous)}
          disabled={!itinerary?.raw}
          className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500 transition hover:border-indigo-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {showRaw ? "Hide raw JSON" : "Show raw JSON"}
        </button>
        {formattedRaw ? (
          <pre className="max-h-80 overflow-auto rounded-3xl border border-indigo-100 bg-slate-950/90 p-4 text-[11px] leading-relaxed text-indigo-50">
            {formattedRaw}
          </pre>
        ) : null}
      </div>
    </section>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-3xl border border-indigo-100 bg-white/60 p-6 shadow-inner shadow-indigo-50"
        >
          <div className="h-4 w-32 rounded-full bg-indigo-100" />
          <div className="mt-4 h-3 w-3/4 rounded-full bg-indigo-50" />
          <div className="mt-2 h-3 w-2/3 rounded-full bg-indigo-50" />
          <div className="mt-4 grid gap-3">
            <div className="h-20 rounded-2xl bg-indigo-50" />
            <div className="h-20 rounded-2xl bg-indigo-50" />
          </div>
        </div>
      ))}
    </div>
  );
}

function PlannerHistoryPlaceholder() {
  return (
    <div className="border-t border-indigo-100/70 bg-gradient-to-r from-white via-indigo-50/30 to-white p-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-indigo-400">
            Travel co-pilot roadmap
          </p>
          <h3 className="text-xl font-semibold text-slate-900">
            Save itineraries and revisit them anytime
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Soon you’ll be able to bookmark drafts, compare versions, and share plans with your travel
            partners—all synced via Supabase.
          </p>
        </div>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-2xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:bg-indigo-500"
          >
            Join beta waitlist
          </button>
          <p className="text-[11px] text-indigo-300">
            Already mapping out features like collaborative notes, budget tracking, and Gaode map embeds.
          </p>
        </div>
      </div>
    </div>
  );
}
