const STEPS = [
  {
    title: "Capture the vision",
    summary:
      "Travelers speak freely—“5 days in Osaka under ¥80k with teens who love anime and food.” Atlas parses intent, constraints, and preferences.",
    artifact: "Request transcript",
  },
  {
    title: "AI orchestrates the journey",
    summary:
      "We combine LLM-powered recommendations with live map, weather, and crowd data to build delightful day-by-day agendas.",
    artifact: "Multi-day itinerary graph",
  },
  {
    title: "Budget tuned in real-time",
    summary:
      "Category forecasts and live expenses keep the plan grounded. Travelers add receipts by voice or tap.",
    artifact: "Variance alerts",
  },
  {
    title: "Assist while on the move",
    summary:
      "Atlas nudges travelers with context-aware suggestions and answers follow-up questions instantly on mobile web.",
    artifact: "Concierge feed",
  },
];

export function PlannerWorkflow() {
  return (
    <section
      id="workflow"
      className="relative overflow-hidden bg-slate-950 py-24 text-slate-100"
    >
      <div className="pointer-events-none absolute left-1/2 top-0 h-96 w-[48rem] -translate-x-1/2 bg-indigo-500/30 blur-3xl" />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 sm:px-6 lg:flex-row lg:items-start">
        <div className="lg:max-w-sm">
          <span className="rounded-full bg-indigo-500/20 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-200">
            End-to-end automation
          </span>
          <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">
            From voice memo to shareable itinerary in under five minutes.
          </h2>
          <p className="mt-4 text-base text-slate-300">
            Each workflow stage is observable, editable, and logged. Operators can jump in to
            tweak AI output, and travelers stay informed with crystal clear hand-offs.
          </p>
        </div>
        <div className="grid flex-1 gap-6">
          {STEPS.map((step, index) => (
            <article
              key={step.title}
              className="group relative overflow-hidden rounded-3xl border border-indigo-500/20 bg-white/5 p-6 backdrop-blur"
            >
              <div className="absolute inset-0 -z-10 bg-gradient-to-br from-white/0 via-indigo-500/5 to-transparent opacity-0 transition group-hover:opacity-100" />
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200">
                    Step {index + 1}
                  </p>
                  <h3 className="mt-2 text-xl font-semibold text-white">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-slate-300">{step.summary}</p>
                </div>
                <span className="rounded-full border border-indigo-500/30 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-200">
                  {step.artifact}
                </span>
              </div>
              <div className="mt-6 flex items-center gap-3 text-xs text-indigo-200">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-indigo-500/40 bg-indigo-500/20 font-semibold">
                  {index + 1}
                </span>
                <p>Audit trail recorded • Team notifications • Traveler approvals</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
