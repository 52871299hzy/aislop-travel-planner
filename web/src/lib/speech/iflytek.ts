import crypto from "node:crypto";

import { serverEnv } from "@/lib/env";

export type TranscriptionStatus =
  | "success"
  | "missing-credentials"
  | "error";

export interface TranscriptionResult {
  status: TranscriptionStatus;
  transcript: string;
  confidence?: number;
  message?: string;
  metadata?: Record<string, unknown>;
}

export interface TranscriptionOptions {
  language?: "cn" | "en";
  format?: "pcm" | "wav" | "mp3";
}

const IFLYTEK_ENDPOINT = "https://iat-api.xfyun.cn/v2/iat";

export async function transcribeWithIFlytek(
  audio: ArrayBuffer,
  options: TranscriptionOptions = {}
): Promise<TranscriptionResult> {
  const { IFLYTEK_APP_ID, IFLYTEK_API_KEY, IFLYTEK_API_SECRET } = serverEnv;

  if (!IFLYTEK_APP_ID || !IFLYTEK_API_KEY || !IFLYTEK_API_SECRET) {
    return {
      status: "missing-credentials",
      transcript: "",
      message: "IFlytek credentials are not configured.",
    };
  }

  try {
    const audioBuffer = Buffer.from(audio);
    const base64Audio = audioBuffer.toString("base64");

    const requestBody = {
      common: {
        app_id: IFLYTEK_APP_ID,
      },
      business: {
        aue: options.format ?? "raw",
        auf: "audio/L16;rate=16000",
        vcn: "xiaoyan",
        language: options.language ?? "cn",
      },
      data: {
        status: 2,
        format: options.format ?? "pcm",
        encoding: "base64",
        audio: base64Audio,
      },
    };

    const bodyString = JSON.stringify(requestBody);

    const date = new Date().toUTCString();
    const signatureOrigin = `host: iat-api.xfyun.cn\ndate: ${date}\nPOST /v2/iat HTTP/1.1`;
    const signatureSha = crypto
      .createHmac("sha256", IFLYTEK_API_SECRET)
      .update(signatureOrigin)
      .digest("base64");

    const authorizationOrigin = `api_key="${IFLYTEK_API_KEY}", algorithm="hmac-sha256", headers="host date request-line", signature="${signatureSha}"`;
    const authorization = Buffer.from(authorizationOrigin).toString("base64");

    const response = await fetch(IFLYTEK_ENDPOINT, {
      method: "POST",
      headers: {
        Accept: "application/json,version=1.0",
        "Content-Type": "application/json",
        Host: "iat-api.xfyun.cn",
        Date: date,
        Authorization: authorization,
      },
      body: bodyString,
    });

    if (!response.ok) {
      const text = await response.text();
      return {
        status: "error",
        transcript: "",
        message: text || "IFlytek transcription failed",
      };
    }

    const json = (await response.json()) as Record<string, unknown>;

    const data = json.data as Record<string, unknown> | undefined;
    const result = data?.result as { ws?: Array<{ cw?: Array<{ w: string }> }> } | undefined;
    const words =
      result?.ws?.flatMap((segment) => segment.cw?.map((candidate) => candidate.w ?? "") ?? []) ?? [];

    return {
      status: "success",
      transcript: words.join("").trim(),
      confidence: undefined,
      metadata: json,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unexpected IFlytek transcription error";
    return {
      status: "error",
      transcript: "",
      message,
    };
  }
}
