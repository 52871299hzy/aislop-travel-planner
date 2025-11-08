"use client";

import { useEffect, useState } from "react";

import type { MapMarker } from "@/components/map/map-canvas";
import { loadGaodeSdk } from "@/lib/gaode/load-sdk";
import type { ItineraryResponse } from "@/lib/types/itinerary";

type MarkerSource =
  | (Pick<ItineraryResponse, "days"> & Partial<Pick<ItineraryResponse, "provider">>)
  | ItineraryResponse
  | null
  | undefined;

type MarkerStatus = "idle" | "loading" | "ready" | "error";

type Options = {
  geocode?: boolean;
  maxNewGeocodes?: number;
  useProvidedCoordinates?: boolean;
};

const GEOCODE_DELAY_MS = 320;
const MIN_GEO_REQUESTS = 12;

const geocodeCache = new Map<string, [number, number] | null>();

function normalizeAddress(address: string) {
  return address.trim().toLowerCase();
}

function formatItemLabel(dayNumber: number | undefined, itemTitle?: string, itemTime?: string) {
  const segments: string[] = [];
  if (typeof dayNumber === "number" && Number.isFinite(dayNumber)) {
    segments.push(`Day ${dayNumber}`);
  }
  if (itemTime) {
    segments.push(itemTime);
  }
  if (itemTitle) {
    segments.push(itemTitle);
  }
  return segments.join(" · ");
}

function summarizeLabels(labels: string[]) {
  const deduped = Array.from(new Set(labels.filter(Boolean)));
  if (deduped.length <= 2) {
    return deduped.join(" / ");
  }
  return `${deduped.slice(0, 2).join(" / ")} / ...`;
}

