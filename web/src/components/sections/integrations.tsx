const INTEGRATIONS = [
  {
    name: "Aliyun Bailian",
    description: "行程智能生成、价格预测与偏好驱动推荐。",
  },
  {
    name: "iFlytek Speech",
    description: "高精度中英文语音转写，支持说话人分离。",
  },
  {
    name: "Gaode Maps",
    description: "提供实时路况、兴趣点与亚太线路离线地图。",
  },
  {
    name: "Supabase",
    description: "集合认证、Postgres 与实时同步，支持多人协同编辑行程。",
  },
  {
    name: "PostHog",
    description: "产品分析洞察，了解哪类行程转化更佳。",
  },
  {
    name: "Sentry",
    description: "提供可观测性与报警，及时发现集成故障或性能下降。",
  },
];

export function IntegrationsSection() {
  return (
    <section id="integrations" className="bg-slate-50 py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="rounded-full bg-indigo-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-600">
            企业级能力
          </span>
          <h2 className="mt-6 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            基于成熟 API 与基础设施伙伴构建。
          </h2>
          <p className="mt-4 text-base text-slate-600 sm:text-lg">
            模块化架构便于按区域切换服务商，同时保持数据模型一致。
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
                API 集成
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
