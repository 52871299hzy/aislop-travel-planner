const INTENTS = [
  {
    title: "Refine hotel list",
    transcript: "Atlas, swap to boutique ryokans with private onsen under ¥30k per night.",
    response: "3 options available near Arashiyama with family suites. Updated and synced.",
  },
  {
    title: "Track expenses",
    transcript: "Log ¥4,200 for lunch at Kura Sushi, add to day two dining.",
    response: "Expense saved. Budget at 82% of plan for the day.",
  },
  {
    title: "Discover nearby",
    transcript: "We have a rainy afternoon—find indoor science museums for kids within 20 minutes.",
    response: "Kyoto Railway Museum tickets available at 3pm. Added buffer for transit.",
  },
];

export function VoiceAssistantSection() {
  return (
    <section id="assist" className="bg-white py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <span className="rounded-full bg-indigo-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-600">
              Conversational cockpit
            </span>
            <h2 className="mt-6 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Voice-driven updates keep every itinerary resilient to change.
            </h2>
            <p className="mt-4 text-base text-slate-600 sm:text-lg">
              Travelers and operators collaborate in natural language. We transcribe, summarize, and
              trace every instruction so itinerary versions stay in sync across web and mobile.
            </p>
            <ul className="mt-8 space-y-4 text-sm text-slate-600">
              <li className="flex items-start gap-3">
                <span className="mt-1 h-2.5 w-2.5 rounded-full bg-indigo-500" />
                Instant transcription with iFlytek + AI entity extraction
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1 h-2.5 w-2.5 rounded-full bg-indigo-500" />
                Rich confirmations and edit suggestions rendered inside chat
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-1 h-2.5 w-2.5 rounded-full bg-indigo-500" />
                Works offline-first using Web Speech API fallback
              </li>
            </ul>
          </div>
          <div className="relative">
            <div className="absolute -inset-x-20 -top-6 h-24 rounded-full bg-indigo-200/40 blur-3xl" />
            <div className="relative overflow-hidden rounded-3xl border border-slate-100 bg-slate-900 text-slate-100 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/5 bg-slate-950/60 px-6 py-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.3em] text-indigo-300">Live session</p>
                  <p className="text-sm font-semibold">Family adventure • Kyoto</p>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full bg-green-500/10 px-3 py-1 text-[11px] font-semibold text-green-300">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" /> Recording
                </span>
              </div>
              <div className="space-y-6 px-6 py-8">
                {INTENTS.map((intent, index) => (
                  <div key={intent.title} className="space-y-3">
                    <div className="flex items-center gap-3 text-xs font-semibold text-indigo-300">
                      <span className="rounded-full border border-indigo-400/50 px-2 py-0.5 text-[10px] uppercase tracking-wide">
                        Intent {index + 1}
                      </span>
                      {intent.title}
                    </div>
                    <div className="rounded-2xl bg-white/5 p-4 text-sm text-slate-200">
                      <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Traveler</p>
                      <p className="mt-2 leading-6 text-slate-100">{intent.transcript}</p>
                    </div>
                    <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-4 text-sm">
                      <p className="text-xs uppercase tracking-[0.25em] text-indigo-200">
                        Atlas response
                      </p>
                      <p className="mt-2 leading-6 text-indigo-50">{intent.response}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between border-t border-white/5 bg-slate-950/60 px-6 py-4">
                <button className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-slate-900 shadow-sm">
                  <span className="h-3 w-3 rounded-full bg-rose-500" /> Stop recording
                </button>
                <span className="text-xs text-slate-400">Transcript synced in 1.2s</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
