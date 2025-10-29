import Link from "next/link";

const STAT_CARDS = [
  { label: "Trips planned", value: "48k" },
  { label: "Avg. planning time saved", value: "68 min" },
  { label: "Voice-first sessions", value: "42%" },
];

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50 via-white to-sky-50 pb-24 pt-28">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute left-1/2 top-10 h-64 w-64 -translate-x-1/2 rounded-full bg-indigo-200/40 blur-3xl" />
        <div className="absolute bottom-[-120px] right-[-80px] h-72 w-72 rounded-full bg-sky-200/30 blur-3xl" />
      </div>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 sm:px-6 lg:flex-row lg:items-center lg:gap-20">
        <div className="flex-1">
          <span className="inline-flex items-center rounded-full bg-indigo-500/10 px-3 py-1 text-sm font-medium text-indigo-600">
            AI itinerary copilot
          </span>
          <h1 className="mt-6 max-w-2xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
            Plan unforgettable journeys with a voice-enabled AI concierge.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
            Atlas ingests your travel goals, constraints, and inspirations—then orchestrates
            day-by-day itineraries, budget insights, and real-time tips across every device.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              href="#workflow"
              className="rounded-full bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:bg-indigo-500"
            >
              See how it works
            </Link>
            <Link
              href="#cta"
              className="rounded-full border border-indigo-200 px-6 py-3 text-sm font-semibold text-indigo-600 transition hover:border-indigo-400 hover:text-indigo-700"
            >
              Request a guided demo
            </Link>
          </div>
          <dl className="mt-12 grid gap-6 sm:grid-cols-3">
            {STAT_CARDS.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-indigo-100 bg-white/80 p-4 shadow-sm shadow-indigo-100/50 backdrop-blur"
              >
                <dt className="text-xs uppercase tracking-wide text-slate-500">
                  {item.label}
                </dt>
                <dd className="mt-2 text-2xl font-semibold text-slate-900">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative flex flex-1 justify-center">
          <div className="relative w-full max-w-xl">
            <div className="rounded-3xl border border-indigo-400/50 bg-white p-5 shadow-2xl shadow-indigo-200/50">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-indigo-500">
                    Live itinerary preview
                  </p>
                  <p className="mt-1 text-base font-semibold text-slate-900">
                    Family Adventure in Tokyo
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-500">
                  Budget ¥78,500
                </span>
              </div>
              <div className="mt-4 space-y-3">
                {[
                  {
                    time: "Day 1",
                    title: "Arrival & Shibuya Food Crawl",
                    detail: "Airport express \u2022 4-star hotel \u2022 guided ramen tour",
                  },
                  {
                    time: "Day 2",
                    title: "Ghibli immersion",
                    detail: "Morning museum slot \u2022 lunch in Kichijoji \u2022 evening River cruise",
                  },
                  {
                    time: "Day 3",
                    title: "Kid-friendly Akihabara quest",
                    detail: "Anime studio workshop \u2022 VR arcade \u2022 okonomiyaki dinner",
                  },
                ].map((slot) => (
                  <div
                    key={slot.time}
                    className="flex gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-xs font-semibold text-indigo-500">
                      {slot.time}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{slot.title}</p>
                      <p className="mt-1 text-xs text-slate-500">{slot.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 rounded-2xl border border-indigo-100 bg-indigo-50/80 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-indigo-500">
                  Budget health
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <div className="relative h-16 w-16">
                    <svg viewBox="0 0 36 36" className="h-full w-full">
                      <path
                        className="text-indigo-100"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        fill="none"
                        d="M18 2a16 16 0 1 1 0 32 16 16 0 1 1 0-32"
                      />
                      <path
                        className="text-indigo-500"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray="75 100"
                        d="M18 2a16 16 0 1 1 0 32 16 16 0 1 1 0-32"
                      />
                    </svg>
                    <span className="absolute inset-0 grid place-items-center text-sm font-semibold text-indigo-600">
                      75%
                    </span>
                  </div>
                  <div className="text-sm text-slate-600">
                    Tracking transport, lodging, dining, and family experiences in real-time.
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -inset-x-6 -bottom-10 h-28 rounded-3xl bg-indigo-500/10 blur-3xl" />
          </div>
        </div>
      </div>
    </section>
  );
}
