"use client";

import { useCallback, useMemo, useState } from "react";

import { VoiceCaptureControl } from "@/components/voice/voice-capture-control";
import type { PlannerLanguage } from "@/lib/types/itinerary";

type AssistantMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: string;
};

type TripAssistantPanelProps = {
  tripId: string;
  language: PlannerLanguage;
  itineraryTitle: string;
};

type PostState = "idle" | "pending" | "error";

export function TripAssistantPanel({ tripId, language, itineraryTitle }: TripAssistantPanelProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>(() => [
    {
      id: crypto.randomUUID(),
      role: "system",
      content:
        language === "en"
          ? `Ask anything about "${itineraryTitle}"—routes, nearby food, or backup plans.`
          : `可以随时就“${itineraryTitle}”行程向我提问，例如交通、餐饮或备选方案。`,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<PostState>("idle");
  const [error, setError] = useState<string | null>(null);

  const placeholder = useMemo(
    () =>
      language === "en"
        ? "e.g. What's the best way to reach the evening activity?"
        : "例如：晚上的活动怎么过去最方便？",
    [language]
  );

  const sendMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim();
      if (!trimmed) {
        return;
      }

      const userMessage: AssistantMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: trimmed,
        timestamp: new Date().toISOString(),
      };

      setMessages((previous) => [...previous, userMessage]);
      setStatus("pending");
      setError(null);
      setInput("");

      try {
        const response = await fetch(`/api/trips/${tripId}/assistant`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: trimmed,
            language,
          }),
        });

        const payload = await response.json();

        if (!response.ok) {
          const message =
            (typeof payload?.error === "string" && payload.error) ||
            (typeof payload?.message === "string" && payload.message) ||
            (language === "en" ? "Assistant unavailable. Please try again." : "助手暂时不可用，请稍后再试。");
          throw new Error(message);
        }

        const reply = String(payload?.answer ?? "").trim();
        const assistantMessage: AssistantMessage = {
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            reply.length > 0
              ? reply
              : language === "en"
              ? "I couldn't find the answer just now. Could you rephrase?"
              : "暂时没有找到答案，能换个方式提问吗？",
          timestamp: new Date().toISOString(),
        };

        setMessages((previous) => [...previous, assistantMessage]);
        setStatus("idle");
      } catch (exception) {
        const message =
          exception instanceof Error
            ? exception.message
            : language === "en"
            ? "Assistant request failed."
            : "助手请求失败。";
        setError(message);
        setStatus("error");
      }
    },
    [language, tripId]
  );

  const handleSubmit = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      void sendMessage(input);
    },
    [input, sendMessage]
  );

  const handleVoiceTranscript = useCallback(
    ({ transcript }: { transcript: string; confidence?: number }) => {
      if (!transcript) return;
      setInput(transcript);
    },
    []
  );

  return (
    <section className="space-y-5 rounded-3xl border border-indigo-200/60 bg-white/90 p-6 shadow-xl shadow-indigo-100/40">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">
            {language === "en" ? "Travel assistant" : "旅行助手"}
          </h2>
          <p className="text-sm text-slate-500">
            {language === "en"
              ? "Ask for detours, dining tips, or schedule tweaks with live itinerary context."
              : "可随时咨询路线、美食推荐或行程调整建议，我会结合行程实时回答。"}
          </p>
        </div>
        <VoiceCaptureControl
          language={language}
          disabled={status === "pending"}
          onTranscript={handleVoiceTranscript}
        />
      </header>

      <div className="space-y-3">
        <ul className="space-y-3 text-sm">
          {messages.map((message) => (
            <li
              key={message.id}
              className={`rounded-2xl border px-4 py-3 shadow-sm ${
                message.role === "assistant"
                  ? "border-indigo-200 bg-indigo-50/80 text-slate-800"
                  : message.role === "user"
                  ? "border-slate-200 bg-white text-slate-800"
                  : "border-transparent bg-transparent text-indigo-400"
              }`}
            >
              <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
            </li>
          ))}
        </ul>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-3">
        <label className="grid gap-2 text-sm text-slate-700">
          <span className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">
            {language === "en" ? "Your question" : "输入问题"}
          </span>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={3}
            placeholder={placeholder}
            className="rounded-2xl border border-indigo-100 px-4 py-3 focus:border-indigo-300 focus:outline-none"
          />
        </label>
        {error ? <p className="text-xs text-rose-500">{error}</p> : null}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={status === "pending"}
            className="inline-flex items-center rounded-2xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {status === "pending"
              ? language === "en"
                ? "Thinking..."
                : "思考中..."
              : language === "en"
              ? "Ask"
              : "提问"}
          </button>
          {status === "pending" ? (
            <span className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-300">
              {language === "en" ? "Generating" : "生成中"}
            </span>
          ) : null}
        </div>
      </form>
    </section>
  );
}
