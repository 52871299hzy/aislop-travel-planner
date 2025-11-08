"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { loadGaodeSdk } from "@/lib/gaode/load-sdk";

type MapMarker = {
  position: [number, number];
  title?: string;
  label?: string;
};

type MapCanvasProps = {
  className?: string;
  center?: [number, number];
  zoom?: number;
  markers?: MapMarker[];
};

type MapStatus = "idle" | "loading" | "ready" | "error";

const DEFAULT_CENTER: [number, number] = [116.397428, 39.90923];
const DEFAULT_ZOOM = 5;

function isWebglSupported() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl") || canvas.getContext("experimental-webgl"));
  } catch {
    return false;
  }
}

function escapeHtml(value: string) {
  const replacements: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return value.replace(/[&<>"']/g, (character) => replacements[character] ?? character);
}

export function MapCanvas({
  className,
  center,
  zoom,
  markers = [],
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<AMap.Map | null>(null);
  const markersRef = useRef<AMap.Marker[]>([]);
  const amapRef = useRef<typeof AMap | null>(null);
  const completeHandlerRef = useRef<((event: unknown) => void) | null>(null);
  const [status, setStatus] = useState<MapStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  const computedCenter = useMemo(() => {
    if (center) return center;
    if (markers.length === 0) return DEFAULT_CENTER;
    const [lngTotal, latTotal] = markers.reduce(
      (accumulator, marker) => {
        return [accumulator[0] + marker.position[0], accumulator[1] + marker.position[1]];
      },
      [0, 0]
    );
    return [lngTotal / markers.length, latTotal / markers.length] as [number, number];
  }, [center, markers]);

  const computedZoom = typeof zoom === "number" ? zoom : markers.length > 0 ? 11 : DEFAULT_ZOOM;

  useEffect(() => {
    let isCancelled = false;
    setStatus((previous) => (previous === "idle" ? "loading" : previous));

    loadGaodeSdk()
      .then((AMapNamespace) => {
        if (isCancelled) return;
        amapRef.current = AMapNamespace;
        const container = containerRef.current;
        if (!container) {
          throw new Error("Map container not available");
        }

        const mapInstance = new AMapNamespace.Map(container, {
          viewMode: isWebglSupported() ? "3D" : "2D",
          zoom: computedZoom,
          center: computedCenter,
        });

        const handleComplete = () => {
          if (isCancelled) return;
          setStatus("ready");
        };

        mapInstance.on("complete", handleComplete);
        completeHandlerRef.current = handleComplete;

        mapRef.current = mapInstance;
      })
      .catch((reason) => {
        if (isCancelled) return;
        const message =
          reason instanceof Error ? reason.message : "Failed to load Gaode map resources";
        setError(message);
        setStatus("error");
      });

    return () => {
      isCancelled = true;
      markersRef.current.forEach((marker) => marker.setMap(null));
      markersRef.current = [];
      if (mapRef.current && completeHandlerRef.current) {
        mapRef.current.off("complete", completeHandlerRef.current);
      }
      completeHandlerRef.current = null;
      mapRef.current?.destroy();
      mapRef.current = null;
    };
    // We intentionally run this effect only once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || status !== "ready") return;
    const [lng, lat] = computedCenter;
    mapRef.current.setZoom(computedZoom);
    mapRef.current.setCenter([lng, lat]);
  }, [computedCenter, computedZoom, status]);

  useEffect(() => {
    if (!mapRef.current || status !== "ready" || !amapRef.current) return;
    if (markersRef.current.length > 0) {
      mapRef.current.remove(markersRef.current);
      markersRef.current = [];
    }

    if (!markers.length) return;

    markers.forEach((markerData) => {
      const markerOptions: AMap.MarkerOptions = {
        position: markerData.position,
        title: markerData.title,
      };

      const marker = new amapRef.current!.Marker(markerOptions);
      const labelContent = markerData.label ?? markerData.title;
      if (labelContent) {
        const safeLabel = escapeHtml(labelContent);
        const labelHtml = `<span style="display:inline-flex;align-items:center;justify-content:center;padding:4px 10px;background:#ffffff;border:1px solid #6366f1;border-radius:999px;box-shadow:0 6px 18px rgba(79,70,229,0.16);color:#111827;font-size:12px;font-weight:600;white-space:nowrap;">${safeLabel}</span>`;
        marker.setLabel({
          content: labelHtml,
          direction: "top",
          offset: new amapRef.current!.Pixel(0, -36),
        });
      }

      markersRef.current.push(marker);
    });

    if (markersRef.current.length > 0) {
      mapRef.current.add(markersRef.current);
    }
  }, [markers, status]);

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-indigo-100 bg-white ${className ?? ""}`.trim()}
      style={{ minHeight: "18rem" }}
    >
      <div
        ref={containerRef}
        className="absolute inset-0"
        style={{ width: "100%", height: "100%" }}
      />
      {status === "loading" ? (
        <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">
          Loading map...
        </div>
      ) : null}
      {status === "error" && error ? (
        <div className="absolute inset-0 flex items-center justify-center bg-white/80 p-6 text-center text-xs text-rose-500">
          {error}
        </div>
      ) : null}
    </div>
  );
}

export type { MapMarker };
