import { describe, expect, it } from "vitest";

import {
  getServiceAreaCopy,
  resolveServiceRegion,
  stateCodeSchema,
  stateServiceAreas,
} from "./service-regions";

describe("resolveServiceRegion", () => {
  it("falls back to Arkansas without geo headers", () => {
    const region = resolveServiceRegion({});

    expect(region.stateCode).toBe("AR");
    expect(region.status).toBe("live");
    expect(region.detected).toBe(false);
    expect(region.visitorCity).toBeNull();
    expect(region.cities).toEqual([...stateServiceAreas.AR.cities]);
  });

  it("uses the Cloudflare region code for US visitors", () => {
    const region = resolveServiceRegion({ country: "US", region: "TX" });

    expect(region.stateCode).toBe("TX");
    expect(region.stateName).toBe("Texas");
    expect(region.status).toBe("expanding");
    expect(region.detected).toBe(true);
  });

  it("ignores the region header outside the US", () => {
    const region = resolveServiceRegion({ country: "CA", region: "ON" });

    expect(region.stateCode).toBe("AR");
    expect(region.detected).toBe(false);
  });

  it("ignores unknown region codes", () => {
    expect(
      resolveServiceRegion({ country: "US", region: "ZZ" }).stateCode
    ).toBe("AR");
  });

  it("puts a known visitor city first without duplicating it", () => {
    const region = resolveServiceRegion({
      city: "conway",
      country: "US",
      region: "AR",
    });

    expect(region.visitorCity).toBe("Conway");
    expect(region.cities[0]).toBe("Conway");
    expect(region.cities.filter((city) => city === "Conway")).toHaveLength(1);
    expect(region.cities).toHaveLength(stateServiceAreas.AR.cities.length);
  });

  it("decodes and adds a visitor city that is not in the list", () => {
    const region = resolveServiceRegion({
      city: "Russellville",
      country: "US",
      region: "AR",
    });

    expect(region.cities[0]).toBe("Russellville");
    expect(region.cities).toHaveLength(stateServiceAreas.AR.cities.length + 1);

    expect(
      resolveServiceRegion({
        city: "San%20Jos%C3%A9",
        country: "US",
        region: "CA",
      }).visitorCity
    ).toBe("San José");
  });

  it("drops city values that are malformed or unsafe", () => {
    for (const city of ["%E0%A4%A", "<script>", "a".repeat(80), "  "]) {
      expect(
        resolveServiceRegion({ city, country: "US", region: "AR" }).visitorCity
      ).toBeNull();
    }
  });

  it("prefers a valid override and ignores the geo city with it", () => {
    const region = resolveServiceRegion({
      city: "Conway",
      country: "US",
      override: "tn",
      region: "AR",
    });

    expect(region.stateCode).toBe("TN");
    expect(region.visitorCity).toBeNull();
  });

  it("accepts a full state name as the override", () => {
    const region = resolveServiceRegion({
      country: "US",
      override: "Texas",
      region: "AR",
    });

    expect(region.stateCode).toBe("TX");
    expect(region.stateName).toBe("Texas");
    expect(region.detected).toBe(true);
    expect(region.visitorCity).toBeNull();
  });

  it("falls through an invalid override to geo headers", () => {
    expect(
      resolveServiceRegion({ country: "US", override: "XX", region: "OK" })
        .stateCode
    ).toBe("OK");
    expect(
      resolveServiceRegion({ override: "a".repeat(200), region: "OK" })
        .stateCode
    ).toBe("AR");
  });
});

describe("stateCodeSchema", () => {
  it("normalizes case and rejects unknown codes", () => {
    expect(stateCodeSchema.parse(" ar ")).toBe("AR");
    expect(stateCodeSchema.safeParse("PR").success).toBe(false);
    expect(stateCodeSchema.safeParse("").success).toBe(false);
  });

  it("covers all 50 states and DC", () => {
    expect(Object.keys(stateServiceAreas)).toHaveLength(51);
  });
});

describe("getServiceAreaCopy", () => {
  it("leads with Arkansas and lists all four services when live", () => {
    const copy = getServiceAreaCopy(resolveServiceRegion({}));

    expect(copy.heading).toBe("Fast home services across Arkansas");
    expect(copy.intro).toContain("same-day wash and fold");
    expect(copy.intro).toContain("pressure washing");
    expect(copy.sectionIntro).toContain("across Arkansas");
    expect(copy.addressStep).toContain("Arkansas address");
    expect(copy.secondaryCta).toBeNull();
  });

  it("keeps out-of-state visitors bookable without claiming live coverage", () => {
    const copy = getServiceAreaCopy(
      resolveServiceRegion({ country: "US", region: "GA" })
    );

    expect(copy.eyebrow).toContain("Arkansas");
    expect(copy.heading).toBe("Book home services for Georgia households");
    expect(copy.heading).not.toContain("coming to");
    expect(copy.intro).toContain("live across Arkansas");
    expect(copy.intro).toContain("Georgia addresses can book online today");
    expect(copy.intro).toContain("plans, bundles, and member pricing");
    expect(copy.ctaLabel).toBe("Check your address");
    expect(copy.addressStep).toContain("plans and subscription options");
    expect(copy.sectionIntro).toContain("Arkansas");
    expect(copy.sectionIntro).not.toContain("across Arkansas.");
    expect(copy.secondaryCta).toBe("Request your city");
  });
});
