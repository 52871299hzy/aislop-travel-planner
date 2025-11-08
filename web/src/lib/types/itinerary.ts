export type PlannerLanguage = "zh" | "en";

export type PlannerFormState = {
  prompt: string;
  language: PlannerLanguage;
};

export type ItineraryItem = {
  time?: string;
  title: string;
  description?: string;
  location?: string;
  coordinates?: [number, number];
};

export type ItineraryDay = {
  day: number;
  theme: string;
  summary: string;
  items?: ItineraryItem[];
};

export type ItineraryBudget = {
  currency?: string;
  totalEstimate?: number;
  lodging?: number;
  dining?: number;
  transport?: number;
  activities?: number;
  miscellaneous?: number;
};

export type ItineraryResponse = {
  title: string;
  travelerSummary: string;
  days: ItineraryDay[];
  budget?: ItineraryBudget;
  provider: string;
  raw?: unknown;
};
