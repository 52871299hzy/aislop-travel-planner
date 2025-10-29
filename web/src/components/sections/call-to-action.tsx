"use client";

import { type FormEvent, useState, useTransition } from "react";

type WaitlistStatus =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "success" }
  | { state: "queued"; message: string }
  | { state: "error"; message: string };

export function CallToAction() {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<WaitlistStatus>({ state: "idle" });
  const [isPending, startTransition] = useTransition();

  const disabled = isPending || status.state === "success";

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    startTransition(async () => {
      setStatus({ state: "loading" });

      try {
        const response = await fetch("/api/waitlist", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, company, message }),
        });

        const payload = await response.json();

        if (response.status === 201) {
          setEmail("");
          setCompany("");
          setMessage("");
          setStatus({ state: "success" });
        } else if (response.status === 202) {
          setStatus({ state: "queued", message: payload.message ?? "Recorded locally." });
        } else {
          setStatus({
            state: "error",
            message: payload?.message ?? "Failed to submit. Please retry.",
          });
        }
      } catch (error) {
        const fallback = error instanceof Error ? error.message : "Network error";
        setStatus({ state: "error", message: fallback });
      }
    });
  };

  return (
    <section
      id="cta"
      className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-500 to-sky-500 py-24 text-white"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.15),_transparent_55%)]" />
      <div className="mx-auto w-full max-w-4xl px-4 text-center">
        <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Ready to launch a smarter travel desk?
        </h2>
        <p className="mt-4 text-base text-indigo-100 sm:text-lg">
          Join the private beta to co-build concierge automations, integrate your supply partners, and delight guests with responsive journeys.
        </p>
        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-10 flex max-w-2xl flex-col gap-3 rounded-3xl border border-white/20 bg-white/10 p-4 backdrop-blur"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@company.com"
              className="flex-1 rounded-2xl border border-white/0 bg-white/90 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-200 focus:outline-none"
              disabled={disabled}
            />
            <input
              type="text"
              value={company}
              onChange={(event) => setCompany(event.target.value)}
              placeholder="Company or team"
              className="flex-1 rounded-2xl border border-white/0 bg-white/90 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-200 focus:outline-none"
              disabled={disabled}
            />
          </div>
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Share your current travel operations workflow or priority challenges"
            rows={3}
            className="w-full rounded-2xl border border-white/0 bg-white/90 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-200 focus:outline-none"
            disabled={disabled}
          />
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
            <button
              type="submit"
              className="rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-indigo-600 shadow-lg shadow-indigo-900/30 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={disabled}
            >
              {isPending ? "Submitting..." : status.state === "success" ? "Request received" : "Request invite"}
            </button>
            <StatusMessage status={status} />
          </div>
        </form>
        <p className="mt-6 text-xs uppercase tracking-[0.4em] text-indigo-200">
          We respond within 2 business days.
        </p>
      </div>
    </section>
  );
}

function StatusMessage({ status }: { status: WaitlistStatus }) {
  if (status.state === "idle") {
    return (
      <span className="text-xs text-indigo-100">
        Share a sentence about your travel program or concierge goals.
      </span>
    );
  }

  if (status.state === "loading") {
    return <span className="text-xs text-indigo-100">Submitting your request...</span>;
  }

  if (status.state === "success") {
    return <span className="text-xs font-semibold text-lime-200">You’re on the list! We’ll reach out shortly.</span>;
  }

  if (status.state === "queued") {
    return (
      <span className="text-xs text-amber-200">
        {status.message || "Saved locally. We’ll sync once credentials are set."}
      </span>
    );
  }

  if (status.state === "error") {
    return <span className="text-xs text-rose-200">{status.message}</span>;
  }

  return null;
}
