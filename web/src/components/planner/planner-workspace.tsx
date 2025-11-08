"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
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
import { MapCanvas } from "@/components/map/map-canvas";
import { useItineraryMarkers } from "@/hooks/use-itinerary-markers";

const FALLBACK_BUDGET_AMOUNT = 8000;
const FALLBACK_BUDGET_CURRENCY = "CNY";
const HISTORY_PAGE_SIZE = 6;
const SAVE_STATUS_RESET_DELAY = 4000;

type SaveStatus = "idle" | "saving" | "saved" | "error";
type HistoryFetchResult = "success" | "unauthorized" | "error";

export function PlannerWorkspace() {
  const [form, setForm] = useState<PlannerFormState>(DEFAULT_PLANNER_STATE);
  const [isPending, startTransition] = useTransition();
  const [itinerary, setItinerary] = useState<ItineraryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showRaw, setShowRaw] = useState(false);
  const [history, setHistory] = useState<PlannerHistoryEntry[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyPage, setHistoryPage] = useState(0);
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [historyLoadingMore, setHistoryLoadingMore] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [deletingId, setDeletingId] = useState<string | null>(null);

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

  const fetchHistory = useCallback(
    async ({
      page = 0,
      append = false,
    }: { page?: number; append?: boolean } = {}): Promise<HistoryFetchResult> => {
      if (append) {
        setHistoryLoadingMore(true);
      } else {
        setHistoryLoading(true);
      }

      try {
        setHistoryError(null);
        const params = new URLSearchParams({
          limit: HISTORY_PAGE_SIZE.toString(),
          offset: String(page * HISTORY_PAGE_SIZE),
        });
        const response = await fetch(`/api/trips?${params.toString()}`);

        if (response.status === 401) {
          setHistory([]);
          setHistoryHasMore(false);
          setHistoryPage(0);
          setIsAuthenticated(false);
          return "unauthorized";
        }

        if (!response.ok) {
          throw new Error("Failed to load history");
        }

        const payload = await response.json();
        const entries = Array.isArray(payload?.trips)
          ? (payload.trips as PlannerHistoryEntry[])
          : [];
        const pagination = payload?.pagination ?? {};
        const hasMore =
          typeof pagination?.hasMore === "boolean"
            ? Boolean(pagination.hasMore)
            : entries.length === HISTORY_PAGE_SIZE;

        if (append) {
          setHistory((previous) => [...previous, ...entries]);
        } else {
          setHistory(entries);
        }

        setHistoryHasMore(hasMore);
        setHistoryPage(page);
        setIsAuthenticated(true);
        return "success";
      } catch (exception) {
        const message =
          exception instanceof Error ? exception.message : "Failed to load history";
        setHistoryError(message);
        return "error";
      } finally {
        if (append) {
          setHistoryLoadingMore(false);
        } else {
          setHistoryLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    void fetchHistory({ page: 0 });
  }, [fetchHistory]);

  useEffect(() => {
    if (saveStatus === "idle" || saveStatus === "saving") return;
    const timeout = window.setTimeout(() => setSaveStatus("idle"), SAVE_STATUS_RESET_DELAY);
    return () => window.clearTimeout(timeout);
  }, [saveStatus]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    startTransition(async () => {
      setError(null);
      setShowRaw(false);
      setItinerary(null);
      setSaveStatus("saving");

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
        const result = await fetchHistory({ page: 0 });
        if (result === "success") {
          setSaveStatus("saved");
        } else {
          setSaveStatus("error");
        }
      } catch (exception) {
        const message =
          exception instanceof Error ? exception.message : "Unexpected itinerary error";
        setError(message);
        setSaveStatus("error");
      }
    });
  };

  const handleReset = () => {
    setForm(DEFAULT_PLANNER_STATE);
    setError(null);
    setShowRaw(false);
    setItinerary(null);
  };

  const handleLoadMore = useCallback(async () => {
    if (!historyHasMore || historyLoadingMore) return;
    const nextPage = historyPage + 1;
    await fetchHistory({ page: nextPage, append: true });
  }, [fetchHistory, historyHasMore, historyLoadingMore, historyPage]);

  const handleDeleteEntry = useCallback(
    async (entryId: string) => {
      setHistoryError(null);
      setDeletingId(entryId);
      try {
        const response = await fetch(`/api/trips/${entryId}`, { method: "DELETE" });

        if (response.status === 401) {
          setIsAuthenticated(false);
          throw new Error("Please sign in to manage saved itineraries");
        }

        if (!response.ok) {
          throw new Error("Failed to delete itinerary");
        }

        await fetchHistory({ page: 0 });
      } catch (exception) {
        const message =
          exception instanceof Error ? exception.message : "Failed to delete itinerary";
        setHistoryError(message);
      } finally {
        setDeletingId(null);
      }
    },
    [fetchHistory]
  );

  const handleRefresh = useCallback(async () => {
    await fetchHistory({ page: 0 });
  }, [fetchHistory]);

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
      <PlannerHistoryPanel
        entries={history}
        error={historyError}
        isLoading={historyLoading}
        isLoadingMore={historyLoadingMore}
        hasMore={historyHasMore}
        onRefresh={handleRefresh}
        onLoadMore={handleLoadMore}
        onDelete={handleDeleteEntry}
        deletingId={deletingId}
        saveStatus={saveStatus}
        isAuthenticated={isAuthenticated}
      />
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
  const {
    markers: mapMarkers,
    status: geocodeStatus,
    error: geocodeError,
  } = useItineraryMarkers(itinerary);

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

      {itinerary ? (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">
              Trip map overview
            </h3>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-indigo-200/40 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.3em] text-indigo-400">
                Gaode maps
              </span>
              {geocodeStatus === "loading" ? (
                <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-indigo-300">
                  定位中…
                </span>
              ) : null}
              {geocodeStatus === "error" && !geocodeError ? (
                <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-rose-400">
                  图钉不可用
                </span>
              ) : null}
            </div>
          </div>
          <MapCanvas className="h-72 w-full" markers={mapMarkers} />
          {geocodeError ? (
            <p className="text-xs text-rose-400">{geocodeError}</p>
          ) : mapMarkers.length === 0 ? (
            <p className="text-xs text-indigo-300">
              Pins will appear when itinerary items include precise, geocodable addresses.
            </p>
          ) : null}
        </section>
      ) : null}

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

