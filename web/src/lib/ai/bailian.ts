import { serverEnv } from "@/lib/env";
import type {
  PromptTripRequest,
  StructuredTripRequest,
  TripRequest,
} from "@/lib/schemas/trip";
import type { ItineraryResponse } from "@/lib/types/itinerary";

const BAILIAN_ENDPOINT =
  "https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation";

type ItineraryItem = {
  time?: string;
  title: string;
  description?: string;
  location?: string;
  costEstimate?: number;
  bookingNotes?: string;
  coordinates?: [number, number];
};

type ItineraryDay = {
  day: number;
  theme: string;
  summary: string;
  items: ItineraryItem[];
};

type BudgetBreakdown = {
  currency: string;
  totalEstimate?: number;
  lodging?: number;
  dining?: number;
  transport?: number;
  activities?: number;
  miscellaneous?: number;
};

type GeneratedItinerary = {
  title: string;
  travelerSummary: string;
  days: ItineraryDay[];
  budget: BudgetBreakdown;
  provider: "aliyun-bailian" | "mock";
  raw?: unknown;
};

type NormalizedTripRequest = StructuredTripRequest & {
  sourcePrompt?: string;
};

type ParsedItinerary = Omit<GeneratedItinerary, "provider"> & {
  provider?: GeneratedItinerary["provider"];
};

type AssistantResponse = {
  answer: string;
  provider: GeneratedItinerary["provider"];
};

const DEFAULT_DURATION_DAYS = 5;
const DEFAULT_BUDGET_AMOUNT = 8000;
const DEFAULT_CURRENCY = "CNY";

const POSSIBLE_ITINERARY_KEYS = [
  "itinerary",
  "plan",
  "journey",
  "travelPlan",
  "trip",
  "schedule",
  "result",
  "data",
  "response",
];

const POSSIBLE_DAY_COLLECTION_KEYS = [
  "days",
  "itinerary",
  "dailyPlan",
  "dailyPlans",
  "schedule",
  "agenda",
  "plan",
  "routes",
];

function sanitizeJsonString(value: string): string {
  const trimmed = value.trim().replace(/^\uFEFF/, "");
  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  if (withoutFence.startsWith("{") || withoutFence.startsWith("[")) {
    return withoutFence;
  }

  const firstBrace = withoutFence.indexOf("{");
  const lastBrace = withoutFence.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return withoutFence.slice(firstBrace, lastBrace + 1);
  }

  const firstBracket = withoutFence.indexOf("[");
  const lastBracket = withoutFence.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    return withoutFence.slice(firstBracket, lastBracket + 1);
  }

  return withoutFence;
}

function tryParseJsonString(value: string): Record<string, unknown> | null {
  const sanitized = sanitizeJsonString(value);
  if (!sanitized) {
    return null;
  }

  try {
    const parsed = JSON.parse(sanitized);
    if (Array.isArray(parsed)) {
      return { days: parsed };
    }
    if (parsed && typeof parsed === "object") {
      return parsed as Record<string, unknown>;
    }
  } catch {}

  return null;
}

function unwrapProviderPayload(
  raw: unknown,
  seen: WeakSet<object> = new WeakSet()
): Record<string, unknown> | null {
  if (raw == null) {
    return null;
  }

  if (typeof raw === "string") {
    return tryParseJsonString(raw);
  }

  if (Array.isArray(raw)) {
    for (const entry of raw) {
      const parsed = unwrapProviderPayload(entry, seen);
      if (parsed) {
        return parsed;
      }
    }
    return null;
  }

  if (typeof raw !== "object") {
    return null;
  }

  if (seen.has(raw as object)) {
    return null;
  }
  seen.add(raw as object);

  const record = raw as Record<string, unknown>;

  if (Array.isArray(record.days) || typeof record.title === "string") {
    return record;
  }

  const message = record.message;
  if (message && typeof message === "object") {
    const parsed = unwrapProviderPayload(message, seen);
    if (parsed) {
      return parsed;
    }
  }

  const content = record.content;
  if (typeof content === "string") {
    const parsed = tryParseJsonString(content);
    if (parsed) {
      return parsed;
    }
  } else if (content && typeof content === "object") {
    const parsed = unwrapProviderPayload(content, seen);
    if (parsed) {
      return parsed;
    }
  }

  const text = record.text ?? record.output_text;
  if (typeof text === "string") {
    const parsed = tryParseJsonString(text);
    if (parsed) {
      return parsed;
    }
  }

  if (Array.isArray(record.choices)) {
    for (const choice of record.choices) {
      const parsed = unwrapProviderPayload(choice, seen);
      if (parsed) {
        return parsed;
      }
    }
  }

  for (const key of POSSIBLE_ITINERARY_KEYS) {
    if (key in record) {
      const nested = unwrapProviderPayload(record[key], seen);
      if (nested) {
        return nested;
      }
    }
  }

  return null;
}

