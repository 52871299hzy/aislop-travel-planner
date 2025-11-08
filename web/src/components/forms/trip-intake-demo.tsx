"use client";

import { useMemo, useState, useTransition } from "react";

import type {
  ItineraryResponse,
  PlannerFormState,
  PlannerLanguage,
} from "@/lib/types/itinerary";
import {
  DEFAULT_PLANNER_STATE,
  PLANNER_SAMPLE_PROMPTS,
} from "@/lib/planner/sample-prompts";

const FALLBACK_BUDGET_AMOUNT = 8000;
const FALLBACK_BUDGET_CURRENCY = "CNY";

export function TripIntakeDemo() {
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
    setItinerary(null);
    setShowRaw(false);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    startTransition(async () => {
      setError(null);
      setItinerary(null);
      setShowRaw(false);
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
              "生成行程失败"
          );
        }

        setItinerary(itineraryPayload);
      } catch (exception) {
        const message =
          exception instanceof Error ? exception.message : "行程生成出现异常";
        setError(message);
      }
    });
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
    <div className="rounded-3xl border border-indigo-200/60 bg-white/70 p-6 shadow-xl shadow-indigo-100/40 backdrop-blur">
      <header className="flex flex-col gap-1 border-b border-indigo-100/60 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">
            语音或文本一键生成行程
          </h3>
          <p className="text-xs text-slate-500">
            输入自然语言需求，我们会推断细节并调用阿里云百炼（或智能模板）生成行程。
          </p>
        </div>
        <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-600">
          {isPending ? "生成中..." : itinerary ? `引擎：${itinerary.provider}` : "实时演示"}
        </span>
      </header>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-4">
        <label className="grid gap-2 text-left text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500">
          自然语言需求
          <textarea
            value={form.prompt}
            onChange={(event) => handleUpdate("prompt", event.target.value)}
            maxLength={700}
            rows={6}
            className="rounded-2xl border border-indigo-100 px-4 py-3 text-sm text-slate-900 focus:border-indigo-300 focus:outline-none"
            placeholder="示例：帮我规划一个为期5天、预算一万元的亲子旅行，想体验当地文化和美食。"
          />
          <div className="flex flex-wrap items-center justify-between text-[11px] font-semibold uppercase tracking-[0.25em] text-indigo-300">
            <span>{promptLength} / 700</span>
            <span>{form.language === "zh" ? "输出为中文" : "输出为英文"}</span>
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

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="inline-flex items-center gap-2 text-xs text-slate-500">
            <label className="flex items-center gap-2">
              <span className="uppercase tracking-[0.3em] text-indigo-400">输出语言</span>
              <select
                value={form.language}
                onChange={(event) =>
                  handleUpdate("language", event.target.value as PlannerLanguage)
                }
                className="rounded-2xl border border-indigo-100 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-indigo-300 focus:outline-none"
              >
                <option value="zh">中文</option>
                <option value="en">英文</option>
              </select>
            </label>
          </div>
          <div className="flex flex-1 flex-col items-stretch gap-2 sm:flex-initial sm:flex-row sm:items-center sm:justify-end">
            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex items-center justify-center rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-400/30 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPending ? "行程生成中..." : "预览行程"}
            </button>
            <button
              type="button"
              onClick={() => {
                setForm(DEFAULT_PLANNER_STATE);
                setError(null);
                setItinerary(null);
                setShowRaw(false);
              }}
              className="inline-flex items-center justify-center rounded-2xl border border-indigo-100 px-4 py-3 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500 transition hover:border-indigo-300 hover:bg-white"
            >
              重置示例
            </button>
          </div>
        </div>
        {error ? <span className="text-xs text-rose-500">{error}</span> : null}
      </form>

      <div className="mt-6 space-y-4">
        <h4 className="text-left text-sm font-semibold uppercase tracking-[0.3em] text-indigo-500">
          行程预览
        </h4>
        {itinerary ? (
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 text-left shadow-inner shadow-indigo-100">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-indigo-800">{itinerary.title}</p>
                <p className="mt-2 text-xs text-indigo-700">{itinerary.travelerSummary}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-indigo-200/60 px-3 py-1 font-medium text-indigo-700">
                  提供方：{itinerary.provider}
                </span>
                {isMockProvider ? (
                  <span className="rounded-full bg-amber-200/70 px-3 py-1 font-semibold text-amber-700">
                    模板预览
                  </span>
                ) : null}
              </div>
            </div>
            <div className="mt-4 space-y-4">
              {days.map((day) => (
                <div key={day.day} className="rounded-xl bg-white/90 p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">
                      第 {day.day} 天 · {day.theme}
                    </p>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">{day.summary}</p>
                  {day.items && day.items.length > 0 ? (
                    <ul className="mt-3 space-y-2 text-sm text-slate-600">
                      {day.items.map((item, index) => (
                        <li key={`${day.day}-${index}`} className="rounded-xl border border-indigo-100 bg-white/70 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs uppercase tracking-[0.25em] text-indigo-300">
                            <span>{item.time ?? "任意时间"}</span>
                            {item.location ? <span>{item.location}</span> : null}
                          </div>
                          <p className="mt-1 text-sm font-semibold text-indigo-700">{item.title}</p>
                          {item.description ? (
                            <p className="mt-1 text-sm text-slate-600">{item.description}</p>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ))}
            </div>
            <footer className="mt-4 flex flex-wrap items-center gap-3 text-xs text-indigo-600">
              <span>
                预算约 {budgetEstimate} {budgetCurrency}
              </span>
            </footer>
            {itinerary.raw ? (
              <div className="mt-4 space-y-3">
                <button
                  type="button"
                  onClick={() => setShowRaw((previous) => !previous)}
                  className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500 transition hover:border-indigo-300"
                >
                  {showRaw ? "收起原始 JSON" : "查看原始 JSON"}
                </button>
                {formattedRaw ? (
                  <pre className="max-h-72 overflow-auto rounded-2xl border border-indigo-100 bg-slate-900/90 p-4 text-[11px] leading-relaxed text-indigo-50">
                    {formattedRaw}
                  </pre>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-white/40 bg-white/30 p-6 text-sm text-indigo-100">
            输入语音式需求即可预览生成的行程摘要，每日亮点将展示在此处。
          </div>
        )}
      </div>
    </div>
  );
}