export function useItineraryMarkers(
  itinerary: MarkerSource,
  options: Options = {}
): { markers: MapMarker[]; status: MarkerStatus; error: string | null } {
  const providerAllowsGeocode = itinerary?.provider !== "mock";
  const itineraryDays =
    itinerary && Array.isArray(itinerary.days)
      ? (itinerary.days as ItineraryResponse["days"])
      : [];
  const totalItemCount = itineraryDays.reduce((sum, day) => {
    const itemCount = Array.isArray(day.items) ? day.items.length : 0;
    return sum + itemCount;
  }, 0);

  const {
    geocode: geocodeOption,
    maxNewGeocodes: maxNewGeocodesOption,
    useProvidedCoordinates: useProvidedCoordinatesOption,
  } = options;

  const geocode =
    typeof geocodeOption === "boolean"
      ? geocodeOption
      : providerAllowsGeocode;

  const defaultGeocodeBudget =
    totalItemCount > 0 ? Math.max(MIN_GEO_REQUESTS, totalItemCount) : MIN_GEO_REQUESTS;

  const maxNewGeocodes =
    typeof maxNewGeocodesOption === "number"
      ? maxNewGeocodesOption
      : geocode
      ? defaultGeocodeBudget
      : 0;

  const useProvidedCoordinates =
    typeof useProvidedCoordinatesOption === "boolean"
      ? useProvidedCoordinatesOption
      : !geocode;
  const [markers, setMarkers] = useState<MapMarker[]>([]);
  const [status, setStatus] = useState<MarkerStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const resolveMarkers = async () => {
      if (!itinerary || !Array.isArray(itinerary.days) || itinerary.days.length === 0) {
        await Promise.resolve();
        if (cancelled) return;
        setMarkers([]);
        setStatus("idle");
        setError(null);
        return;
      }

      const explicitMarkers: MapMarker[] = [];
      let markerCount = 0;
      const addressGroups = new Map<
        string,
        { address: string; titles: string[]; labels: string[] }
      >();

      itinerary.days.forEach((day) => {
        day.items?.forEach((item) => {
          if (!item) return;

          if (
            useProvidedCoordinates &&
            Array.isArray(item.coordinates) &&
            item.coordinates.length === 2 &&
            item.coordinates.every((value) => typeof value === "number" && Number.isFinite(value))
          ) {
            explicitMarkers.push({
              position: [item.coordinates[0], item.coordinates[1]],
              title: item.title,
              label: formatItemLabel(day.day, item.title, item.time),
            });
            markerCount += 1;
            return;
          }

          if (!geocode) return;

          const rawAddress = item.location?.trim();
          if (!rawAddress) return;

          const key = normalizeAddress(rawAddress);
          const label = formatItemLabel(day.day, item.title, item.time);
          const existing = addressGroups.get(key);
          if (existing) {
            if (!existing.titles.includes(item.title)) {
              existing.titles.push(item.title);
            }
            if (label && !existing.labels.includes(label)) {
              existing.labels.push(label);
            }
          } else {
            addressGroups.set(key, {
              address: rawAddress,
              titles: [item.title],
              labels: label ? [label] : [],
            });
          }
        });
      });

      await Promise.resolve();
      if (cancelled) return;

      const resolvedMarkers: MapMarker[] = [...explicitMarkers];

      if (!geocode || addressGroups.size === 0) {
        setMarkers(resolvedMarkers);
        setStatus(resolvedMarkers.length > 0 ? "ready" : "idle");
        setError(null);
        return;
      }

      const pendingAddresses = Array.from(addressGroups.entries());
      const cacheHits: MapMarker[] = [];
      const unresolvedAfterCache: Array<[
        string,
        { address: string; titles: string[]; labels: string[] }
      ]> = [];

      pendingAddresses.forEach(([key, value]) => {
        const cached = geocodeCache.get(key);
        if (cached && Array.isArray(cached)) {
          cacheHits.push({
            position: cached,
            title: value.titles.join(" / "),
            label: summarizeLabels(value.labels.length > 0 ? value.labels : value.titles),
          });
          markerCount += 1;
        } else if (cached === null) {
          // Known failure; leave unresolved but do not requeue immediately.
        } else {
          unresolvedAfterCache.push([key, value]);
        }
      });

      const initialMarkers = [...resolvedMarkers, ...cacheHits];
      setMarkers(initialMarkers);
      setStatus(unresolvedAfterCache.length > 0 ? "loading" : initialMarkers.length > 0 ? "ready" : "idle");
      setError(null);

      if (unresolvedAfterCache.length === 0) {
        if (initialMarkers.length === 0) {
          setError("行程缺少可定位的坐标或地址。您可以尝试在提示中要求提供具体地点。");
        }
        return;
      }

      if (maxNewGeocodes <= 0) {
        if (markerCount === 0) {
          setStatus("ready");
          setError("行程缺少可定位的坐标或地址。您可以尝试在提示中要求提供具体地点。");
        } else {
          setStatus("ready");
          setError(null);
        }
        return;
      }

      const addressesToFetch = unresolvedAfterCache.slice(
        0,
        Math.min(maxNewGeocodes, unresolvedAfterCache.length)
      );
      let limitExceeded = false;

      try {
        const AMapNamespace = await loadGaodeSdk();
        if (cancelled) return;

        const geocoder = new AMapNamespace.Geocoder({ extensions: "base" });

        const fetchedMarkers: MapMarker[] = [];

        for (const [index, [key, value]] of addressesToFetch.entries()) {
          const result = await new Promise<[number, number] | null>((resolve) => {
            geocoder.getLocation(
              value.address,
              (status, geocodeResult: AMap.GeocoderResult | string) => {
                if (status === "complete" && geocodeResult && typeof geocodeResult === "object") {
                  const entry = geocodeResult as AMap.GeocoderResult;
                  if (Array.isArray(entry.geocodes) && entry.geocodes.length > 0) {
                    const geocode = entry.geocodes[0];
                    const location = geocode.location;
                    if (location) {
                      resolve([location.getLng(), location.getLat()]);
                      return;
                    }
                  }
                }

                if (typeof geocodeResult === "string" && geocodeResult.includes("CUQPS")) {
                  limitExceeded = true;
                }

                resolve(null);
              }
            );
          });

          if (cancelled) return;

          geocodeCache.set(key, result);
          if (result) {
            fetchedMarkers.push({
              position: result,
              title: value.titles.join(" / "),
              label: summarizeLabels(value.labels.length > 0 ? value.labels : value.titles),
            });
            markerCount += 1;
          }

          if (!cancelled && index < addressesToFetch.length - 1) {
            await new Promise((resolve) => {
              setTimeout(resolve, GEOCODE_DELAY_MS);
            });
          }
        }

        if (cancelled) return;

        const combinedMarkers = [...initialMarkers, ...fetchedMarkers];
        setMarkers(combinedMarkers);

        const unresolvedCount = addressGroups.size - (cacheHits.length + fetchedMarkers.length);
        if (markerCount === 0) {
          setStatus("ready");
          setError("行程缺少可定位的坐标或地址。您可以尝试在提示中要求提供具体地点。");
        } else if (limitExceeded) {
          setStatus("error");
          setError("高德地理编码请求过于频繁，请稍后重试。");
        } else if (unresolvedCount > 0) {
          setStatus("ready");
          setError(`部分地点无法定位（${unresolvedCount}）。`);
        } else {
          setStatus(combinedMarkers.length > 0 ? "ready" : "idle");
          setError(null);
        }
      } catch (exception) {
        if (cancelled) return;
        const message =
          exception instanceof Error ? exception.message : "Failed to geocode itinerary locations";
        setStatus("error");
        setError(message);
      }
    };

    void resolveMarkers();

    return () => {
      cancelled = true;
    };
  }, [geocode, itinerary, maxNewGeocodes, useProvidedCoordinates]);

  return { markers, status, error };
}
