import { NextResponse } from "next/server";

import {
  transcribeWithIFlytek,
  type TranscriptionOptions,
} from "@/lib/speech/iflytek";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";

  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json(
      { error: "Expected multipart/form-data with an audio file" },
      { status: 400 }
    );
  }

  const formData = await request.formData();
  const file = formData.get("audio");

  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Missing audio file" },
      { status: 400 }
    );
  }

  const language = formData.get("language");
  const format = formData.get("format");

  const options: TranscriptionOptions = {
    language: typeof language === "string" ? (language as "cn" | "en") : undefined,
    format: typeof format === "string" ? (format as "pcm" | "wav" | "mp3") : undefined,
  };

  const audioBuffer = await file.arrayBuffer();
  const result = await transcribeWithIFlytek(audioBuffer, options);

  const statusCode = result.status === "success" ? 200 : result.status === "missing-credentials" ? 501 : 500;

  return NextResponse.json(result, { status: statusCode });
}
