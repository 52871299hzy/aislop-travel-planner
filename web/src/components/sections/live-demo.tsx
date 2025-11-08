"use client";

import { TripIntakeDemo } from "@/components/forms/trip-intake-demo";

export function LiveDemoSection() {
  return (
    <section id="demo" className="bg-slate-950 py-24 text-slate-100">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 sm:px-6 lg:flex-row lg:items-start">
        <div className="lg:w-[420px]">
          <span className="rounded-full bg-indigo-500/20 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-200">
            全流程演示
          </span>
          <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">
            不离开页面即可体验 AI 行程生成流程。
          </h2>
          <p className="mt-4 text-base text-slate-300 sm:text-lg">
            输入目的地、行程时长和预算即可触发行程引擎。若暂未配置真实凭证，将自动回退到模板方案，便于团队演示体验。
          </p>
          <ul className="mt-8 space-y-4 text-sm text-slate-300">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-indigo-400" />
              在调用 AI 前使用类型化 Schema 校验请求。
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-indigo-400" />
              根据选择支持中文或英文输出。
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 h-2.5 w-2.5 rounded-full bg-indigo-400" />
              展示提供方信息并保留原始结果以便审计。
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
