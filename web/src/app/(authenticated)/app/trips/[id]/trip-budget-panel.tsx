"use client";

import { useCallback, useMemo, useState } from "react";

import { VoiceCaptureControl } from "@/components/voice/voice-capture-control";
import type { PlannerLanguage } from "@/lib/types/itinerary";

type BudgetRow = {
  id: string;
  category: string;
  planned_amount: number | null;
  currency: string | null;
};

type ExpenseRow = {
  id: string;
  amount: number;
  currency: string | null;
  category: string | null;
  description: string | null;
  source: string | null;
  incurred_at: string | null;
  created_at: string;
};

type TripBudgetPanelProps = {
  tripId: string;
  budgets: BudgetRow[];
  expenses: ExpenseRow[];
  defaultCurrency: string;
  language: PlannerLanguage;
};

type ExpenseFormState = {
  amount: string;
  category: string;
  description: string;
  incurredAt: string;
  currency: string;
};

const CATEGORY_LABELS: Record<string, string> = {
  total: "Total",
  lodging: "Lodging",
  dining: "Dining",
  transport: "Transport",
  activities: "Activities",
  miscellaneous: "Miscellaneous",
};

const CATEGORY_HINTS: Array<{ keywords: RegExp; category: string }> = [
  { keywords: /hotel|住宿|民宿|房费|hotel/i, category: "lodging" },
  { keywords: /meal|dinner|lunch|breakfast|餐|吃|美食|饮食|餐厅|饭/i, category: "dining" },
  { keywords: /taxi|uber|地铁|交通|bus|ride|cab|车费/i, category: "transport" },
  { keywords: /ticket|museum|活动|tour|门票|体验|park|show/i, category: "activities" },
  { keywords: /gift|shopping|杂|misc|souvenir/i, category: "miscellaneous" },
];

const BADGE_STYLES: Record<"actual" | "under" | "over", string> = {
  actual: "bg-indigo-500/10 text-indigo-600",
  under: "bg-emerald-500/10 text-emerald-600",
  over: "bg-rose-500/10 text-rose-600",
};

