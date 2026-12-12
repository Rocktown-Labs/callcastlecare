import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { readGeoHints } from "@/lib/geo-hints";
import { resolveServiceRegion } from "@/lib/service-regions";

/**
 * The web app runs as a Cloudflare Worker, which attaches IP geolocation to
 * each request as `request.cf`. Locally there is none, so the region falls
 * back to Arkansas.
 */
const geoMiddleware = createMiddleware().server(({ next, request }) =>
  next({ context: { geo: readGeoHints(request) } })
);

const inputSchema = z
  .object({ state: z.string().trim().max(2).optional() })
  .optional();

export const getVisitorRegion = createServerFn({ method: "GET" })
  .middleware([geoMiddleware])
  .inputValidator(inputSchema)
  .handler(({ context, data }) =>
    resolveServiceRegion({ ...context.geo, override: data?.state ?? null })
  );