type PlannerHistoryEntry = {
  id: string;
  title: string;
  created_at: string;
  provider?: string | null;
  itinerary?: Pick<ItineraryResponse, "days">;
};

type PlannerHistoryPanelProps = {
  entries: PlannerHistoryEntry[];
  error: string | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  onRefresh: () => Promise<void>;
  onLoadMore: () => Promise<void>;
  onDelete: (entryId: string) => Promise<void>;
  deletingId: string | null;
  saveStatus: SaveStatus;
  isAuthenticated: boolean | null;
};

function PlannerHistoryPanel({
  entries,
  error,
  isLoading,
  isLoadingMore,
  hasMore,
  onRefresh,
  onLoadMore,
  onDelete,
  deletingId,
  saveStatus,
  isAuthenticated,
}: PlannerHistoryPanelProps) {
  const hasTrips = entries.length > 0;
  const statusLabels: Record<SaveStatus, string> = {
    idle: "History up to date",
    saving: "Saving itinerary...",
    saved: "Itinerary saved",
    error: "Failed to save history",
  };
  const statusStyles: Record<SaveStatus, string> = {
    idle: "border-indigo-100 bg-white text-indigo-400",
    saving: "border-indigo-200 bg-indigo-500/10 text-indigo-600",
    saved: "border-emerald-200 bg-emerald-500/10 text-emerald-600",
    error: "border-rose-200 bg-rose-500/10 text-rose-600",
  };
  const showStatusChip = saveStatus !== "idle";

  return (
    <div className="border-t border-indigo-100/70 bg-gradient-to-r from-white via-indigo-50/30 to-white p-6">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-indigo-400">
              Recent itineraries
            </p>
            <h3 className="text-xl font-semibold text-slate-900">
              Auto-saved after every generation
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              We keep the latest drafts so you can revisit and refine them later.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {showStatusChip ? (
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.3em] ${statusStyles[saveStatus]}`}
              >
                {saveStatus === "saving" ? (
                  <span className="h-2 w-2 animate-pulse rounded-full bg-current" aria-hidden />
                ) : null}
                {statusLabels[saveStatus]}
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => {
                void onRefresh();
              }}
              className="inline-flex items-center justify-center rounded-full border border-indigo-200 px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500 transition hover:border-indigo-300 hover:bg-white"
            >
              Refresh
            </button>
          </div>
        </header>

        {isAuthenticated === false ? (
          <div className="rounded-3xl border border-indigo-100 bg-white/70 p-6 text-sm text-slate-600">
            You need to be signed in to view previously saved itineraries.
            <div className="mt-3">
              <Link
                href="/login?next=/app"
                className="inline-flex items-center rounded-full border border-indigo-200 px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500 transition hover:border-indigo-300 hover:bg-white"
              >
                Sign in
              </Link>
            </div>
          </div>
        ) : isLoading ? (
          <div className="flex items-center gap-3 rounded-3xl border border-dashed border-indigo-200 bg-white/60 p-6 text-sm text-indigo-400">
            <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-400" aria-hidden />
            Loading recent itineraries...
          </div>
        ) : error ? (
          <div className="rounded-3xl border border-rose-200 bg-rose-50/80 p-6 text-sm text-rose-600">
            {error}
          </div>
        ) : hasTrips ? (
          <div className="space-y-4">
            <ul className="grid gap-4 sm:grid-cols-2">
              {entries.map((trip) => {
                const isDeleting = deletingId === trip.id;
                return (
                  <HistoryTripCard
                    key={trip.id}
                    trip={trip}
                    isDeleting={isDeleting}
                    onDelete={onDelete}
                  />
                );
              })}
            </ul>
            {hasMore ? (
              <button
                type="button"
                onClick={() => {
                  void onLoadMore();
                }}
                disabled={isLoadingMore}
                className="w-full rounded-full border border-indigo-200 px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500 transition hover:border-indigo-300 hover:bg-white disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {isLoadingMore ? "Loading more..." : "Load more"}
              </button>
            ) : null}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-indigo-200 bg-white/60 p-6 text-sm text-indigo-400">
            Generate an itinerary to see it appear here.
          </div>
        )}
      </div>
    </div>
  );
}

type HistoryTripCardProps = {
  trip: PlannerHistoryEntry;
  isDeleting: boolean;
  onDelete: (entryId: string) => Promise<void>;
};

function HistoryTripCard({ trip, isDeleting, onDelete }: HistoryTripCardProps) {
  const createdAt = new Date(trip.created_at).toLocaleString();
  const dayCount = trip.itinerary?.days?.length ?? 0;
  const itinerarySource = useMemo(() => {
    if (!trip.itinerary) return null;
    return {
      ...trip.itinerary,
      provider: trip.provider ?? undefined,
    };
  }, [trip.itinerary, trip.provider]);

  const { markers, status, error } = useItineraryMarkers(itinerarySource, {
    geocode: Boolean(itinerarySource),
    maxNewGeocodes: 0,
  });

  const hasItinerary = dayCount > 0;

  return (
    <li className="rounded-3xl border border-indigo-100 bg-white/80 p-5 shadow-sm shadow-indigo-100/50">
      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300">
        {createdAt}
      </p>
      <h4 className="mt-2 text-base font-semibold text-slate-900">{trip.title}</h4>
      <p className="mt-1 text-sm text-slate-500">
        {dayCount} day{dayCount === 1 ? "" : "s"} • Provider: {trip.provider ?? "unknown"}
      </p>
      <p className="mt-2 text-xs text-slate-400">Saved automatically after drafting.</p>
      {hasItinerary ? (
        <div className="mt-4 space-y-2 rounded-2xl border border-indigo-100 bg-white/70 p-3">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.3em] text-indigo-400">
            <span>Map preview</span>
            {status === "loading" ? <span className="text-indigo-300">定位中…</span> : null}
            {status === "error" && !error ? <span className="text-rose-400">图钉不可用</span> : null}
          </div>
          <MapCanvas className="h-48 w-full" markers={markers} />
          {error ? (
            <p className="text-[11px] text-rose-400">{error}</p>
          ) : markers.length === 0 ? (
            <p className="text-[11px] text-indigo-300">No cached pins yet for this trip.</p>
          ) : null}
        </div>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/app/trips/${trip.id}`}
            className="inline-flex items-center rounded-full border border-indigo-200 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.3em] text-indigo-500 transition hover:border-indigo-300 hover:bg-white"
          >
            Open itinerary
          </Link>
          <a
            href={`/api/trips/${trip.id}`}
            className="inline-flex items-center rounded-full border border-indigo-200 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.3em] text-indigo-400 transition hover:border-indigo-300 hover:bg-white"
            target="_blank"
            rel="noreferrer"
          >
            View raw JSON
          </a>
        </div>
        <button
          type="button"
          onClick={() => {
            void onDelete(trip.id);
          }}
          disabled={isDeleting}
          className="inline-flex items-center rounded-full border border-rose-200 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.3em] text-rose-500 transition hover:border-rose-300 hover:bg-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isDeleting ? "Deleting..." : "Delete"}
        </button>
      </div>
    </li>
  );
}
