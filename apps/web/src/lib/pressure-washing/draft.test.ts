import { afterEach, describe, expect, it, vi } from "vitest";

import { isInsideAerialCoverage } from "./aerial-config";
import {
  applyPropertyPrefill,
  createEmptyPressureWashingDraft,
  getPressureWashingConfirmationErrors,
  getPressureWashingDetailErrors,
  getPressureWashingQuote,
  parsePressureWashingDraft,
  PRESSURE_WASHING_DRAFT_STORAGE_KEY,
  readStoredPressureWashingDraft,
  syncPressureWashingAddress,
  writeStoredPressureWashingDraft,
} from "./draft";
import type { PressureWashingDraft } from "./draft";
import { latLngToWorldPixel, polygonAreaSqft, worldPixelToLatLng } from "./geo";

const completeDrivewayDraft = (): PressureWashingDraft => {
  const draft = createEmptyPressureWashingDraft();
  return {
    ...draft,
    driveway: {
      ...draft.driveway,
      carsWillBeMoved: true,
      heavyStains: "no",
      preset: "two-car",
      surface: "concrete",
    },
    scope: "driveway",
    spigot: "yes",
  };
};

const allPrepDone = {
  carsMoved: true,
  gatesUnlocked: true,
  petsInside: true,
  windowsClosed: true,
};

// A rectangle about 20 m x 10 m near the Searcy sample point.
const metersToLat = (meters: number) => meters / 111_195;
const metersToLng = (meters: number, lat: number) =>
  meters / (111_195 * Math.cos((lat * Math.PI) / 180));
const rectangle = (widthMeters: number, heightMeters: number) => {
  const lat = 35.2506;
  const lng = -91.7363;
  const dLat = metersToLat(heightMeters);
  const dLng = metersToLng(widthMeters, lat);
  return [
    { lat, lng },
    { lat, lng: lng + dLng },
    { lat: lat + dLat, lng: lng + dLng },
    { lat: lat + dLat, lng },
  ];
};

describe("geo area", () => {
  it("measures a 20 m x 10 m rectangle as about 2153 sq ft", () => {
    const sqft = polygonAreaSqft(rectangle(20, 10));
    // 200 m^2 = 2152.8 sq ft. Allow 1% for the spherical approximation.
    expect(sqft).toBeGreaterThan(2131);
    expect(sqft).toBeLessThan(2175);
  });

  it("returns 0 for fewer than 3 points", () => {
    expect(polygonAreaSqft(rectangle(20, 10).slice(0, 2))).toBe(0);
  });

  it("round-trips lat/lng through world pixels", () => {
    const point = { lat: 35.2506, lng: -91.7363 };
    const back = worldPixelToLatLng(latLngToWorldPixel(point, 20), 20);
    expect(back.lat).toBeCloseTo(point.lat, 8);
    expect(back.lng).toBeCloseTo(point.lng, 8);
  });

  it("prices a drawn polygon from its measured sq ft", () => {
    const draft = completeDrivewayDraft();
    // About 538 sq ft (50 m^2): Standard.
    const quote = getPressureWashingQuote({
      ...draft,
      driveway: { ...draft.driveway, polygon: rectangle(10, 5), preset: "" },
    });
    expect(quote?.planId).toBe("curb-reset-standard");
  });
});

describe("aerial coverage", () => {
  it("covers Arkansas and not neighboring metros", () => {
    expect(isInsideAerialCoverage({ lat: 35.2506, lng: -91.7363 })).toBe(true);
    expect(isInsideAerialCoverage({ lat: 34.7465, lng: -92.2896 })).toBe(true);
    // Dallas, TX and Kansas City, MO.
    expect(isInsideAerialCoverage({ lat: 32.7767, lng: -96.797 })).toBe(false);
    expect(isInsideAerialCoverage({ lat: 39.0997, lng: -94.5786 })).toBe(false);
  });
});

describe("draft validation", () => {
  it("accepts a complete driveway draft", () => {
    expect(getPressureWashingDetailErrors(completeDrivewayDraft())).toEqual({});
  });

  it("requires the cars-moved confirmation", () => {
    const draft = completeDrivewayDraft();
    const errors = getPressureWashingDetailErrors({
      ...draft,
      driveway: { ...draft.driveway, carsWillBeMoved: false },
    });
    expect(errors["pw.carsWillBeMoved"]).toBeTruthy();
  });

  it("asks for a driveway size when the outline has no area", () => {
    const draft = completeDrivewayDraft();
    const point = { lat: 35.25, lng: -91.74 };
    const errors = getPressureWashingDetailErrors({
      ...draft,
      driveway: {
        ...draft.driveway,
        polygon: [point, point, point],
        preset: "",
      },
    });
    expect(errors["pw.drivewaySize"]).toBeTruthy();
  });

  it("blocks online booking when there is no outdoor spigot", () => {
    const errors = getPressureWashingDetailErrors({
      ...completeDrivewayDraft(),
      spigot: "no",
    });
    expect(errors["pw.spigot"]).toMatch(/call or text/iu);
  });

  it("does not accept gravel as a surface", () => {
    const draft = parsePressureWashingDraft({
      ...completeDrivewayDraft(),
      driveway: { ...completeDrivewayDraft().driveway, surface: "gravel" },
    });
    expect(draft.driveway.surface).toBe("");
    expect(getPressureWashingDetailErrors(draft)["pw.surface"]).toBeTruthy();
  });

  it("requires at least one photo and the prep checklist to confirm", () => {
    const draft = completeDrivewayDraft();
    const noPhotos = getPressureWashingConfirmationErrors(
      { ...draft, prep: allPrepDone },
      0
    );
    expect(noPhotos["pw.photos"]).toBeTruthy();
    expect(noPhotos["pw.prep"]).toBeUndefined();

    const noPrep = getPressureWashingConfirmationErrors(draft, 1);
    expect(noPrep["pw.photos"]).toBeUndefined();
    expect(noPrep["pw.prep"]).toBeTruthy();

    expect(
      getPressureWashingConfirmationErrors({ ...draft, prep: allPrepDone }, 1)
    ).toEqual({});
  });

  it("adds the heavy stain line when stains are Yes and removes it on No", () => {
    const draft = completeDrivewayDraft();
    const withStain = getPressureWashingQuote({
      ...draft,
      driveway: { ...draft.driveway, heavyStains: "yes" },
    });
    expect(withStain?.addOns.map((addOn) => addOn.id)).toContain("heavy-stain");
    expect(withStain?.subtotalCents).toBe(19_900 + 5000);
    expect(getPressureWashingQuote(draft)?.addOns).toEqual([]);
  });
});

