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

function createCoordinateKey(position: [number, number]) {
  const [lng, lat] = position;
  return `${lng.toFixed(6)}:${lat.toFixed(6)}`;
}

export function createItemMarkerKey(
  dayNumber: number | undefined,
  dayIndex: number,
  itemIndex: number
) {
  const resolvedDay =
    typeof dayNumber === "number" && Number.isFinite(dayNumber)
      ? Math.trunc(dayNumber)
      : dayIndex + 1;
  return `day-${resolvedDay}-idx-${dayIndex}-item-${itemIndex}`;
}

export function useItineraryMarkers(
  itinerary: MarkerSource,
  options: Options = {}
): {
  markers: MapMarker[];
  status: MarkerStatus;
  error: string | null;
  markerLookup: Record<string, string>;
} {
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
  const [markerLookup, setMarkerLookup] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;

    const resolveMarkers = async () => {
      if (!itinerary || !Array.isArray(itinerary.days) || itinerary.days.length === 0) {
        if (cancelled) return;
        setMarkers([]);
        setMarkerLookup({});
        setStatus("idle");
        setError(null);
        return;
      }

      type AddressGroup = {
        address: string;
        titles: string[];
        labels: string[];
        itemKeys: string[];
      };

      const markerAssignments = new Map<string, string>();
      const markersAccumulator: MapMarker[] = [];
      const addressGroups = new Map<string, AddressGroup>();

      itinerary.days.forEach((day, dayIndex) => {
        const normalizedDayNumber =
          typeof day?.day === "number" && Number.isFinite(day.day) ? day.day : dayIndex + 1;

        day.items?.forEach((item, itemIndex) => {
          if (!item) return;

          const itemKey = createItemMarkerKey(day.day, dayIndex, itemIndex);
          const label = formatItemLabel(normalizedDayNumber, item.title, item.time);

          if (
            useProvidedCoordinates &&
            Array.isArray(item.coordinates) &&
            item.coordinates.length === 2 &&
            item.coordinates.every((value) => typeof value === "number" && Number.isFinite(value))
          ) {
            const position: [number, number] = [item.coordinates[0], item.coordinates[1]];
            const groupKey = createCoordinateKey(position);
            markerAssignments.set(itemKey, groupKey);
            const resolvedLabel =
              label || item.title || item.location || `Marker ${markersAccumulator.length + 1}`;
            markersAccumulator.push({
              id: `marker-${itemKey}`,
              position,
              groupKey,
              title: item.title,
              label: resolvedLabel,
              itemKeys: [itemKey],
            });
            return;
          }

          if (!geocode) {
            return;
          }

          const rawAddress = item.location?.trim();
          if (!rawAddress) return;

          const key = normalizeAddress(rawAddress);
          const existing = addressGroups.get(key);

          if (existing) {
            if (item.title && !existing.titles.includes(item.title)) {
              existing.titles.push(item.title);
            }
            if (label) {
              existing.labels.push(label);
            }
            existing.itemKeys.push(itemKey);
          } else {
            addressGroups.set(key, {
              address: rawAddress,
              titles: item.title ? [item.title] : [],
              labels: label ? [label] : [],
              itemKeys: [itemKey],
            });
          }
        });
      });

      const assignMarkersForGroup = (
        position: [number, number],
        group: AddressGroup
      ) => {
        const groupKey = createCoordinateKey(position);
        const titles = group.titles.length > 0 ? group.titles : group.itemKeys;
        group.itemKeys.forEach((itemKey, index) => {
          const title = titles[Math.min(index, titles.length - 1)] ?? group.address;
          const label = group.labels[Math.min(index, group.labels.length - 1)] ?? title;
          markerAssignments.set(itemKey, groupKey);
          markersAccumulator.push({
            id: `marker-${itemKey}`,
            position,
            groupKey,
            title,
            label,
            itemKeys: [itemKey],
          });
        });
      };

      const pendingAddresses: Array<[string, AddressGroup]> = [];

      addressGroups.forEach((group, key) => {
        const cached = geocodeCache.get(key);
        if (cached && Array.isArray(cached)) {
          assignMarkersForGroup(cached, group);
        } else if (cached === null) {
          // Known failure; user must retry later.
        } else {
          pendingAddresses.push([key, group]);
        }
      });

      if (cancelled) return;

      setMarkers([...markersAccumulator]);
      setMarkerLookup(Object.fromEntries(markerAssignments));

      if (!geocode || pendingAddresses.length === 0) {
        if (markerAssignments.size === 0) {
          setStatus("ready");
          setError("行程缺少可定位的坐标或地址。您可以尝试在提示中要求提供具体地点。");
        } else {
          setStatus("ready");
          setError(null);
        }
        return;
      }

      if (maxNewGeocodes <= 0) {
        setStatus("ready");
        if (markerAssignments.size === 0) {
          setError("行程缺少可定位的坐标或地址。您可以尝试在提示中要求提供具体地点。");
        } else {
          setError(null);
        }
        return;
      }

      setStatus("loading");
      setError(null);

      const addressesToFetch = pendingAddresses.slice(
        0,
        Math.min(maxNewGeocodes, pendingAddresses.length)
      );
      let limitExceeded = false;
      let unresolvedCount = pendingAddresses.length - addressesToFetch.length;

      try {
        const AMapNamespace = await loadGaodeSdk();
        if (cancelled) return;

        const geocoder = new AMapNamespace.Geocoder({ extensions: "base" });

        for (const [index, [key, group]] of addressesToFetch.entries()) {
          const result = await new Promise<[number, number] | null>((resolve) => {
            geocoder.getLocation(
              group.address,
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
            assignMarkersForGroup(result, group);
          } else {
            unresolvedCount += 1;
          }

          if (!cancelled && index < addressesToFetch.length - 1) {
            await new Promise((resolve) => setTimeout(resolve, GEOCODE_DELAY_MS));
          }
        }

        if (cancelled) return;

        setMarkers([...markersAccumulator]);
        setMarkerLookup(Object.fromEntries(markerAssignments));

        if (markerAssignments.size === 0) {
          setStatus("ready");
          setError("行程缺少可定位的坐标或地址。您可以尝试在提示中要求提供具体地点。");
        } else if (limitExceeded) {
          setStatus("error");
          setError("高德地理编码请求过于频繁，请稍后重试。");
        } else if (unresolvedCount > 0) {
          setStatus("ready");
          setError(`部分地点无法定位（${unresolvedCount}）。`);
        } else {
          setStatus("ready");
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

  return { markers, status, error, markerLookup };
}
