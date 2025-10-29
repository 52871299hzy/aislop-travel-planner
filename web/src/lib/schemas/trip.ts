import { z } from "zod";

const structuredTripSchema = z
  .object({
    destination: z.string().min(2, "Destination is required"),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    durationDays: z.number().int().min(1).max(30).optional(),
    budget: z
      .object({
        amount: z.number().nonnegative().optional(),
        currency: z.string().length(3).optional(),
      })
      .default({}),
    travelers: z
      .object({
        adults: z.number().int().min(1).max(10).default(1),
        children: z.number().int().min(0).max(8).default(0),
      })
      .default({ adults: 1, children: 0 }),
    preferences: z
      .object({
        keywords: z.array(z.string()).max(10).default([]),
        pace: z.enum(["relaxed", "balanced", "adventurous"]).optional(),
        notes: z.string().max(700).optional(),
      })
      .default({ keywords: [] }),
    language: z.enum(["zh", "en"]).default("zh"),
  })
  .refine(
    (data) => {
      if (data.durationDays) {
        return true;
      }
      if (data.startDate && data.endDate) {
        return new Date(data.endDate) >= new Date(data.startDate);
      }
      return true;
    },
    {
      message: "End date must be after start date",
      path: ["endDate"],
    }
  );

const promptTripSchema = z.object({
  prompt: z.string().min(10, "Provide at least a sentence describing the trip"),
  language: z.enum(["zh", "en"]).default("zh"),
});

export const tripRequestSchema = z.union([structuredTripSchema, promptTripSchema]);

export type StructuredTripRequest = z.infer<typeof structuredTripSchema>;
export type PromptTripRequest = z.infer<typeof promptTripSchema>;
export type TripRequest = StructuredTripRequest | PromptTripRequest;
