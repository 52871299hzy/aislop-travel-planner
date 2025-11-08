"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { MapCanvas } from "@/components/map/map-canvas";
import { createItemMarkerKey, useItineraryMarkers } from "@/hooks/use-itinerary-markers";
import type { ItineraryResponse } from "@/lib/types/itinerary";

type TripItineraryViewerProps = {
  itinerary: ItineraryResponse;
};

export function TripItineraryViewer({ itinerary }: TripItineraryViewerProps) {
  const {
    markers,
    status,
    error,
    markerLookup,
  } = useItineraryMarkers(itinerary);
  const markerById = useMemo(() => {
    return markers.reduce<Record<string, (typeof markers)[number]>>((accumulator, marker) => {
      accumulator[marker.id] = marker;
      return accumulator;
    }, {});
  }, [markers]);
  const days = useMemo(() => itinerary?.days ?? [], [itinerary]);
  const hasPins = markers.length > 0;

  const [highlightedMarkerId, setHighlightedMarkerId] = useState<string | null>(null);

  useEffect(() => {
    setHighlightedMarkerId(null);
  }, [itinerary]);

  useEffect(() => {
    if (
      highlightedMarkerId &&
      !Object.values(markerLookup).includes(highlightedMarkerId)
    ) {
      setHighlightedMarkerId(null);
    }
  }, [markerLookup, highlightedMarkerId]);

  const handleHighlight = useCallback((markerKey?: string) => {
    if (!markerKey) return;
    setHighlightedMarkerId((previous) => (previous === markerKey ? null : markerKey));
  }, []);

  return (
    <section className="space-y-8">
      <div className="rounded-3xl border border-indigo-100 bg-white/90 p-6 shadow-lg shadow-indigo-100/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">
            Itinerary map overview
          </h2>
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-indigo-400">
            <span className="rounded-full bg-indigo-200/50 px-3 py-0.5 text-indigo-500">Gaode maps</span>
            {status === "loading" ? <span className="text-indigo-300">定位中…</span> : null}
            {status === "error" && !error ? <span className="text-rose-400">图钉不可用</span> : null}
          </div>
        </div>
        <MapCanvas
          className="mt-4 h-80 w-full"
          markers={markers}
          highlightedMarkerId={highlightedMarkerId}
        />
        {error ? (
          <p className="mt-3 text-xs text-rose-500">{error}</p>
        ) : !hasPins ? (
          <p className="mt-3 text-xs text-indigo-300">
            Pins will appear when the itinerary includes precise, geocodable addresses.
          </p>
        ) : null}
      </div>

      <div className="space-y-4">
        {days.length > 0 ? (
          days.map((day, dayIndex) => {
            const displayDayNumber =
              typeof day.day === "number" && Number.isFinite(day.day)
                ? day.day
                : dayIndex + 1;

            return (
              <article
                key={`detail-${displayDayNumber}-${dayIndex}`}
                className="rounded-3xl border border-indigo-100 bg-white/90 p-6 shadow-lg shadow-indigo-100/60"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-400">
                    Day {displayDayNumber} · {day.theme}
                  </p>
                  <span className="rounded-full bg-indigo-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-indigo-400">
                    {day.items?.length ?? 0} stops
                  </span>
                </div>
                <p className="mt-3 text-sm text-slate-600">{day.summary}</p>

                {day.items && day.items.length > 0 ? (
                  <ul className="mt-4 space-y-3 text-sm text-slate-600">
                    {day.items.map((item, itemIndex) => {
                      const itemKey = createItemMarkerKey(day.day, dayIndex, itemIndex);
                      const markerKey = markerLookup[itemKey];
                      const isHighlighted = Boolean(
                        markerKey && highlightedMarkerId === markerKey
                      );
                      const markerDetails = markerKey ? markerById[markerKey] : null;
                      const navigateUrl = markerDetails
                        ? buildGaodeMarkerUrl(markerDetails.position, item.title, item.location)
                        : item.location
                        ? buildGaodeSearchUrl(item.location)
                        : null;

                      return (
                        <li
                          key={itemKey}
                          className={`rounded-2xl border bg-white/80 p-4 shadow-sm transition ${
                            isHighlighted
                              ? "border-indigo-400 shadow-indigo-200"
                              : "border-indigo-100"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] uppercase tracking-[0.25em] text-indigo-300">
                            <span>{item.time ?? "Anytime"}</span>
                            {item.location ? <span>{item.location}</span> : null}
                          </div>
                          <p className="mt-2 text-sm font-semibold text-indigo-700">
                            {item.title}
                          </p>
                          {item.description ? (
                            <p className="mt-1 text-sm text-slate-600">{item.description}</p>
                          ) : null}
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {markerKey ? (
                              <button
                                type="button"
                                onClick={() => handleHighlight(markerKey)}
                                className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] transition ${
                                  isHighlighted
                                    ? "border-indigo-500 bg-indigo-500 text-white shadow"
                                    : "border-indigo-200 text-indigo-500 hover:border-indigo-300 hover:bg-white"
                                }`}
                              >
                                {isHighlighted ? "取消高亮" : "地图高亮"}
                              </button>
                            ) : (
                              <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-indigo-200">
                                尚未定位
                              </span>
                            )}
                            {navigateUrl ? (
                              <a
                                href={navigateUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center rounded-full border border-indigo-200 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-indigo-500 transition hover:border-indigo-300 hover:bg-white"
                              >
                                打开高德地图
                              </a>
                            ) : null}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </article>
            );
          })
        ) : (
          <div className="rounded-3xl border border-dashed border-indigo-200 bg-white/70 p-6 text-sm text-indigo-300">
            This itinerary does not include day-level details yet.
          </div>
        )}
      </div>
    </section>
  );
}

function buildGaodeMarkerUrl(
  position: [number, number],
  title?: string,
  location?: string
) {
  const [lng, lat] = position;
  const params = new URLSearchParams({
    position: `${lng},${lat}`,
  });
  if (title) {
    params.set("name", title);
  } else if (location) {
    params.set("name", location);
  }
  return `https://uri.amap.com/marker?${params.toString()}`;
}

function buildGaodeSearchUrl(location: string) {
  const params = new URLSearchParams({
    query: location,
  });
  return `https://ditu.amap.com/search?${params.toString()}`;
}