export function TripBudgetPanel({
  tripId,
  budgets,
  expenses,
  defaultCurrency,
  language,
}: TripBudgetPanelProps) {
  const initialForm: ExpenseFormState = useMemo(() => {
    const now = new Date();
    const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    return {
      amount: "",
      category: "",
      description: "",
      incurredAt: localIso,
      currency: defaultCurrency,
    };
  }, [defaultCurrency]);

  const [form, setForm] = useState<ExpenseFormState>(initialForm);
  const [expensesState, setExpensesState] = useState<ExpenseRow[]>(expenses);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);

  const categoryTotals = useMemo(() => {
    return expensesState.reduce<Record<string, number>>((accumulator, expense) => {
      const key = normalizeCategory(expense.category);
      accumulator[key] = (accumulator[key] ?? 0) + Number(expense.amount ?? 0);
      return accumulator;
    }, {});
  }, [expensesState]);

  const plannedByCategory = useMemo(() => {
    return budgets.reduce<Record<string, { amount: number; currency: string | null }>>(
      (accumulator, entry) => {
        if (typeof entry.planned_amount === "number" && Number.isFinite(entry.planned_amount)) {
          accumulator[entry.category] = {
            amount: entry.planned_amount,
            currency: entry.currency,
          };
        }
        return accumulator;
      },
      {}
    );
  }, [budgets]);

  const currency = form.currency || defaultCurrency;
  const voiceLanguage = language;

  const combinedCategories = useMemo(() => {
    const keys = new Set<string>([...budgets.map((entry) => entry.category)]);
    expensesState.forEach((expense) => {
      keys.add(normalizeCategory(expense.category));
    });

    const ordered = Array.from(keys).filter((key) => key !== "total");

    const preferredOrder = ["lodging", "dining", "transport", "activities", "miscellaneous"];
    ordered.sort((a, b) => {
      const indexA = preferredOrder.indexOf(a);
      const indexB = preferredOrder.indexOf(b);
      if (indexA === -1 && indexB === -1) return a.localeCompare(b);
      if (indexA === -1) return 1;
      if (indexB === -1) return -1;
      return indexA - indexB;
    });

    return ordered;
  }, [budgets, expensesState]);

  const totalPlanned = plannedByCategory.total?.amount ?? null;
  const totalActual = useMemo(
    () => expensesState.reduce((accumulator, expense) => accumulator + Number(expense.amount ?? 0), 0),
    [expensesState]
  );

  const handleInputChange = useCallback(<Key extends keyof ExpenseFormState>(key: Key, value: ExpenseFormState[Key]) => {
    setForm((previous) => ({
      ...previous,
      [key]: value,
    }));
  }, []);

  const resetForm = useCallback(() => {
    setForm(initialForm);
  }, [initialForm]);

  const handleVoiceTranscript = useCallback(
    ({ transcript }: { transcript: string; confidence?: number }) => {
      if (!transcript) return;
      setVoiceMessage(null);
      setForm((previous) => {
        const next = { ...previous, description: transcript };
        if (!previous.amount) {
          const amountMatch = transcript.match(/(\d+(?:\.\d+)?)/);
          if (amountMatch) {
            next.amount = amountMatch[1];
          }
        }
        if (!previous.category) {
          const matchedCategory = CATEGORY_HINTS.find(({ keywords }) => keywords.test(transcript))?.category;
          if (matchedCategory) {
            next.category = matchedCategory;
            setVoiceMessage(`自动识别为 ${formatCategoryLabel(matchedCategory)} 类别`);
          }
        }
        return next;
      });
    },
    []
  );

  const handleSubmit = useCallback(async () => {
    if (!form.amount.trim()) {
      setSubmitError("请输入金额");
      return;
    }

    const payload = {
      amount: form.amount,
      currency: form.currency,
      category: form.category || undefined,
      description: form.description || undefined,
      incurredAt: form.incurredAt ? new Date(form.incurredAt).toISOString() : undefined,
    };

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch(`/api/trips/${tripId}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await response.json();

      if (!response.ok) {
        const message =
          (typeof json?.error === "string" && json.error) ||
          (typeof json?.message === "string" && json.message) ||
          "无法保存开销";
        throw new Error(message);
      }

      if (json?.expense) {
        setExpensesState((previous) => [json.expense as ExpenseRow, ...previous]);
        resetForm();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "无法保存开销";
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  }, [form, resetForm, tripId]);

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold text-white">Budget overview</h2>
        <p className="text-sm text-indigo-200">
          Compare planned allocations with actual spending, add expenses manually or capture them by voice.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <BudgetSummaryCard
          title="Planned budget"
          amount={typeof totalPlanned === "number" ? totalPlanned : null}
          currency={plannedByCategory.total?.currency ?? currency}
          badge="Plan"
        />
        <BudgetSummaryCard title="Actual spend" amount={totalActual} currency={currency} badge="Actual" tone="actual" />
        <BudgetSummaryCard
          title="Variance"
          amount={typeof totalPlanned === "number" ? totalPlanned - totalActual : null}
          currency={currency}
          badge="Remaining"
          tone={totalPlanned != null && totalActual > totalPlanned ? "over" : "under"}
        />
      </div>

      <div className="rounded-3xl border border-indigo-100/40 bg-white/90 p-6 shadow-sm shadow-indigo-100/40">
        <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-400">Category breakdown</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full divide-y divide-indigo-100 text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-[0.25em] text-indigo-300">
                <th className="py-2">Category</th>
                <th className="py-2">Planned</th>
                <th className="py-2">Actual</th>
                <th className="py-2">Variance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-indigo-50">
              {combinedCategories.length === 0 ? (
                <tr>
                  <td className="py-4 text-sm text-indigo-300" colSpan={4}>
                    No budget details yet. Generate an itinerary or add expenses to see insights.
                  </td>
                </tr>
              ) : (
                combinedCategories.map((category) => {
                  const planned = plannedByCategory[category]?.amount ?? null;
                  const actual = categoryTotals[category] ?? 0;
                  const variance = planned != null ? planned - actual : null;
                  const displayCurrency = plannedByCategory[category]?.currency ?? currency;
                  return (
                    <tr key={category}>
                      <td className="py-3 font-medium text-slate-700">{formatCategoryLabel(category)}</td>
                      <td className="py-3 text-slate-500">{formatCurrency(planned, displayCurrency)}</td>
                      <td className="py-3 text-slate-500">{formatCurrency(actual, currency)}</td>
                      <td
                        className={`py-3 font-semibold ${
                          variance != null && variance < 0 ? "text-rose-500" : "text-indigo-500"
                        }`}
                      >
                        {formatCurrency(variance, currency)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,340px)_1fr]">
        <div className="space-y-4 rounded-3xl border border-indigo-100/40 bg-white/90 p-6 shadow-sm shadow-indigo-100/40">
          <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-400">Log an expense</h3>
          <div className="grid gap-3 text-sm text-slate-700">
            <label className="grid gap-1">
              <span className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">Amount</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(event) => handleInputChange("amount", event.target.value)}
                className="rounded-2xl border border-indigo-100 px-4 py-2 focus:border-indigo-300 focus:outline-none"
                placeholder="例如 120"
              />
            </label>

            <label className="grid gap-1">
              <span className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">Category</span>
              <select
                value={form.category}
                onChange={(event) => handleInputChange("category", event.target.value)}
                className="rounded-2xl border border-indigo-100 px-4 py-2 focus:border-indigo-300 focus:outline-none"
              >
                <option value="">选择类别</option>
                <option value="lodging">Lodging</option>
                <option value="dining">Dining</option>
                <option value="transport">Transport</option>
                <option value="activities">Activities</option>
                <option value="miscellaneous">Miscellaneous</option>
              </select>
            </label>

            <label className="grid gap-1">
              <span className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">Date &amp; time</span>
              <input
                type="datetime-local"
                value={form.incurredAt}
                onChange={(event) => handleInputChange("incurredAt", event.target.value)}
                className="rounded-2xl border border-indigo-100 px-4 py-2 focus:border-indigo-300 focus:outline-none"
              />
            </label>

            <label className="grid gap-1">
              <span className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">Notes</span>
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) => handleInputChange("description", event.target.value)}
                className="rounded-2xl border border-indigo-100 px-4 py-3 focus:border-indigo-300 focus:outline-none"
                placeholder="备注或语音输入结果"
              />
            </label>

            <VoiceCaptureControl
              language={voiceLanguage}
              disabled={isSubmitting}
              onTranscript={handleVoiceTranscript}
            />
            {voiceMessage ? <p className="text-xs text-indigo-400">{voiceMessage}</p> : null}

            {submitError ? <p className="text-xs text-rose-500">{submitError}</p> : null}

            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="inline-flex items-center justify-center rounded-2xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Saving..." : "Save expense"}
            </button>
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-100/40 bg-white/90 p-6 shadow-sm shadow-indigo-100/40">
          <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-400">Recent expenses</h3>
          {expensesState.length === 0 ? (
            <p className="mt-4 text-sm text-indigo-300">No expenses logged yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {expensesState.map((expense) => (
                <li key={expense.id} className="rounded-2xl border border-indigo-100 bg-white/80 p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs uppercase tracking-[0.3em] text-indigo-300">
                    <span>{formatCategoryLabel(normalizeCategory(expense.category))}</span>
                    <span>{formatDate(expense.incurred_at ?? expense.created_at)}</span>
                  </div>
                  <p className="mt-1 text-lg font-semibold text-slate-900">
                    {formatCurrency(expense.amount, expense.currency ?? currency)}
                  </p>
                  {expense.description ? (
                    <p className="mt-2 text-sm text-slate-600">{expense.description}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

type BudgetSummaryProps = {
  title: string;
  amount: number | null;
  currency: string | null;
  badge: string;
  tone?: "actual" | "under" | "over";
};

function BudgetSummaryCard({ title, amount, currency, badge, tone = "under" }: BudgetSummaryProps) {
  return (
    <div className="rounded-3xl border border-indigo-100/40 bg-white/90 p-6 shadow-sm shadow-indigo-100/40">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">{title}</h4>
        <span className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.3em] ${BADGE_STYLES[tone]}`}>
          {badge}
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold text-slate-900">{formatCurrency(amount, currency)}</p>
    </div>
  );
}

function normalizeCategory(category: string | null): string {
  if (!category) return "miscellaneous";
  const normalized = category.toLowerCase();
  return normalized === "total" ? "total" : normalized;
}

function formatCategoryLabel(category: string) {
  return CATEGORY_LABELS[category] ?? category.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatCurrency(amount: number | null, currency: string | null) {
  if (amount == null || Number.isNaN(amount)) {
    return "—";
  }
  const formatter = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currency ?? "CNY",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  return formatter.format(amount);
}

function formatDate(isoString: string) {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleString();
  } catch {
    return isoString;
  }
}
