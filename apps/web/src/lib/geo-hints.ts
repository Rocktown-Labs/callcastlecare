import type { RegionHints } from "@/lib/service-regions";

interface CloudflareGeo {
  city?: unknown;
  country?: unknown;
  regionCode?: unknown;
}

const asString = (value: unknown) =>
  typeof value === "string" && value.length > 0 ? value : null;

/**
 * Read visitor location for the service-area section.
 *
 * 1. `request.cf` from the Cloudflare Workers runtime: `regionCode` is the
 *    ISO 3166-2 subdivision without the country prefix, e.g. "AR".
 *    https://developers.cloudflare.com/workers/runtime-apis/request/#incomingrequestcfproperties
 * 2. Cloudflare's visitor location headers (Managed Transform), in case the
 *    framework hands us a copied Request without `cf`.
 *    https://developers.cloudflare.com/rules/transform/managed-transforms/reference/#add-visitor-location-headers
 */
export const readGeoHints = (request: Request): RegionHints => {
  const { cf } = request as Request & { cf?: CloudflareGeo };
  const { headers } = request;

  return {
    city: asString(cf?.city) ?? headers.get("cf-ipcity"),
    country: asString(cf?.country) ?? headers.get("cf-ipcountry"),
    region: asString(cf?.regionCode) ?? headers.get("cf-region-code"),
  };
};
