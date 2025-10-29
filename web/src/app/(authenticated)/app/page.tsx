import type { Metadata } from "next";

import { PlannerWorkspace } from "@/components/planner/planner-workspace";

export const metadata: Metadata = {
  title: "Atlas Planner",
  description: "Compose AI-powered itineraries and manage your travel workspace.",
};

export default function AppPlannerPage() {
  return (
    <div className="space-y-10">
      <header className="space-y-4">
        <span className="rounded-full bg-indigo-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-indigo-300">
          Planner workspace
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Turn traveler briefs into actionable itineraries
        </h1>
        <p className="max-w-3xl text-sm text-indigo-200 sm:text-base">
          Capture prompts, iterate on AI output, and save plans for future collaboration. Voice input,
          shared trip history, and expense tracking are on the roadmap.
        </p>
      </header>
      <PlannerWorkspace />
    </div>
  );
}
