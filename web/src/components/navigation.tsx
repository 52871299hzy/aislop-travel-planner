"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { useSupabaseSession } from "@/components/providers/supabase-provider";

const navLinks = [
  { href: "/plan", label: "Planner" },
  { href: "#features", label: "Features" },
  { href: "#workflow", label: "Workflow" },
  { href: "#assist", label: "Voice Assistant" },
  { href: "#integrations", label: "Integrations" },
  { href: "#cta", label: "Request Access" },
];

export function Navigation() {
  const [isOpen, setIsOpen] = useState(false);
  const session = useSupabaseSession();

  const plannerCta = useMemo(
    () => ({
      href: session ? "/app" : "/plan",
      label: session ? "Open Planner" : "Launch Planner",
    }),
    [session]
  );

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/50 bg-white/80 backdrop-blur-md dark:border-slate-800/60 dark:bg-slate-950/80">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="#"
          className="group inline-flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100"
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-500 text-white transition group-hover:bg-indigo-600">
            🧭
          </span>
          <span>Atlas Travel AI</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 dark:text-slate-300 md:flex">
          {navLinks.map((link) => {
            if (link.href.startsWith("/")) {
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-full px-3 py-1 transition hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
                >
                  {link.label}
                </Link>
              );
            }

            return (
              <a
                key={link.href}
                href={link.href}
                className="rounded-full px-3 py-1 transition hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
              >
                {link.label}
              </a>
            );
          })}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href={plannerCta.href}
            className="rounded-full border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-600 transition hover:border-indigo-400 hover:text-indigo-700 dark:border-indigo-500/40 dark:text-indigo-300 dark:hover:border-indigo-400 dark:hover:text-indigo-200"
          >
            {plannerCta.label}
          </Link>
          <a
            href="#cta"
            className="rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:bg-indigo-500"
          >
            Join Beta
          </a>
        </div>
        <button
          type="button"
          aria-label="Toggle navigation"
          className="inline-flex items-center justify-center rounded-full p-2 text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-200 dark:hover:bg-indigo-500/10 md:hidden"
          onClick={() => setIsOpen((prev) => !prev)}
        >
          <span className="sr-only">Toggle navigation</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            className="h-6 w-6"
          >
            {isOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
              />
            )}
          </svg>
        </button>
      </div>
      {isOpen ? (
        <div className="border-t border-slate-200/60 bg-white px-4 py-4 dark:border-slate-800/60 dark:bg-slate-950 md:hidden">
          <nav className="flex flex-col space-y-3 text-sm font-medium text-slate-700 dark:text-slate-200">
            {navLinks.map((link) => {
              const commonProps = {
                className:
                  "rounded-full px-3 py-2 transition hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300",
                onClick: () => setIsOpen(false),
              } as const;

              if (link.href.startsWith("/")) {
                return (
                  <Link key={link.href} href={link.href} {...commonProps}>
                    {link.label}
                  </Link>
                );
              }

              return (
                <a key={link.href} href={link.href} {...commonProps}>
                  {link.label}
                </a>
              );
            })}
            <a
              href={plannerCta.href}
              className="rounded-full border border-indigo-200 px-3 py-2 text-center text-indigo-600 transition hover:border-indigo-400 hover:text-indigo-700 dark:border-indigo-500/40 dark:text-indigo-300 dark:hover:border-indigo-400 dark:hover:text-indigo-200"
              onClick={() => setIsOpen(false)}
            >
              {plannerCta.label}
            </a>
            <a
              href="#cta"
              className="rounded-full bg-indigo-600 px-3 py-2 text-center font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:bg-indigo-500"
              onClick={() => setIsOpen(false)}
            >
              Join Beta
            </a>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
