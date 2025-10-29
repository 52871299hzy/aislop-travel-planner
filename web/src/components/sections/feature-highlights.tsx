const FEATURES = [
  {
    title: "Voice-native trip intake",
    description:
      "Transcribe natural language requests in 9 languages, confirm entities, and generate structured trip briefs instantly.",
    icon: "🎙️",
  },
  {
    title: "AI itinerary generation",
    description:
      "Aliyun Bailian orchestrates multi-day routes, transportation, dining, and unique experiences tailored to every traveler.",
    icon: "🗺️",
  },
  {
    title: "Budget co-pilot",
    description:
      "Track planned vs. actual spend, receive variance alerts, and adjust with one tap using spend summaries.",
    icon: "💰",
  },
  {
    title: "Cloud synced & collaborative",
    description:
      "Supabase keeps trips, preferences, and expense logs in sync across devices with share-ready links.",
    icon: "🔗",
  },
  {
    title: "Contextual map intelligence",
    description:
      "Layer Gaode or Baidu map overlays with travel time, open hours, and live occupancy across itinerary days.",
    icon: "🛰️",
  },
  {
    title: "Trip-day automation",
    description:
      "Trigger reminders, local discovery recommendations, and concierge support while travelers are on the move.",
    icon: "⚡",
  },
];

export function FeatureHighlights() {
  return (
    <section id="features" className="bg-white py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="rounded-full bg-indigo-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-500">
            Why teams pick Atlas
          </span>
          <h2 className="mt-6 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Everything you need to move from idea to booked adventure.
          </h2>
          <p className="mt-4 text-base text-slate-600 sm:text-lg">
            Replace static spreadsheets and endless tabs with one intelligent workspace that adapts as plans evolve.
          </p>
        </div>
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <article
              key={feature.title}
              className="group flex flex-col rounded-3xl border border-slate-100 bg-slate-50/40 p-6 shadow-sm shadow-slate-200/30 transition hover:-translate-y-1 hover:border-indigo-200 hover:bg-white/90 hover:shadow-lg hover:shadow-indigo-200/40"
            >
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500/10 text-lg">
                {feature.icon}
              </span>
              <h3 className="mt-6 text-lg font-semibold text-slate-900">
                {feature.title}
              </h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">{feature.description}</p>
              <div className="mt-auto pt-6 text-sm font-semibold text-indigo-600 opacity-0 transition group-hover:opacity-100">
                Learn more →
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
