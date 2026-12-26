import {
  calculatePressureWashingQuote,
  getDrivewayTierForSqft,
  getHouseTier,
  getMixedPackageCents,
  getPatioAddOnCents,
  PRESSURE_WASHING_PLAN_PRICES,
} from "@callcastlecare/api";
import type {
  HouseStories,
  PressureWashingQuoteInput,
  PressureWashingSizeTier,
} from "@callcastlecare/api";
import { describe, expect, it } from "vitest";

const baseInput = (
  overrides: Partial<PressureWashingQuoteInput> = {}
): PressureWashingQuoteInput => ({
  addOns: { gutterBrightening: false, patio: false, patioSqft: 0 },
  driveway: { heavyStains: false, measuredSqft: null, preset: null },
  house: { homeSqft: null, stories: null },
  scope: "driveway",
  ...overrides,
});

const drivewayQuote = (measuredSqft: number) =>
  calculatePressureWashingQuote(
    baseInput({
      driveway: { heavyStains: false, measuredSqft, preset: null },
    })
  );

const houseQuote = (homeSqft: number, stories: HouseStories) =>
  calculatePressureWashingQuote(
    baseInput({ house: { homeSqft, stories }, scope: "house" })
  );

describe("driveway tiers", () => {
  it.each([
    [400, "small", 14_900],
    [401, "standard", 19_900],
    [700, "standard", 19_900],
    [701, "large", 27_900],
    [1000, "large", 27_900],
  ] as const)("%i sq ft is %s at %i cents", (sqft, tier, cents) => {
    expect(getDrivewayTierForSqft(sqft)).toBe(tier);
    const quote = drivewayQuote(sqft);
    expect(quote?.planId).toBe(`curb-reset-${tier}`);
    expect(quote?.planCents).toBe(cents);
    expect(quote?.isCustom).toBe(false);
  });

  it("1001 sq ft is a custom quote with a 30 cent per sq ft reference", () => {
    const quote = drivewayQuote(1001);
    expect(quote?.planId).toBe("curb-reset-custom");
    expect(quote?.isCustom).toBe(true);
    expect(quote?.customReferenceCents).toBe(30_030);
  });

  it.each([
    ["one-car", 14_900],
    ["two-car", 19_900],
    ["three-car", 27_900],
    ["not-sure", 19_900],
  ] as const)("no-draw preset %s is %i cents", (preset, cents) => {
    const quote = calculatePressureWashingQuote(
      baseInput({
        driveway: { heavyStains: false, measuredSqft: null, preset },
      })
    );
    expect(quote?.planCents).toBe(cents);
  });
});

describe("house soft wash tiers", () => {
  it.each([
    [1500, "small", 24_900],
    [1501, "standard", 32_900],
    [2200, "standard", 32_900],
    [2201, "large", 42_900],
    [3000, "large", 42_900],
    [3001, "custom", 7500],
  ] as const)("1 story %i sq ft is %s", (sqft, tier, cents) => {
    expect(getHouseTier(sqft, "1")).toBe(tier);
    const quote = houseQuote(sqft, "1");
    expect(quote?.planId).toBe(`house-refresh-${tier}`);
    expect(quote?.planCents).toBe(cents);
  });

  it.each([
    [1200, "standard", 32_900],
    [1500, "standard", 32_900],
    [2000, "standard", 32_900],
    [2001, "large", 42_900],
    [2200, "large", 42_900],
    [3000, "large", 42_900],
    [3001, "custom", 7500],
  ] as const)("2 story %i sq ft is %s", (sqft, tier, cents) => {
    expect(getHouseTier(sqft, "2")).toBe(tier);
    expect(houseQuote(sqft, "2")?.planCents).toBe(cents);
  });

  it("3+ stories is always custom, even without a home size", () => {
    expect(getHouseTier(900, "3+")).toBe("custom");
    const quote = calculatePressureWashingQuote(
      baseInput({ house: { homeSqft: null, stories: "3+" }, scope: "house" })
    );
    expect(quote?.planId).toBe("house-refresh-custom");
    expect(quote?.isCustom).toBe(true);
  });
});