function extractDayCollection(data: Record<string, unknown>): unknown[] {
  if (Array.isArray(data.days)) {
    return data.days;
  }

  for (const key of POSSIBLE_DAY_COLLECTION_KEYS) {
    const candidate = data[key];
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }

  return [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function coerceNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const trimmed = value.trim().replace(/[,￥¥€£$]/g, "");
    const parsed = Number.parseFloat(trimmed);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return undefined;
}

function coerceString(
  record: Record<string, unknown>,
  keys: string[],
  fallback?: string
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) {
      return value.trim();
    }
  }
  return fallback;
}

function coerceItemsCollection(record: Record<string, unknown>): unknown[] {
  const candidates = [
    record.items,
    record.activities,
    record.events,
    record.plan,
    record.schedule,
    record.entries,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }

  return [];
}

function coerceCoordinatePair(value: unknown): [number, number] | undefined {
  if (!value) return undefined;

  if (Array.isArray(value) && value.length >= 2) {
    const lon = coerceNumber(value[0]);
    const lat = coerceNumber(value[1]);
    if (typeof lon === "number" && typeof lat === "number") {
      if (Math.abs(lon) <= 90 && Math.abs(lat) > 90) {
        return [lat, lon];
      }
      if (Math.abs(lat) <= 90 && Math.abs(lon) > 90) {
        return [lon, lat];
      }
      if (Math.abs(lon) <= 90 && Math.abs(lat) <= 90) {
        return [lat, lon];
      }
      return [lon, lat];
    }
  }

  if (isRecord(value)) {
    const nestedKeys = [
      "coordinates",
      "coords",
      "coord",
      "position",
      "point",
      "center",
      "geo",
      "value",
    ];
    for (const key of nestedKeys) {
      if (key in value) {
        const match = coerceCoordinatePair(value[key]);
        if (match) {
          return match;
        }
      }
    }

    const lon =
      coerceNumber(
        value.longitude ?? value.lng ?? value.lon ?? value.long ?? value.x
      );
    const lat =
      coerceNumber(
        value.latitude ?? value.lat ?? value.lati ?? value.y
      );
    if (typeof lon === "number" && typeof lat === "number") {
      return [lon, lat];
    }
  }

  return undefined;
}

function extractCoordinatesFromItem(record: Record<string, unknown>): [number, number] | undefined {
  const direct = coerceCoordinatePair(
    record.coordinates ??
      record.coords ??
      record.coord ??
      record.position ??
      record.point ??
      record.center ??
      record.geo ??
      record.latLng ??
      record.lngLat
  );
  if (direct) {
    return direct;
  }

  const lon =
    coerceNumber(record.longitude ?? record.lng ?? record.lon ?? record.long ?? record.x);
  const lat =
    coerceNumber(record.latitude ?? record.lat ?? record.lati ?? record.y);
  if (typeof lon === "number" && typeof lat === "number") {
    return [lon, lat];
  }

  const locationValue =
    record.location ?? record.place ?? record.address ?? record.venue;
  if (locationValue) {
    const fromLocation = coerceCoordinatePair(locationValue);
    if (fromLocation) {
      return fromLocation;
    }
    if (isRecord(locationValue)) {
      const nested = extractCoordinatesFromItem(locationValue);
      if (nested) {
        return nested;
      }
    }
  }

  return undefined;
}

