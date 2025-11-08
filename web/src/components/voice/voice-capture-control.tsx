"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type VoiceCaptureStatus =
  | "idle"
  | "initializing"
  | "recording"
  | "stopping"
  | "processing"
  | "error";

type TranscriptResult = {
  transcript: string;
  confidence?: number;
};

type VoiceCaptureControlProps = {
  onTranscript: (result: TranscriptResult) => void;
  language: "zh" | "en";
  disabled?: boolean;
};

const TARGET_SAMPLE_RATE = 16000;

export function VoiceCaptureControl({
  onTranscript,
  language,
  disabled = false,
}: VoiceCaptureControlProps) {
  const [status, setStatus] = useState<VoiceCaptureStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [transcriptPreview, setTranscriptPreview] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(false);
  const [supportChecked, setSupportChecked] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  const cleanupStreams = useCallback(() => {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    chunksRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      cleanupStreams();
    };
  }, [cleanupStreams]);

  useEffect(() => {
    if (typeof window === "undefined") {
      setSupportChecked(true);
      return;
    }

    const hasMediaRecorder = typeof window.MediaRecorder !== "undefined";
    const hasGetUserMedia = Boolean(navigator.mediaDevices?.getUserMedia);
    setIsSupported(hasMediaRecorder && hasGetUserMedia);
    setSupportChecked(true);
  }, []);

  const convertRecordingToPcm = useCallback(async (blob: Blob): Promise<Blob> => {
    const arrayBuffer = await blob.arrayBuffer();
    const audioContext = new AudioContext();
    try {
      const decoded = await audioContext.decodeAudioData(arrayBuffer.slice(0));
      const resampled = await resampleAudioBuffer(decoded, TARGET_SAMPLE_RATE);
      const pcmBuffer = encodePcm(resampled);
      return new Blob([pcmBuffer], { type: "application/octet-stream" });
    } finally {
      audioContext.close().catch(() => {
        /* ignore */
      });
    }
  }, []);

  const handleStart = useCallback(async () => {
    if (!isSupported || disabled || status === "recording") return;

    setError(null);
    setTranscriptPreview(null);
    setStatus("initializing");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setPermissionDenied(false);

      const preferredMimeTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/ogg;codecs=opus",
      ];

      const mimeType = preferredMimeTypes.find((type) =>
        MediaRecorder.isTypeSupported(type)
      );

      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      mediaRecorderRef.current = recorder;

      recorder.addEventListener("dataavailable", (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      });

      recorder.addEventListener("stop", async () => {
        if (chunksRef.current.length === 0) {
          setStatus("idle");
          cleanupStreams();
          return;
        }

        try {
          setStatus("processing");
          const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
          chunksRef.current = [];
          const pcmBlob = await convertRecordingToPcm(blob);

          abortControllerRef.current?.abort();
          const abortController = new AbortController();
          abortControllerRef.current = abortController;

          const formData = new FormData();
          formData.append("audio", pcmBlob, "recording.pcm");
          formData.append("language", language === "zh" ? "cn" : "en");
          formData.append("format", "pcm");

          const response = await fetch("/api/transcribe", {
            method: "POST",
            body: formData,
            signal: abortController.signal,
          });

          const payload = await response.json();

          if (!response.ok) {
            const message =
              typeof payload?.error === "string"
                ? payload.error
                : typeof payload?.message === "string"
                ? payload.message
                : "Transcription failed";
            throw new Error(message);
          }

          const transcript = typeof payload?.transcript === "string" ? payload.transcript : "";
          const confidence =
            typeof payload?.confidence === "number" ? payload.confidence : undefined;

          setTranscriptPreview(transcript || null);
          if (!transcript) {
            throw new Error("未识别到有效语音，请重试。");
          }

          onTranscript({ transcript, confidence });
          setStatus("idle");
        } catch (conversionError) {
          const message =
            conversionError instanceof Error
              ? conversionError.message
              : "处理录音时出错";
          setError(message);
          setStatus("error");
        } finally {
          cleanupStreams();
        }
      });

      recorder.start();
      setStatus("recording");
    } catch (permissionError) {
      if (permissionError instanceof DOMException && permissionError.name === "NotAllowedError") {
        setPermissionDenied(true);
        setError("浏览器未授予麦克风权限。");
      } else {
        const message =
          permissionError instanceof Error ? permissionError.message : "无法访问麦克风";
        setError(message);
      }
      cleanupStreams();
      setStatus("error");
    }
  }, [cleanupStreams, convertRecordingToPcm, disabled, isSupported, language, onTranscript, status]);

  const handleStop = useCallback(() => {
    if (!mediaRecorderRef.current) return;
    if (status !== "recording") return;
    setStatus("stopping");
    try {
      mediaRecorderRef.current.stop();
    } catch (stopError) {
      const message = stopError instanceof Error ? stopError.message : "停止录音失败";
      setError(message);
      setStatus("error");
      cleanupStreams();
    }
  }, [cleanupStreams, status]);

  const buttonLabel = useMemo(() => {
    switch (status) {
      case "idle":
      case "initializing":
        return "开始录音";
      case "recording":
        return "停止录音";
      case "stopping":
        return "处理中";
      case "processing":
        return "识别中";
      case "error":
        return "重新开始";
      default:
        return "开始录音";
    }
  }, [status]);

  const isBusy = status === "initializing" || status === "stopping" || status === "processing";
  const showStatusHint = status === "recording" || isBusy;

  return (
    <div className="grid gap-3 rounded-2xl border border-indigo-200/60 bg-white px-4 py-3 text-sm text-slate-600">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10px] font-semibold uppercase tracking-[0.35em] text-indigo-400">
          Voice capture
        </span>
        <span className="rounded-full bg-indigo-200/50 px-2 py-0.5 text-[10px] font-medium text-indigo-600">
          {language === "zh" ? "中文" : "English"}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={status === "recording" ? handleStop : handleStart}
          disabled={disabled || (!isSupported && status !== "error") || isBusy}
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] transition ${
            status === "recording"
              ? "border-rose-400 bg-rose-500 text-white shadow"
              : "border-indigo-200/70 bg-indigo-50/60 text-indigo-500 hover:border-indigo-300 hover:bg-white"
          } ${disabled ? "cursor-not-allowed opacity-60" : ""}`.trim()}
        >
          {status === "recording" ? "停止" : buttonLabel}
        </button>
        {showStatusHint ? (
          <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-indigo-300">
            {status === "recording" ? "录音中…" : status === "processing" ? "识别中…" : "处理中"}
          </span>
        ) : null}
      </div>
        {supportChecked && !isSupported ? (
        <p className="text-[11px] text-rose-500">
          当前浏览器不支持 MediaRecorder，请尝试使用最新的 Chrome / Edge。
        </p>
      ) : null}
      {permissionDenied ? (
        <p className="text-[11px] text-rose-500">
          请在浏览器地址栏中开启麦克风权限后重试。
        </p>
      ) : null}
      {error && status === "error" ? (
        <p className="text-[11px] text-rose-500">{error}</p>
      ) : null}
      {transcriptPreview ? (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 text-[12px] text-slate-700">
          {transcriptPreview}
        </div>
      ) : null}
    </div>
  );
}

async function resampleAudioBuffer(buffer: AudioBuffer, targetSampleRate: number) {
  if (buffer.sampleRate === targetSampleRate) {
    return buffer;
  }

  const offlineContext = new OfflineAudioContext(
    buffer.numberOfChannels,
    Math.ceil(buffer.duration * targetSampleRate),
    targetSampleRate
  );

  const source = offlineContext.createBufferSource();
  source.buffer = buffer;
  source.connect(offlineContext.destination);
  source.start(0);

  return offlineContext.startRendering();
}

function encodePcm(buffer: AudioBuffer) {
  const channelData = mixDownToMono(buffer);
  const arrayBuffer = new ArrayBuffer(channelData.length * 2);
  const view = new DataView(arrayBuffer);
  floatTo16BitPCM(view, 0, channelData);
  return arrayBuffer;
}

function mixDownToMono(buffer: AudioBuffer) {
  if (buffer.numberOfChannels === 1) {
    return buffer.getChannelData(0);
  }

  const length = buffer.length;
  const result = new Float32Array(length);
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const channelData = buffer.getChannelData(channel);
    for (let index = 0; index < length; index += 1) {
      result[index] += channelData[index];
    }
  }

  for (let index = 0; index < result.length; index += 1) {
    result[index] /= buffer.numberOfChannels;
  }

  return result;
}

function floatTo16BitPCM(view: DataView, offset: number, input: Float32Array) {
  for (let index = 0; index < input.length; index += 1, offset += 2) {
    let sample = input[index];
    sample = Math.max(-1, Math.min(1, sample));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }
}