describe("property prefill", () => {
  it("fills empty home size and stories from RentCast without overwriting", () => {
    const draft = {
      ...createEmptyPressureWashingDraft(),
      scope: "house" as const,
    };
    const filled = applyPropertyPrefill(draft, {
      fallbackUsed: false,
      homeSqft: 1840,
      lotSizeSqft: 9000,
      stories: 2,
    });
    expect(filled.house.homeSqft).toBe("1840");
    expect(filled.house.stories).toBe("2");
    expect(filled.house.prefillSource).toBe("rentcast");

    const edited = { ...filled, house: { ...filled.house, homeSqft: "2100" } };
    expect(
      applyPropertyPrefill(edited, {
        fallbackUsed: false,
        homeSqft: 1840,
        lotSizeSqft: 9000,
        stories: 2,
      })
    ).toBe(edited);
  });

  it("ignores fallback property data", () => {
    const draft = createEmptyPressureWashingDraft();
    expect(
      applyPropertyPrefill(draft, {
        fallbackUsed: true,
        homeSqft: 1500,
        lotSizeSqft: 9000,
      })
    ).toBe(draft);
  });
});

describe("draft persistence", () => {
  it("round-trips through localStorage and survives bad data", () => {
    window.localStorage.clear();
    const draft = completeDrivewayDraft();
    writeStoredPressureWashingDraft(draft);
    expect(readStoredPressureWashingDraft()).toEqual(draft);

    window.localStorage.setItem(PRESSURE_WASHING_DRAFT_STORAGE_KEY, "{oops");
    expect(readStoredPressureWashingDraft()).toEqual(
      createEmptyPressureWashingDraft()
    );
  });
});

describe("address changes", () => {
  const searcy = { lat: 35.2506, lng: -91.7363 };
  // About 1.1 km north: a different property.
  const elsewhere = { lat: 35.2606, lng: -91.7363 };
  const outline = [
    { lat: 35.2507, lng: -91.7364 },
    { lat: 35.2507, lng: -91.7362 },
    { lat: 35.2505, lng: -91.7362 },
  ];

  const prefilledDraft = (): PressureWashingDraft => ({
    ...createEmptyPressureWashingDraft(),
    addressPoint: searcy,
    driveway: {
      ...createEmptyPressureWashingDraft().driveway,
      polygon: outline,
    },
    house: {
      homeSqft: "1800",
      prefillSource: "rentcast",
      sidingType: "brick",
      stories: "2",
    },
  });

  it("keeps the outline and prefill for the same address", () => {
    const draft = prefilledDraft();
    expect(syncPressureWashingAddress(draft, searcy)).toBe(draft);
  });

  it("drops the old outline and records-based size for a new address", () => {
    const next = syncPressureWashingAddress(prefilledDraft(), elsewhere);
    expect(next.driveway.polygon).toEqual([]);
    expect(next.house).toEqual({
      homeSqft: "",
      prefillSource: "",
      sidingType: "brick",
      stories: "",
    });
    expect(next.addressPoint).toEqual(elsewhere);
  });

  it("keeps values the customer typed", () => {
    const draft = prefilledDraft();
    const typed = {
      ...draft,
      house: { ...draft.house, prefillSource: "manual" as const },
    };
    expect(syncPressureWashingAddress(typed, elsewhere).house.homeSqft).toBe(
      "1800"
    );
  });

  it("drops an outline drawn far from the first address", () => {
    const draft = {
      ...createEmptyPressureWashingDraft(),
      driveway: {
        ...createEmptyPressureWashingDraft().driveway,
        polygon: outline,
      },
    };
    expect(
      syncPressureWashingAddress(draft, elsewhere).driveway.polygon
    ).toEqual([]);
    expect(syncPressureWashingAddress(draft, searcy).driveway.polygon).toEqual(
      outline
    );
  });

  it("rounds fractional stories from property records", () => {
    const property = {
      fallbackUsed: false,
      homeSqft: 1600,
      stories: 1.5,
    } as Parameters<typeof applyPropertyPrefill>[1];
    expect(
      applyPropertyPrefill(createEmptyPressureWashingDraft(), property).house
        .stories
    ).toBe("2");
  });
});

describe("storage errors", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("falls back to an empty draft when storage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    expect(readStoredPressureWashingDraft()).toEqual(
      createEmptyPressureWashingDraft()
    );
  });

  it("ignores write errors", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    expect(() =>
      writeStoredPressureWashingDraft(createEmptyPressureWashingDraft())
    ).not.toThrow();
  });
});
