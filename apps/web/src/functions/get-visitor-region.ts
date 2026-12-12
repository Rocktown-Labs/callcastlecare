import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { resolveServiceRegion } from "@/lib/service-regions";

/**
 * Vercel adds IP geolocation headers to every request. Locally and on other
 * hosts they are absent, so the region falls back to Arkansas.
 * https://vercel.com/docs/headers/request-headers#x-vercel-ip-country-region
 */
const geoHeadersMiddleware = createMiddleware().server(({ next, request }) =>
  next({
    context: {
      geo: {
        city: request.headers.get("x-vercel-ip-city"),
        country: request.headers.get("x-vercel-ip-country"),
        region: request.headers.get("x-vercel-ip-country-region"),
      },
    },
  })
);

const inputSchema = z
  .object({ state: z.string().trim().max(2).optional() })
  .optional();

export const getVisitorRegion = createServerFn({ method: "GET" })
  .middleware([geoHeadersMiddleware])
  .inputValidator(inputSchema)
  .handler(({ context, data }) =>
    resolveServiceRegion({ ...context.geo, override: data?.state ?? null })
  );
