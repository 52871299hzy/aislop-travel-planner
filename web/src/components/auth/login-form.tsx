"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import type { AuthError } from "@supabase/supabase-js";

import { useSupabaseClient } from "@/components/providers/supabase-provider";

type AuthMode = "sign-in" | "sign-up";

type FormState = {
  email: string;
  password: string;
  loading: boolean;
  error: string | null;
  success: string | null;
};

const INITIAL_STATE: FormState = {
  email: "",
  password: "",
  loading: false,
  error: null,
  success: null,
};

export function LoginForm() {
  const [mode, setMode] = useState<AuthMode>("sign-in");
  const [form, setForm] = useState<FormState>(INITIAL_STATE);
  const router = useRouter();
  const supabase = useSupabaseClient();

  const canSubmit = form.email.trim().length > 5 && form.password.trim().length >= 6 && !form.loading;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    setForm((previous) => ({ ...previous, loading: true, error: null, success: null }));

    try {
      if (mode === "sign-in") {
        const { error } = await supabase.auth.signInWithPassword({
          email: form.email.trim(),
          password: form.password,
        });
        if (error) throw error;
        setForm((previous) => ({ ...previous, success: "Welcome back! Redirecting..." }));
        router.push("/app");
        router.refresh();
      } else {
        const { error } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/app`,
          },
        });
        if (error) throw error;
        setForm((previous) => ({
          ...previous,
          success: "Check your inbox to confirm your email.",
        }));
      }
    } catch (error) {
      const authError = error as AuthError;
      setForm((previous) => ({
        ...previous,
        error: authError.message ?? "Authentication error",
      }));
    } finally {
      setForm((previous) => ({ ...previous, loading: false }));
    }
  };

  return (
    <div className="rounded-3xl border border-slate-200/60 bg-white/80 p-8 shadow-xl shadow-indigo-100/40 backdrop-blur">
      <header className="space-y-2 pb-4">
        <span className="text-xs font-semibold uppercase tracking-[0.35em] text-indigo-400">
          Atlas Planner Access
        </span>
        <h1 className="text-3xl font-semibold text-slate-900">
          {mode === "sign-in" ? "Log in to continue" : "Create your Atlas account"}
        </h1>
        <p className="text-sm text-slate-500">
          Use the email and password you registered with Atlas. Accounts are synced with Supabase Auth.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="grid gap-2 text-left text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500">
          Email
          <input
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(event) => setForm((previous) => ({ ...previous, email: event.target.value }))}
            className="rounded-2xl border border-indigo-100 px-4 py-3 text-sm text-slate-900 focus:border-indigo-300 focus:outline-none"
            placeholder="you@example.com"
          />
        </label>

        <label className="grid gap-2 text-left text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500">
          Password
          <input
            type="password"
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            value={form.password}
            onChange={(event) => setForm((previous) => ({ ...previous, password: event.target.value }))}
            className="rounded-2xl border border-indigo-100 px-4 py-3 text-sm text-slate-900 focus:border-indigo-300 focus:outline-none"
            placeholder="••••••••"
            minLength={6}
          />
        </label>

        {form.error ? <p className="text-sm text-rose-500">{form.error}</p> : null}
        {form.success ? <p className="text-sm text-emerald-600">{form.success}</p> : null}

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {form.loading ? "Processing..." : mode === "sign-in" ? "Log in" : "Sign up"}
        </button>
      </form>

      <footer className="mt-6 space-y-3 text-center text-sm text-slate-600">
        <button
          type="button"
          onClick={() =>
            setMode((previous) => (previous === "sign-in" ? "sign-up" : "sign-in"))
          }
          className="w-full rounded-2xl border border-indigo-100 px-4 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500 transition hover:border-indigo-300 hover:bg-indigo-50"
        >
          {mode === "sign-in" ? "Need an account? Sign up" : "Already have an account? Log in"}
        </button>
        <p className="text-xs text-slate-400">
          We’ll roll out social login and passwordless magic links soon.
        </p>
      </footer>
    </div>
  );
}