function extractBudgetRecord(data: Record<string, unknown>): Record<string, unknown> {
  const candidates = [
    data.budget,
    data.cost,
    data.costs,
    data.budgetBreakdown,
    data.expenses,
    data.financials,
  ];

  for (const candidate of candidates) {
    if (isRecord(candidate)) {
      return candidate;
    }
  }

  return {};
}

function resolveItineraryRoot(
  data: Record<string, unknown>,
  seen: WeakSet<object> = new WeakSet()
): Record<string, unknown> {
  if (seen.has(data)) {
    return data;
  }
  seen.add(data);

  if (Array.isArray(data.days)) {
    return data;
  }

  for (const key of POSSIBLE_ITINERARY_KEYS) {
    const candidate = data[key];
    if (isRecord(candidate)) {
      const resolved = resolveItineraryRoot(candidate, seen);
      if (resolved !== candidate || Array.isArray(resolved.days)) {
        return resolved;
      }
    }
  }

  return data;
}

export async function generateItinerary(
  tripInput: TripRequest
): Promise<GeneratedItinerary> {
  const trip = normalizeTripInput(tripInput);

  if (!serverEnv.ALIYUN_BAILIAN_API_KEY) {
    const fallback = createFallbackItinerary(trip, "Missing Aliyun Bailian API key");
    return { ...fallback, provider: fallback.provider ?? "mock" };
  }

  const payload = {
    model: serverEnv.ALIYUN_BAILIAN_MODEL ?? "qwen-plus",
    input: {
      messages: [
        {
          role: "system",
          content:
            "You are Atlas, an elite travel planning assistant. Speak in the user's language and return valid JSON only.",
        },
        {
          role: "user",
          content: buildPrompt(trip),
        },
      ],
    },
    parameters: {
      result_format: "json",
      max_output_tokens: 1800,
      temperature: 0.7,
    },
  };

  const response = await fetch(BAILIAN_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serverEnv.ALIYUN_BAILIAN_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorText = await response.text();
    const fallback = createFallbackItinerary(trip, errorText || "Aliyun Bailian error");
    return { ...fallback, provider: fallback.provider ?? "mock" };
  }

  const result = await response.json();
  const rawOutput =
    result?.output?.text ?? result?.output_text ?? result?.output ?? result;

  const itinerary = parseItinerary(rawOutput, trip);

  return {
    ...itinerary,
    provider: itinerary.provider ?? "aliyun-bailian",
    raw: rawOutput,
  };
}

