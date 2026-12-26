import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";

import { readGeoHints } from "@/lib/geo-hints";
import { visitorRegionInputSchema } from "@/lib/home-search";
import { resolveServiceRegion } from "@/lib/service-regions";

/**
 * The web app runs as a Cloudflare Worker, which attaches IP geolocation to
 * each request as `request.cf`. Locally there is none, so the region falls
 * back to Arkansas.
 */
const geoMiddleware = createMiddleware().server(({ next, request }) => {
  // The homepage copy varies by visitor geo, so don't let shared caches serve
  // one visitor's region to another.
  setResponseHeader("Cache-Control", "private, no-store");
  setResponseHeader("Vary", "CF-IPCountry, CF-Region-Code, CF-IPCity");
  return next({ context: { geo: readGeoHints(request) } });
});

export const getVisitorRegion = createServerFn({ method: "GET" })
  .middleware([geoMiddleware])
  .validator(visitorRegionInputSchema)
  .handler(({ context, data }) =>
    resolveServiceRegion({ ...context.geo, override: data?.state ?? null })
  );
