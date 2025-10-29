"use client";

import { TripIntakeDemo } from "@/components/forms/trip-intake-demo";

export function LiveDemoSection() {
  return (
    <section id="demo" className="bg-slate-950 py-24 text-slate-100">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 sm:px-6 lg:flex-row lg:items-start">
        <div className="lg:w-[420px]">
          <span className="rounded-full bg-indigo-500/20 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-200">
            End-to-end preview
          </span>
          <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">
            Try the AI itinerary flow without leaving the page.
          </h2>
          <p className="mt-4 text-base text-slate-300 sm:text-lg">
            Enter a destination, trip length, and budget to trigger the itinerary engine. If live
            credentials are missing, we serve a mock plan so your team can still demo the experience.
          </p>
          <ul className="mt-8 space-y-4 text-sm text-slate-300">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-indigo-400" />
              Validates requests with typed schemas before hitting the AI layer.
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-indigo-400" />
              Supports 中文 + English output depending on your selection.
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-indigo-400" />
              Surfaces provider details and keeps raw output for auditing.
            </li>
          </ul>
        </div>
        <div className="flex-1">
          <TripIntakeDemo />
        </div>
      </div>
    </section>
  );
}
