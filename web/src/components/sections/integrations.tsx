const INTEGRATIONS = [
  {
    name: "Aliyun Bailian",
    description: "Itinerary intelligence, price forecasting, preference-based recommendations.",
  },
  {
    name: "iFlytek Speech",
    description: "High-accuracy Mandarin and English transcription with diarization.",
  },
  {
    name: "Gaode Maps",
    description: "Real-time travel times, POIs, and offline tiles for Asia-Pacific routes.",
  },
  {
    name: "Supabase",
    description: "Auth, Postgres, and realtime sync for collaborative trip editing.",
  },
  {
    name: "PostHog",
    description: "Product analytics to learn which itineraries convert best.",
  },
  {
    name: "Sentry",
    description: "Observability and alerting when integrations slow down or fail.",
  },
];

export function IntegrationsSection() {
  return (
    <section id="integrations" className="bg-slate-50 py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="rounded-full bg-indigo-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-600">
            Enterprise ready
          </span>
          <h2 className="mt-6 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Built on proven APIs and infrastructure partners.
          </h2>
          <p className="mt-4 text-base text-slate-600 sm:text-lg">
            Pluggable architecture means you can adapt providers per region, while our data models stay consistent.
          </p>
        </div>
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {INTEGRATIONS.map((integration) => (
            <article
              key={integration.name}
              className="rounded-3xl border border-indigo-100 bg-white/80 p-6 shadow-sm shadow-indigo-100/40 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-200/50"
            >
              <h3 className="text-lg font-semibold text-slate-900">
                {integration.name}
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {integration.description}
              </p>
              <p className="mt-4 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">
                API connector
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
