"use client";

import { MapCanvas } from "@/components/map/map-canvas";
import { useItineraryMarkers } from "@/hooks/use-itinerary-markers";
import type { ItineraryResponse } from "@/lib/types/itinerary";

type TripMapSectionProps = {
  itinerary: ItineraryResponse;
};

export function TripMapSection({ itinerary }: TripMapSectionProps) {
  const { markers, status, error } = useItineraryMarkers(itinerary);
  const hasPins = markers.length > 0;

  return (
    <section className="space-y-3 rounded-3xl border border-indigo-100 bg-white/90 p-6 shadow-lg shadow-indigo-100/50">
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
      <MapCanvas className="h-80 w-full" markers={markers} />
      {error ? (
        <p className="text-xs text-rose-500">{error}</p>
      ) : !hasPins ? (
        <p className="text-xs text-indigo-300">
          Pins will appear when the itinerary includes coordinates or recognizable addresses.
        </p>
      ) : null}
    </section>
  );
}
