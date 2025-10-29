export function CallToAction() {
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
        <form className="mx-auto mt-10 flex max-w-xl flex-col gap-3 rounded-3xl border border-white/20 bg-white/10 p-4 backdrop-blur sm:flex-row">
          <input
            type="email"
            required
            placeholder="you@company.com"
            className="flex-1 rounded-2xl border border-white/0 bg-white/90 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-200 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-indigo-600 shadow-lg shadow-indigo-900/30 transition hover:bg-indigo-50"
          >
            Request invite
          </button>
        </form>
        <p className="mt-6 text-xs uppercase tracking-[0.4em] text-indigo-200">
          We respond within 2 business days.
        </p>
      </div>
    </section>
  );
}
