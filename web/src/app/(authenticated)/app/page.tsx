import type { Metadata } from "next";

import { PlannerWorkspace } from "@/components/planner/planner-workspace";

export const metadata: Metadata = {
  title: "Atlas 行程助理",
  description: "创建 AI 行程并管理一体化旅行工作台。",
};

export default function AppPlannerPage() {
  return (
    <div className="space-y-10">
      <header className="space-y-4">
        <span className="rounded-full bg-indigo-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-indigo-300">
          行程工作台
        </span>
        <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          让旅行灵感快速落地为可执行行程
        </h1>
        <p className="max-w-3xl text-sm text-indigo-200 sm:text-base">
          记录旅行需求、优化 AI 行程并留存分享。语音输入、历史行程与预算管理一站式呈现。
        </p>
      </header>
      <PlannerWorkspace />
    </div>
  );
}
