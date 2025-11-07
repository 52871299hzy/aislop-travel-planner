/// <reference types="@amap/amap-jsapi-types" />

declare global {
	namespace AMap {
		type GeocoderStatus = "complete" | "error" | "no_data" | string;

		interface GeocoderResult {
			info?: string;
			geocodes: Array<{
				location?: LngLat;
				formattedAddress?: string;
			}>;
		}

		class Geocoder {
			constructor(options?: { city?: string; extensions?: "base" | "all" });
			getLocation(
				address: string,
				callback: (status: GeocoderStatus, result: GeocoderResult | string) => void
			): void;
		}
	}
}

export {};
