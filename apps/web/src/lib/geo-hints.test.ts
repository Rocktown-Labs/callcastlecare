import { describe, expect, it } from "vitest";

import { readGeoHints } from "./geo-hints";
import { resolveServiceRegion } from "./service-regions";

const withCf = (cf: Record<string, unknown>, headers?: HeadersInit) =>
  Object.assign(new Request("https://callcastlecare.com/", { headers }), {
    cf,
  });

describe("readGeoHints", () => {
  it("reads the Cloudflare request.cf geolocation", () => {
    const hints = readGeoHints(
      withCf({ city: "Conway", country: "US", regionCode: "AR" })
    );

    expect(hints).toEqual({ city: "Conway", country: "US", region: "AR" });
    expect(resolveServiceRegion(hints).visitorCity).toBe("Conway");
  });

  it("falls back to Cloudflare visitor location headers", () => {
    const hints = readGeoHints(
      new Request("https://callcastlecare.com/", {
        headers: {
          "cf-ipcity": "Dallas",
          "cf-ipcountry": "US",
          "cf-region-code": "TX",
        },
      })
    );

    expect(resolveServiceRegion(hints).stateCode).toBe("TX");
  });

  it("returns empty hints without Cloudflare data", () => {
    const hints = readGeoHints(new Request("http://localhost:3001/"));

    expect(hints).toEqual({ city: null, country: null, region: null });
    expect(resolveServiceRegion(hints).stateCode).toBe("AR");
  });

  it("ignores non-string cf values", () => {
    expect(readGeoHints(withCf({ country: 1, regionCode: {} }))).toEqual({
      city: null,
      country: null,
      region: null,
    });
  });
});
