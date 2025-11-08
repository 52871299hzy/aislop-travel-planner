import Link from "next/link";
import { notFound } from "next/navigation";

import { createSupabaseRscClient } from "@/lib/supabase/rsc-client";
import type { ItineraryResponse, PlannerLanguage } from "@/lib/types/itinerary";
import { TripItineraryViewer } from "./trip-map-section";
import { TripBudgetPanel } from "./trip-budget-panel";
import { TripAssistantPanel } from "./trip-assistant-panel";

export const dynamic = "force-dynamic";

const FALLBACK_BUDGET_AMOUNT = 8000;
const FALLBACK_BUDGET_CURRENCY = "CNY";

const LANGUAGE_DISPLAY: Record<PlannerLanguage, string> = {
  zh: "中文",
  en: "英文",
};

const SOURCE_LABEL_DISPLAY: Record<string, string> = {
  prompt: "手动输入",
  voice: "语音创建",
  upload: "文件导入",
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

type TripBudgetRow = {
  id: string;
  category: string;
  planned_amount: number | null;
  currency: string | null;
};

type TripExpenseRow = {
  id: string;
  amount: number;
  currency: string | null;
  category: string | null;
  description: string | null;
  source: string | null;
  incurred_at: string | null;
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
  const summary = itinerary?.travelerSummary ?? "该行程暂无概览摘要。";
  const provider = trip.provider ?? itinerary?.provider ?? "未知提供方";
  const itineraryForViewer = itinerary ? { ...itinerary, provider } : null;
  const budget = itinerary?.budget ?? trip.budget ?? null;
  const budgetEstimate = budget?.totalEstimate ?? FALLBACK_BUDGET_AMOUNT;
  const budgetCurrency = (budget?.currency ?? FALLBACK_BUDGET_CURRENCY).toUpperCase();
  const createdAt = formatDateTime(trip.created_at);
  const languageLabel = trip.language
    ? LANGUAGE_DISPLAY[trip.language as PlannerLanguage] ?? trip.language
    : "未知";
  const rawJson = trip.raw_payload != null ? JSON.stringify(trip.raw_payload, null, 2) : null;
  const prompt = trip.prompt?.trim();
  const itineraryTitle = itinerary?.title ?? trip.title;
  const sourceKey = trip.source ?? "prompt";
  const sourceLabel = SOURCE_LABEL_DISPLAY[sourceKey] ?? sourceKey.replace(/_/g, " ");
  const plannerLanguage: PlannerLanguage = trip.language === "en" ? "en" : "zh";

  const { data: budgetRows, error: budgetError } = await supabase
    .from("trip_budgets")
    .select("id, category, planned_amount, currency")
    .eq("trip_id", id)
    .order("category", { ascending: true });

  if (budgetError) {
    console.error("Failed to load planned budgets", budgetError);
  }

  const { data: expenseRows, error: expensesError } = await supabase
    .from("trip_expenses")
    .select("id, amount, currency, category, description, source, incurred_at, created_at")
    .eq("trip_id", id)
    .order("incurred_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (expensesError) {
    console.error("Failed to load trip expenses", expensesError);
  }

  const plannedBudgets = (budgetRows ?? []) as TripBudgetRow[];
  const expenses = (expenseRows ?? []) as TripExpenseRow[];

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <Link
          href="/app"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300 transition hover:text-indigo-200"
        >
          &larr; 返回行程列表
        </Link>
        <span className="text-[11px] font-semibold uppercase tracking-[0.3em] text-indigo-400">
          行程详情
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
                创建时间
              </dt>
              <dd>{createdAt}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.35em] text-indigo-400">
                语种
              </dt>
              <dd>{languageLabel}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.35em] text-indigo-400">
                预算估算
              </dt>
              <dd>
                {budgetEstimate} {budgetCurrency}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-[0.35em] text-indigo-400">
                来源
              </dt>
              <dd>{sourceLabel}</dd>
            </div>
          </dl>
        </header>

        {prompt ? (
          <div className="mt-6 space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-400">
              原始需求
            </h2>
            <p className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 text-sm text-slate-700">
              {prompt}
            </p>
          </div>
        ) : null}
      </section>

      {itineraryForViewer ? (
        <TripItineraryViewer itinerary={itineraryForViewer} />
      ) : (
        <section className="rounded-3xl border border-dashed border-indigo-200 bg-white/60 p-6 text-sm text-indigo-300">
          该行程暂无地图详情。
        </section>
      )}

      <TripBudgetPanel
        tripId={trip.id}
        budgets={plannedBudgets}
        expenses={expenses}
        defaultCurrency={budgetCurrency}
        language={plannerLanguage}
      />

      <TripAssistantPanel
        tripId={trip.id}
        language={plannerLanguage}
        itineraryTitle={itineraryTitle}
      />

      {rawJson ? (
        <section className="space-y-2">
          <details className="rounded-3xl border border-indigo-200 bg-slate-950/60 p-4 text-slate-200">
            <summary className="cursor-pointer text-xs font-semibold uppercase tracking-[0.3em] text-indigo-200">
              原始数据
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
