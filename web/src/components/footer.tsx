export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white py-10 text-sm text-slate-500">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-slate-900">Atlas Travel AI</p>
          <p className="mt-1 text-xs text-slate-500">
            Crafted by explorers for operators — delivering magical, responsible travel.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <a href="#features" className="transition hover:text-indigo-600">
            Product
          </a>
          <a href="#workflow" className="transition hover:text-indigo-600">
            Platform
          </a>
          <a href="#integrations" className="transition hover:text-indigo-600">
            Integrations
          </a>
          <a href="mailto:hello@atlas.ai" className="transition hover:text-indigo-600">
            hello@atlas.ai
          </a>
        </div>
      </div>
    </footer>
  );
}
