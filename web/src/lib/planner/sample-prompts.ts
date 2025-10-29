import type { PlannerFormState, PlannerLanguage } from "@/lib/types/itinerary";

type PlannerSamplePrompt = {
  label: string;
  value: string;
  language: PlannerLanguage;
};

export const PLANNER_SAMPLE_PROMPTS: PlannerSamplePrompt[] = [
  {
    label: "亲子·京都",
    value:
      "帮我规划一个5天的京都亲子旅行预算在12000人民币内。我们带两个小朋友，想体验文化、和服、特色美食，还要安排一次奈良一日游。",
    language: "zh",
  },
  {
    label: "Honeymoon·Tuscany",
    value:
      "Plan a 7-day honeymoon in Tuscany this October. We love boutique wineries, cooking classes, and a romantic day trip to Florence. Budget under 4,500 EUR.",
    language: "en",
  },
  {
    label: "团队·三亚",
    value:
      "三亚3天公司团建，20人左右，需要海景酒店会议室，安排浮潜和当地海鲜餐厅，预算8万元人民币。",
    language: "zh",
  },
];

export const DEFAULT_PLANNER_STATE: PlannerFormState = {
  prompt: PLANNER_SAMPLE_PROMPTS[0].value,
  language: PLANNER_SAMPLE_PROMPTS[0].language,
};