describe("Full Castle Exterior packages", () => {
  const drivewaySqftFor: Record<PressureWashingSizeTier, number> = {
    large: 900,
    small: 300,
    standard: 600,
  };
  const houseSqftFor: Record<PressureWashingSizeTier, number> = {
    large: 2500,
    small: 1200,
    standard: 1800,
  };

  const packageQuote = (
    driveway: PressureWashingSizeTier,
    house: PressureWashingSizeTier
  ) =>
    calculatePressureWashingQuote(
      baseInput({
        driveway: {
          heavyStains: false,
          measuredSqft: drivewaySqftFor[driveway],
          preset: null,
        },
        house: { homeSqft: houseSqftFor[house], stories: "1" },
        scope: "both",
      })
    );

  it.each([
    ["small", 34_900, 4900],
    ["standard", 44_900, 7900],
    ["large", 59_900, 10_900],
  ] as const)("same size %s is %i cents", (tier, cents, savings) => {
    const quote = packageQuote(tier, tier);
    expect(quote?.planId).toBe(`full-castle-exterior-${tier}-${tier}`);
    expect(quote?.planCents).toBe(cents);
    expect(quote?.savingsCents).toBe(savings);
    expect(quote?.packageMath).toContain("Package price");
  });

  it.each([
    ["small", "standard", 40_600],
    ["small", "large", 49_100],
    ["standard", "small", 38_100],
    ["standard", "large", 53_400],
    ["large", "small", 44_900],
    ["large", "standard", 51_700],
  ] as const)("mixed %s driveway + %s house is %i cents", (d, h, cents) => {
    const quote = packageQuote(d, h);
    expect(quote?.planId).toBe(`full-castle-exterior-${d}-${h}`);
    expect(quote?.planCents).toBe(cents);
    expect(getMixedPackageCents(d, h)).toBe(cents);
    expect(quote?.packageMath).toContain("x 0.85");
    expect(quote?.savingsCents).toBeGreaterThan(0);
  });

  it("every plan price is whole cents", () => {
    for (const cents of Object.values(PRESSURE_WASHING_PLAN_PRICES)) {
      expect(Number.isInteger(cents)).toBe(true);
    }
  });

  it("either side custom makes the whole package a custom quote", () => {
    const quote = calculatePressureWashingQuote(
      baseInput({
        driveway: { heavyStains: false, measuredSqft: 1200, preset: null },
        house: { homeSqft: 1800, stories: "1" },
        scope: "both",
      })
    );
    expect(quote?.planId).toBe("full-castle-exterior-custom");
    expect(quote?.isCustom).toBe(true);
    expect(quote?.savingsCents).toBe(0);
  });
});

describe("add-ons", () => {
  it.each([
    [300, 7900],
    [301, 7930],
    [400, 10_900],
  ])("patio %i sq ft is %i cents", (sqft, cents) => {
    expect(getPatioAddOnCents(sqft)).toBe(cents);
  });

  it("shows the patio overage rate with both cent digits", () => {
    const quote = calculatePressureWashingQuote(
      baseInput({
        addOns: { gutterBrightening: false, patio: true, patioSqft: 400 },
        driveway: { heavyStains: false, measuredSqft: 350, preset: null },
      })
    );
    const patio = quote?.addOns.find((addOn) => addOn.id === "patio");
    expect(patio?.note).toContain("then $0.30 per sq ft");
  });

  it("heavy stains add a removable, photo-confirmed $50 line", () => {
    const quote = calculatePressureWashingQuote(
      baseInput({
        driveway: { heavyStains: true, measuredSqft: 350, preset: null },
      })
    );
    const stain = quote?.addOns.find((addOn) => addOn.id === "heavy-stain");
    expect(stain?.cents).toBe(5000);
    expect(stain?.note).toMatch(/photos/iu);
    expect(quote?.subtotalCents).toBe(14_900 + 5000);
  });

  it("gutter brightening is a house add-on and is ignored for driveway only", () => {
    const quote = calculatePressureWashingQuote(
      baseInput({
        addOns: { gutterBrightening: true, patio: false, patioSqft: 0 },
        driveway: { heavyStains: false, measuredSqft: 350, preset: null },
      })
    );
    expect(quote?.addOnCents).toBe(0);
    expect(quote?.subtotalCents).toBe(14_900);
  });

  it("gutter brightening adds $79", () => {
    const quote = calculatePressureWashingQuote(
      baseInput({
        addOns: { gutterBrightening: true, patio: false, patioSqft: 0 },
        house: { homeSqft: 1400, stories: "1" },
        scope: "house",
      })
    );
    expect(quote?.addOnCents).toBe(7900);
    expect(quote?.subtotalCents).toBe(24_900 + 7900);
  });
});

describe("package helper", () => {
  it.each([
    ["small", 34_900],
    ["standard", 44_900],
    ["large", 59_900],
  ] as const)("same size %s returns the flat plan price", (tier, cents) => {
    expect(getMixedPackageCents(tier, tier)).toBe(cents);
    expect(
      PRESSURE_WASHING_PLAN_PRICES[`full-castle-exterior-${tier}-${tier}`]
    ).toBe(cents);
  });

  it("shows the discount math with a pinned format", () => {
    const quote = calculatePressureWashingQuote(
      baseInput({
        driveway: { heavyStains: false, measuredSqft: 300, preset: null },
        house: { homeSqft: 1800, stories: "1" },
        scope: "both",
      })
    );
    expect(quote?.packageMath).toBe(
      "($149 + $329) x 0.85 = $406, rounded to the nearest dollar."
    );
  });
});
