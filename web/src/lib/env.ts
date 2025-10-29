import { z } from "zod";

function normalizeEnvValue(value: string | undefined) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

const clientSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url({
      message: "NEXT_PUBLIC_SUPABASE_URL must be a valid URL",
    })
    .optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string()
    .min(1, {
      message: "NEXT_PUBLIC_SUPABASE_ANON_KEY is required",
    })
    .optional(),
  NEXT_PUBLIC_GAODE_MAP_KEY: z
    .string()
    .min(1, {
      message: "NEXT_PUBLIC_GAODE_MAP_KEY is required",
    })
    .optional(),
  NEXT_PUBLIC_GAODE_MAP_JSCODE: z.string().optional(),
});

const serverSchema = z
  .object({
    SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
    IFLYTEK_APP_ID: z.string().optional(),
    IFLYTEK_API_KEY: z.string().optional(),
    IFLYTEK_API_SECRET: z.string().optional(),
    ALIYUN_BAILIAN_API_KEY: z.string().optional(),
    ALIYUN_BAILIAN_MODEL: z.string().optional(),
    POSTHOG_API_KEY: z.string().optional(),
    SENTRY_DSN: z.string().optional(),
  })
  .transform((env) => ({
    ...env,
    ALIYUN_BAILIAN_MODEL: env.ALIYUN_BAILIAN_MODEL ?? "qwen-plus",
  }));

function parseEnv() {
  const clientResult = clientSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: normalizeEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    NEXT_PUBLIC_GAODE_MAP_KEY: normalizeEnvValue(process.env.NEXT_PUBLIC_GAODE_MAP_KEY),
    NEXT_PUBLIC_GAODE_MAP_JSCODE: normalizeEnvValue(process.env.NEXT_PUBLIC_GAODE_MAP_JSCODE),
  });

  if (!clientResult.success) {
    const message = clientResult.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid client environment variables: ${message}`);
  }

  const missingClientVariables = [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_GAODE_MAP_KEY",
  ].filter((key) => !clientResult.data[key as keyof typeof clientResult.data]);

  if (missingClientVariables.length > 0) {
    console.warn(
      `[env] Optional client variables missing: ${missingClientVariables.join(", ")}. Some client features may be disabled until these are provided.`
    );
  }

  const serverResult = serverSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    IFLYTEK_APP_ID: process.env.IFLYTEK_APP_ID,
    IFLYTEK_API_KEY: process.env.IFLYTEK_API_KEY,
    IFLYTEK_API_SECRET: process.env.IFLYTEK_API_SECRET,
    ALIYUN_BAILIAN_API_KEY: process.env.ALIYUN_BAILIAN_API_KEY,
    ALIYUN_BAILIAN_MODEL: process.env.ALIYUN_BAILIAN_MODEL,
    POSTHOG_API_KEY: process.env.POSTHOG_API_KEY,
    SENTRY_DSN: process.env.SENTRY_DSN,
  });

  if (!serverResult.success) {
    const message = serverResult.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid server environment variables: ${message}`);
  }

  return {
    clientEnv: clientResult.data,
    serverEnv: serverResult.data,
  };
}

const { clientEnv, serverEnv } = parseEnv();

export { clientEnv, serverEnv };