async function askTripAssistant(
  itinerary: ItineraryResponse,
  question: string,
  language: "zh" | "en" = "zh"
): Promise<AssistantResponse> {
  const trimmedQuestion = question.trim();
  if (!trimmedQuestion) {
    return {
      answer:
        language === "en"
          ? "Please share what you would like to know about this trip."
          : "请告诉我你想了解的行程细节。",
      provider: "mock",
    };
  }

  if (!serverEnv.ALIYUN_BAILIAN_API_KEY) {
    return {
      answer:
        language === "en"
          ? "The travel assistant is unavailable because the AI service is not configured."
          : "由于尚未配置 AI 服务，旅行助手暂不可用。",
      provider: "mock",
    };
  }

  const prompt = buildAssistantPrompt(itinerary, trimmedQuestion, language);

  const payload = {
    model: serverEnv.ALIYUN_BAILIAN_MODEL ?? "qwen-plus",
    input: {
      messages: [
        {
          role: "system",
          content:
            language === "en"
              ? "You are Atlas, an expert travel assistant. Provide concise, actionable answers that reference the itinerary details when relevant."
              : "你是 Atlas 智能旅行助手。请结合行程信息，用简洁且可执行的建议回答用户的问题。",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    },
    parameters: {
      max_output_tokens: 600,
      temperature: 0.6,
    },
  };

  const response = await fetch(BAILIAN_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serverEnv.ALIYUN_BAILIAN_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const text = await response.text();
    return {
      answer:
        language === "en"
          ? `Assistant response failed (${text || "unknown error"}). Please try again shortly.`
          : `助手暂时无法回答（${text || "未知错误"}），请稍后再试。`,
      provider: "mock",
    };
  }

  const json = (await response.json()) as {
    output?: { text?: string };
    output_text?: string;
  };

  const assistantText =
    typeof json?.output?.text === "string"
      ? json.output.text
      : typeof json?.output_text === "string"
      ? json.output_text
      : null;

  if (!assistantText) {
    return {
      answer:
        language === "en"
          ? "I couldn't generate a helpful reply. Please rephrase your question."
          : "暂时无法生成有效回答，请换个方式提问。",
      provider: "mock",
    };
  }

  return {
    answer: assistantText.trim(),
    provider: "aliyun-bailian",
  };
}

export type {
  BudgetBreakdown,
  GeneratedItinerary,
  ItineraryDay,
  ItineraryItem,
  AssistantResponse,
};

export { askTripAssistant };

function buildPrompt(trip: NormalizedTripRequest) {
  const duration = resolveDuration(trip);
  const currency = trip.budget.currency ?? DEFAULT_CURRENCY;
  const amount = trip.budget.amount ?? DEFAULT_BUDGET_AMOUNT;
  const interests = trip.preferences.keywords.join(", ");
  const pace = trip.preferences.pace ?? "balanced";
  const notes = trip.preferences.notes ?? "";
  const languagePref = trip.language === "en" ? "English" : "Chinese";
  const promptContext = trip.sourcePrompt
    ? `Natural language request:\n"""${trip.sourcePrompt}"""\nPlease infer destination, timing, budget, traveler composition, and interests from the request when missing.\n`
    : "";
  const childrenSuffix =
    trip.travelers.children && trip.travelers.children > 0
      ? `, ${trip.travelers.children} child(ren)`
      : "";
  const travelPartyLine = `Travel party: ${trip.travelers.adults} adult(s)${childrenSuffix}.`;
  const specialNotesLine = `Special notes: ${
    notes || (trip.sourcePrompt ? "Derived from the natural language request" : "None")
  }.`;

  return `${promptContext}Create a ${duration}-day travel itinerary for ${trip.destination}.
${travelPartyLine}
Budget: ${amount} ${currency} total.
Interests: ${interests || "general sightseeing"}.
Preferred pace: ${pace}.
${specialNotesLine}
Each itinerary item must include a precise \`location\` string with street-level address (city, district, street, and number) so it can be geocoded in Gaode Maps. Do not guess or include latitude/longitude coordinates—provide textual addresses only.
Respond strictly in ${languagePref} JSON with the following structure:
{
  "title": string,
  "travelerSummary": string,
  "days": [
    {
      "day": number,
      "theme": string,
      "summary": string,
      "items": [
        {
          "time": string,
          "title": string,
          "description": string,
          "location": string,
          "costEstimate": number,
          "bookingNotes": string
        }
      ]
    }
  ],
  "budget": {
    "currency": string,
    "totalEstimate": number,
    "lodging": number,
    "dining": number,
    "transport": number,
    "activities": number,
    "miscellaneous": number
  }
}`;
}

function parseItinerary(
  raw: unknown,
  trip: NormalizedTripRequest
): ParsedItinerary {
  if (typeof raw === "string") {
    const parsed = tryParseJsonString(raw);
    if (parsed) {
      return normalizeItinerary(parsed, trip);
    }
    return createFallbackItinerary(trip, "Failed to parse JSON");
  }

  if (raw && typeof raw === "object") {
    const parsed = unwrapProviderPayload(raw);
    if (parsed) {
      return normalizeItinerary(parsed, trip);
    }
    if (!Array.isArray(raw)) {
      return normalizeItinerary(raw as Record<string, unknown>, trip);
    }
    const arrayParsed = unwrapProviderPayload({ days: raw });
    if (arrayParsed) {
      return normalizeItinerary(arrayParsed, trip);
    }
  }

  return createFallbackItinerary(trip, "Unrecognized Bailian response");
}

function normalizeItinerary(
  data: Record<string, unknown>,
  trip: NormalizedTripRequest
): ParsedItinerary {
  const root = resolveItineraryRoot(data);

  const title =
    typeof root.title === "string"
      ? root.title
      : typeof root.name === "string"
      ? root.name
      : `${trip.destination} Escape`;
  const travelerSummary =
    typeof root.travelerSummary === "string"
      ? root.travelerSummary
      : typeof root.summary === "string"
      ? root.summary
      : `A ${resolveDuration(trip)}-day journey to ${trip.destination}.`;

  const daysRaw = extractDayCollection(root);

  const days = daysRaw.reduce<ItineraryDay[]>((accumulator, entry, index) => {
    if (!isRecord(entry)) {
      return accumulator;
    }

    const record = entry;
    const itemsRaw = coerceItemsCollection(record);

    const items = itemsRaw.reduce<ItineraryItem[]>((itemsAcc, item) => {
      if (!isRecord(item)) {
        return itemsAcc;
      }
      const itemRecord = item;
      const itemTitle =
        coerceString(itemRecord, ["title", "name", "headline", "activity", "label"])
          ?? "Experience";
      const itemDescription = coerceString(itemRecord, [
        "description",
        "details",
        "summary",
        "note",
        "insight",
      ]);
      const itemTime = coerceString(itemRecord, ["time", "timeOfDay", "slot", "when"]);
      const itemLocation = coerceString(itemRecord, ["location", "place", "address", "venue"]);
      const itemCost = coerceNumber(
        itemRecord.costEstimate ??
          itemRecord.cost ??
          itemRecord.price ??
          itemRecord.budget
      );
      const itemNotes = coerceString(itemRecord, ["bookingNotes", "notes", "remarks"]);
      const itemCoordinates = extractCoordinatesFromItem(itemRecord);

      const normalizedItem: ItineraryItem = {
        time: itemTime,
        title: itemTitle,
        description: itemDescription,
        location: itemLocation,
        costEstimate: itemCost,
        bookingNotes: itemNotes,
      };

      if (itemCoordinates) {
        normalizedItem.coordinates = itemCoordinates;
      }

      itemsAcc.push(normalizedItem);
      return itemsAcc;
    }, []);

    accumulator.push({
      day:
        coerceNumber(
          record.day ?? record.dayNumber ?? record.dayIndex ?? record.index
        ) ?? index + 1,
      theme:
        coerceString(record, ["theme", "title", "focus", "headline", "name"]) ??
        "Discover",
      summary:
        coerceString(record, ["summary", "description", "overview", "details"]) ??
        `Highlights for day ${index + 1}.`,
      items,
    });

    return accumulator;
  }, []);

  const budgetSource = extractBudgetRecord(root);

  const budget: BudgetBreakdown = {
    currency:
      coerceString(budgetSource, ["currency", "unit", "currencyCode"]) ??
      trip.budget.currency ??
      DEFAULT_CURRENCY,
    totalEstimate:
      coerceNumber(
        budgetSource.totalEstimate ??
          budgetSource.total ??
          budgetSource.estimate ??
          budgetSource.amount ??
          budgetSource.budget
      ) ?? trip.budget.amount,
    lodging: coerceNumber(budgetSource.lodging ?? budgetSource.hotel ?? budgetSource.lodgingCost),
    dining: coerceNumber(budgetSource.dining ?? budgetSource.food ?? budgetSource.meals),
    transport: coerceNumber(budgetSource.transport ?? budgetSource.transit ?? budgetSource.transportation),
    activities: coerceNumber(budgetSource.activities ?? budgetSource.entertainment ?? budgetSource.experiences),
    miscellaneous:
      coerceNumber(
        budgetSource.miscellaneous ??
          budgetSource.other ??
          budgetSource.buffer
      ),
  };

  const normalizedDays = days.length > 0 ? days : createTemplateDays(trip);

  return {
    title,
    travelerSummary,
    days: normalizedDays,
    budget,
  };
}

function createFallbackItinerary(
  trip: NormalizedTripRequest,
  reason: string
): ParsedItinerary {
  return {
    title: `${trip.destination} preview itinerary`,
    travelerSummary:
      trip.sourcePrompt
        ? "Our AI is warming up. Here’s a smart starter plan while we process live results."
        : "Live itinerary generation will appear here once the Aliyun Bailian integration is finalized.",
    days: createTemplateDays(trip),
    budget: {
      currency: trip.budget.currency ?? DEFAULT_CURRENCY,
      totalEstimate: trip.budget.amount ?? DEFAULT_BUDGET_AMOUNT,
      lodging: undefined,
      dining: undefined,
      transport: undefined,
      activities: undefined,
      miscellaneous: undefined,
    },
    provider: "mock",
    raw: { reason },
  };
}

function normalizeTripInput(trip: TripRequest): NormalizedTripRequest {
  if (isPromptTripRequest(trip)) {
    const destination =
      guessDestinationFromPrompt(trip.prompt) ?? "your requested destination";
    const durationDays = guessDurationFromPrompt(trip.prompt);
    const { amount, currency } = guessBudgetFromPrompt(trip.prompt);
    const travelers = guessTravelersFromPrompt(trip.prompt);
    const keywords = extractKeywordsFromPrompt(trip.prompt);

    return {
      destination,
      startDate: undefined,
      endDate: undefined,
      durationDays,
      budget: {
        amount,
        currency,
      },
      travelers,
      preferences: {
        keywords,
        notes: trip.prompt,
      },
      language: trip.language,
      sourcePrompt: trip.prompt,
    };
  }

  return {
    ...trip,
    budget: {
      ...trip.budget,
    },
    travelers: {
      ...trip.travelers,
    },
    preferences: {
      keywords: [...(trip.preferences.keywords ?? [])],
      pace: trip.preferences.pace,
      notes: trip.preferences.notes,
    },
  };
}

function resolveDuration(trip: NormalizedTripRequest): number {
  if (trip.durationDays && trip.durationDays > 0) {
    return trip.durationDays;
  }

  if (trip.startDate && trip.endDate) {
    const start = new Date(trip.startDate);
    const end = new Date(trip.endDate);
    if (!Number.isNaN(start.valueOf()) && !Number.isNaN(end.valueOf())) {
      const diff = Math.ceil(
        (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diff > 0) {
        return diff;
      }
    }
  }

  return DEFAULT_DURATION_DAYS;
}

function createTemplateDays(trip: NormalizedTripRequest): ItineraryDay[] {
  const length = Math.max(3, resolveDuration(trip));

  return Array.from({ length }).map((_, index) => ({
    day: index + 1,
    theme: index === 0 ? "Arrival" : "Discovery",
    summary:
      index === 0
        ? `Arrive in ${trip.destination}, settle into accommodations, and explore nearby highlights.`
        : `Curated experiences across ${trip.destination} tailored to the stated interests.`,
    items: [
      {
        time: "Morning",
        title: "Guided exploration",
        description:
          "Our AI concierge will populate this slot with cultural experiences once the integration is complete.",
      },
      {
        time: "Afternoon",
        title: "Local tastes",
        description:
          "Sample regional cuisine with recommendations adapted to dietary preferences and budget.",
      },
      {
        time: "Evening",
        title: "Relax & reflect",
        description:
          "Wind down with a family-friendly activity; voice commands remain available for on-the-fly changes.",
      },
    ],
  }));
}

function buildAssistantPrompt(
  itinerary: ItineraryResponse,
  question: string,
  language: "zh" | "en"
): string {
  const lines: string[] = [];
  const isEnglish = language === "en";

  const titleLabel = isEnglish ? "Trip title" : "行程名称";
  const summaryLabel = isEnglish ? "Summary" : "行程概览";
  const dayLabel = isEnglish ? "Day" : "第";
  const questionLabel = isEnglish ? "Traveler question" : "旅客提问";
  const answerInstruction = isEnglish
    ? "Answer in English with concise, actionable guidance."
    : "请用中文回答，给出简洁且可执行的建议。";

  if (itinerary.title) {
    lines.push(`${titleLabel}: ${itinerary.title}`);
  }

  if (itinerary.travelerSummary) {
    lines.push(`${summaryLabel}: ${itinerary.travelerSummary}`);
  }

  const days = Array.isArray(itinerary.days) ? itinerary.days : [];
  days.slice(0, 6).forEach((day, index) => {
    const displayNumber = typeof day.day === "number" ? day.day : index + 1;
    const theme = day.theme ?? (isEnglish ? "Highlights" : "主题");
    const prefix = isEnglish ? `Day ${displayNumber}` : `${dayLabel}${displayNumber}天`;
    const items = Array.isArray(day.items) ? day.items : [];
    const itemLines = items
      .slice(0, 4)
      .map((item) => {
        const time = item.time ? `${item.time} ` : "";
        const core = item.title ?? (isEnglish ? "Activity" : "活动");
        const location = item.location ? ` @ ${item.location}` : "";
        return `- ${time}${core}${location}`;
      })
      .join("\n");

    const block = [`${prefix} · ${theme}`, day.summary ?? "", itemLines]
      .filter((segment) => segment && segment.trim().length > 0)
      .join("\n");
    if (block) {
      lines.push(block);
    }
  });

  lines.push(`${questionLabel}: ${question}`);
  lines.push(answerInstruction);

  return lines.join("\n\n");
}

function isPromptTripRequest(trip: TripRequest): trip is PromptTripRequest {
  return (trip as PromptTripRequest).prompt !== undefined;
}

function guessDurationFromPrompt(prompt: string): number | undefined {
  const dayMatch = prompt.match(/(\d{1,2})\s*(?:天|日|晚|days?|nights?)/i);
  if (dayMatch) {
    const value = Number.parseInt(dayMatch[1], 10);
    if (Number.isFinite(value) && value > 0) {
      return Math.min(value, 30);
    }
  }

  if (/周末|weekend/i.test(prompt)) {
    return 2;
  }

  const weekMatch = prompt.match(/(\d{1,2})\s*(?:周|weeks?)/i);
  if (weekMatch) {
    const value = Number.parseInt(weekMatch[1], 10);
    if (Number.isFinite(value) && value > 0) {
      return Math.min(value * 7, 30);
    }
  }

  return undefined;
}

function guessBudgetFromPrompt(prompt: string): {
  amount?: number;
  currency?: string;
} {
  const normalized = prompt.replace(/,/g, "");

  const currencyCodes = [
    "USD",
    "CNY",
    "RMB",
    "JPY",
    "EUR",
    "GBP",
    "HKD",
    "SGD",
    "AUD",
    "CAD",
  ];

  const currencyMap: Record<string, string> = {
    usd: "USD",
    dollar: "USD",
    dollars: "USD",
    美元: "USD",
    "$": "USD",
    cny: "CNY",
    rmb: "CNY",
    元: "CNY",
    人民币: "CNY",
    "￥": "CNY",
    jpy: "JPY",
    日元: "JPY",
    "¥": "JPY",
    eur: "EUR",
    欧元: "EUR",
    "€": "EUR",
    gbp: "GBP",
    英镑: "GBP",
    "£": "GBP",
    hkd: "HKD",
    港币: "HKD",
    sgd: "SGD",
    新币: "SGD",
    aud: "AUD",
    澳元: "AUD",
    cad: "CAD",
    加元: "CAD",
  };

  const codeRegex = new RegExp(`(${currencyCodes.join("|")})\\s*(\\d{3,})`, "i");
  const reverseRegex = new RegExp(`(\\d{3,})\\s*(${currencyCodes.join("|")})`, "i");

  const symbolRegex = /(?:(USD|CNY|RMB|JPY|EUR|GBP|HKD|SGD|AUD|CAD)|([$¥￥€£]))\s*(\d{3,})/i;
  const reverseSymbolRegex = /(\d{3,})\s*(USD|CNY|RMB|JPY|EUR|GBP|HKD|SGD|AUD|CAD|美元|元|人民币|日元|欧元|英镑|港币|新币|澳元|加元|[$¥￥€£])/i;

  const matches =
    normalized.match(codeRegex) ||
    normalized.match(reverseRegex) ||
    normalized.match(symbolRegex) ||
    normalized.match(reverseSymbolRegex);

  if (matches) {
    const amountIndex = matches.findIndex((value) => value && /\d{3,}/.test(value));
    const currencyIndex = matches.findIndex((value, index) => index !== amountIndex && !!value);

    const amountString = amountIndex > -1 ? matches[amountIndex] : undefined;
    const currencyToken = currencyIndex > -1 ? matches[currencyIndex] : undefined;

    const amount = amountString ? Number.parseInt(amountString, 10) : undefined;

    let currency: string | undefined;
    if (currencyToken) {
      const token = currencyToken.trim();
      const mapped = currencyMap[token.toLowerCase() as keyof typeof currencyMap];
      if (mapped) {
        currency = mapped;
      } else if (currencyCodes.includes(token.toUpperCase())) {
        currency = token.toUpperCase();
      } else if (["¥", "￥"].includes(token)) {
        currency = /日本|Japan|东京|大阪|京都|沖縄|札幌/i.test(prompt) ? "JPY" : "CNY";
      }
    }

    return {
      amount,
      currency,
    };
  }

  return {};
}

function guessTravelersFromPrompt(prompt: string): {
  adults: number;
  children: number;
} {
  let adults = 2;
  let children = 0;

  const adultMatch = prompt.match(/(\d{1,2})\s*(?:adult|adults|大人|成人|位成人)/i);
  if (adultMatch) {
    const parsed = Number.parseInt(adultMatch[1], 10);
    if (Number.isFinite(parsed) && parsed > 0 && parsed <= 10) {
      adults = parsed;
    }
  } else if (/solo|单人|一个人/i.test(prompt)) {
    adults = 1;
  }

  const childMatch = prompt.match(/(\d{1,2})\s*(?:kid|kids|child|children|小孩|孩子|位小朋友)/i);
  if (childMatch) {
    const parsed = Number.parseInt(childMatch[1], 10);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 8) {
      children = parsed;
    }
  } else if (/亲子|带孩子|family|kids/i.test(prompt)) {
    children = 1;
  }

  return {
    adults,
    children,
  };
}

function guessDestinationFromPrompt(prompt: string): string | undefined {
  const zhMatch = prompt.match(/[去到]([\u4e00-\u9fa5]{2,8})/);
  if (zhMatch) {
    return zhMatch[1].trim();
  }

  const enMatch = prompt.match(/\bto\s+([A-Z][A-Za-z\s]{2,40})/);
  if (enMatch) {
    return enMatch[1].trim();
  }

  const inMatch = prompt.match(/\bin\s+([A-Z][A-Za-z\s]{2,40})/);
  if (inMatch) {
    return inMatch[1].trim();
  }

  const localeMatch = prompt.match(/([\u4e00-\u9fa5]{2,8})(?:之旅|旅行|行程)/);
  if (localeMatch) {
    return localeMatch[1].trim();
  }

  return undefined;
}

function extractKeywordsFromPrompt(prompt: string): string[] {
  const patterns: Array<{ test: RegExp; keyword: string }> = [
    { test: /亲子|family|带孩子|kids|child/i, keyword: "亲子" },
    { test: /美食|food|餐厅|吃/i, keyword: "美食" },
    { test: /文化|museum|历史|culture/i, keyword: "文化" },
    { test: /自然|outdoor|hiking|nature/i, keyword: "自然" },
    { test: /冒险|adventure|极限/i, keyword: "冒险" },
    { test: /休闲|relax|spa|放松/i, keyword: "放松" },
    { test: /奢华|luxury|五星/i, keyword: "奢华" },
    { test: /购物|shopping/i, keyword: "购物" },
  ];

  const found = patterns
    .filter(({ test }) => test.test(prompt))
    .map(({ keyword }) => keyword);

  return Array.from(new Set(found)).slice(0, 10);
}
