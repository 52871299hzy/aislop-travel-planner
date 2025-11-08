import crypto from "node:crypto";
import WebSocket from "ws";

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

  const languageCode = resolveLanguage(options.language);
  const audioProfile = resolveAudioProfile(options.format);
  const accent = resolveAccent(languageCode);

  try {
    const audioBuffer = Buffer.from(audio);
    const base64Audio = audioBuffer.toString("base64");

    const date = new Date().toUTCString();
    const signatureOrigin = `host: iat-api.xfyun.cn\ndate: ${date}\nGET /v2/iat HTTP/1.1`;
    const signatureSha = crypto
      .createHmac("sha256", IFLYTEK_API_SECRET)
      .update(signatureOrigin)
      .digest("base64");

    const authorizationOrigin = `api_key="${IFLYTEK_API_KEY}", algorithm="hmac-sha256", headers="host date request-line", signature="${signatureSha}"`;
    const authorization = Buffer.from(authorizationOrigin).toString("base64");

    const query = new URLSearchParams({
      authorization,
      date,
      host: "iat-api.xfyun.cn",
    }).toString();

    const wsUrl = `${IFLYTEK_ENDPOINT.replace("https://", "wss://")}?${query}`;

    return await new Promise<TranscriptionResult>((resolve, reject) => {
      const timeout = setTimeout(() => {
        cleanup(new Error("IFlytek transcription timed out"));
      }, 20000);

      let finalMetadata: Record<string, unknown> | undefined;
      const words: string[] = [];
      let settled = false;

      const ws = new WebSocket(wsUrl, {
        headers: {
          Host: "iat-api.xfyun.cn",
        },
      });

      function cleanup(error?: Error, result?: TranscriptionResult) {
        if (settled) {
          return;
        }
        settled = true;
        clearTimeout(timeout);
        if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
          try {
            ws.close();
          } catch {
            /* noop */
          }
        }
        if (error) {
          reject(error);
        } else if (result) {
          resolve(result);
        }
      }

      ws.on("open", () => {
        const common = { app_id: IFLYTEK_APP_ID };
        const business: Record<string, unknown> = {
          domain: "iat",
          language: languageCode,
        };

        if (accent) {
          business.accent = accent;
        }

        ws.send(
          JSON.stringify({
            common,
            business,
            data: {
              status: 0,
              format: audioProfile.format,
              encoding: audioProfile.encoding,
              audio: base64Audio,
            },
          })
        );

        ws.send(
          JSON.stringify({
            common,
            business,
            data: {
              status: 2,
              format: audioProfile.format,
              encoding: audioProfile.encoding,
              audio: "",
            },
          })
        );
      });

      ws.on("message", (payload) => {
        try {
          const text = typeof payload === "string" ? payload : payload.toString();
          const json = JSON.parse(text) as Record<string, unknown>;
          finalMetadata = json;

          const code = typeof json.code === "number" ? json.code : 0;
          if (code !== 0) {
            const desc =
              (typeof json.message === "string" && json.message) ||
              (typeof json.desc === "string" && json.desc) ||
              (typeof json.error === "string" && json.error) ||
              `IFlytek error code ${code}`;
            cleanup(new Error(desc));
            return;
          }

          const data = json.data as { result?: { ws?: Array<{ cw?: Array<{ w: string }> }> }; status?: number } | undefined;
          const resultWs = data?.result?.ws ?? [];
          resultWs.forEach((segment) => {
            segment.cw?.forEach((candidate) => {
              if (candidate.w) {
                words.push(candidate.w);
              }
            });
          });

          if (data?.status === 2) {
            cleanup(undefined, {
              status: "success",
              transcript: words.join("").trim(),
              confidence: undefined,
              metadata: finalMetadata,
            });
          }
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Failed to parse IFlytek response";
          cleanup(new Error(message));
        }
      });

      ws.on("error", (event) => {
        const message =
          event instanceof Error ? event.message : "Unexpected IFlytek websocket error";
        cleanup(new Error(message));
      });

      ws.on("close", (code) => {
        if (!settled) {
          const message =
            words.length > 0
              ? "IFlytek connection closed unexpectedly after receiving partial transcript"
              : `IFlytek connection closed (${code}) before transcript was received`;
          cleanup(new Error(message));
        }
      });
    });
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

function resolveLanguage(language: TranscriptionOptions["language"]): string {
  if (language === "en") {
    return "en_us";
  }
  return "zh_cn";
}

function resolveAudioProfile(format: TranscriptionOptions["format"]) {
  const normalized = (format ?? "pcm").toLowerCase();

  if (normalized === "mp3") {
    return {
      format: "audio/mpeg",
      encoding: "raw",
    } as const;
  }

  return {
    format: "audio/L16;rate=16000",
    encoding: "raw",
  } as const;
}

function resolveAccent(languageCode: string): string | undefined {
  if (languageCode === "zh_cn") {
    return "mandarin";
  }
  return undefined;
}

