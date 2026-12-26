import { describe, expect, it } from "vitest";

import { homeSearchSchema, visitorRegionInputSchema } from "./home-search";
import { resolveServiceRegion } from "./service-regions";

describe("homeSearchSchema", () => {
  it("accepts short codes and full state names", () => {
    expect(homeSearchSchema.parse({ state: "TX" })).toEqual({ state: "TX" });
    expect(homeSearchSchema.parse({ state: "Texas" })).toEqual({
      state: "Texas",
    });
    expect(homeSearchSchema.parse({})).toEqual({ state: undefined });
  });

  it("drops malformed or oversized values instead of throwing", () => {
    for (const search of [
      { state: "Texas" },
      { state: "a".repeat(500) },
      { state: 42 },
      { state: { nested: true } },
      { state: null },
    ]) {
      expect(() => homeSearchSchema.parse(search)).not.toThrow();
    }
    expect(homeSearchSchema.parse({ state: "a".repeat(500) })).toEqual({
      state: undefined,
    });
  });
});

describe("visitorRegionInputSchema", () => {
  it("never throws for values the old max(2) check rejected", () => {
    const emptyInput: unknown = undefined;
    expect(visitorRegionInputSchema.parse(emptyInput)).toBeUndefined();
    for (const input of [
      { state: "Texas" },
      { state: "a".repeat(500) },
      { state: 42 },
    ]) {
      expect(() => visitorRegionInputSchema.parse(input)).not.toThrow();
    }
    expect(visitorRegionInputSchema.parse({ state: "Texas" })).toEqual({
      state: "Texas",
    });
    expect(visitorRegionInputSchema.parse({ state: "a".repeat(500) })).toEqual({
      state: undefined,
    });
  });

  it("falls back to Arkansas or geo when the state value is unusable", () => {
    const invalid = visitorRegionInputSchema.parse({ state: "a".repeat(500) });
    const region = resolveServiceRegion({
      country: "US",
      override: invalid?.state ?? null,
      region: "AR",
    });

    expect(region.stateCode).toBe("AR");

    const texas = visitorRegionInputSchema.parse({ state: "Texas" });
    expect(
      resolveServiceRegion({ override: texas?.state ?? null }).stateCode
    ).toBe("TX");
  });
});
