import { clientEnv } from "@/lib/env";

declare global {
  interface Window {
    _AMapSecurityConfig?: {
      securityJsCode: string;
    };
  }
}

type LoaderModule = {
  load: (options: {
    key: string;
    version?: string;
    plugins?: string[];
    AMapUI?: { version?: string; plugins?: string[] };
    Loca?: { version?: string };
  }) => Promise<typeof AMap>;
  default?: LoaderModule;
};

const DEFAULT_PLUGINS: string[] = ["AMap.Scale", "AMap.ToolBar", "AMap.Geocoder"];
let loaderModulePromise: Promise<typeof import("@amap/amap-jsapi-loader")> | null = null;
let loadPromise: Promise<typeof AMap> | null = null;

function importLoader() {
  if (!loaderModulePromise) {
    loaderModulePromise = import("@amap/amap-jsapi-loader");
  }
  return loaderModulePromise;
}

export async function loadGaodeSdk(): Promise<typeof AMap> {
  if (typeof window === "undefined") {
    throw new Error("Gaode Maps can only be loaded in the browser");
  }

  const apiKey = clientEnv.NEXT_PUBLIC_GAODE_MAP_KEY;

  if (!apiKey) {
    throw new Error("Missing NEXT_PUBLIC_GAODE_MAP_KEY environment variable");
  }

  if (clientEnv.NEXT_PUBLIC_GAODE_MAP_JSCODE) {
    window._AMapSecurityConfig = {
      securityJsCode: clientEnv.NEXT_PUBLIC_GAODE_MAP_JSCODE,
    };
  }

  if (!loadPromise) {
    loadPromise = importLoader()
      .then((module) => {
        const loaderModule = module as unknown as LoaderModule;
        const loader =
          typeof loaderModule.load === "function"
            ? loaderModule
            : loaderModule.default && typeof loaderModule.default.load === "function"
            ? loaderModule.default
            : undefined;

        if (!loader) {
          throw new Error("Failed to initialise AMap loader module");
        }

        return loader.load({
          key: apiKey,
          version: "2.0",
          plugins: DEFAULT_PLUGINS,
        });
      })
      .catch((error) => {
        loadPromise = null;
        throw error;
      });
  }

  return loadPromise;
}
