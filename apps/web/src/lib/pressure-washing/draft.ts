/* eslint-disable promise/prefer-await-to-then -- zod .catch() is a schema fallback, not a promise. */
import {
  calculatePressureWashingQuote,
  DRIVEWAY_PRESETS,
  DRIVEWAY_SURFACES,
  HOUSE_STORIES,
  PRESSURE_WASHING_SCOPES,
  pressureWashingScopeIncludesDriveway,
  pressureWashingScopeIncludesHouse,
  SIDING_TYPES,
} from "@callcastlecare/api";
import type { PressureWashingQuote } from "@callcastlecare/api";
import { z } from "zod";

import type { PropertyEstimate } from "@/components/home/use-radar-address-autocomplete";

import { distanceMeters, polygonAreaSqft } from "./geo";
import type { LatLng } from "./geo";

export const PRESSURE_WASHING_DRAFT_STORAGE_KEY =
  "callcastlecare.pressure-washing-draft.v1";

const emptyable = <T extends readonly [string, ...string[]]>(values: T) =>
  z.union([z.enum(values), z.literal("")]);

const latLngSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const prepChecklistItems = [
  { id: "carsMoved", label: "Cars moved off the driveway" },
  { id: "windowsClosed", label: "Windows and doors closed" },
  { id: "petsInside", label: "Pets inside" },
  { id: "gatesUnlocked", label: "Gates unlocked" },
] as const;

export const MAX_PRESSURE_WASHING_PHOTOS = 12;
export const MAX_PRESSURE_WASHING_POLYGON_VERTICES = 40;
/** Every pressure washing validation key starts with this prefix. */
export const PRESSURE_WASHING_ERROR_PREFIX = "pw.";

const emptyAddOns = { gutterBrightening: false, patio: false, patioSqft: "" };
const emptyDriveway = {
  carsWillBeMoved: false,
  heavyStains: "" as const,
  polygon: [],
  preset: "" as const,
  surface: "" as const,
};
const emptyHouse = {
  homeSqft: "",
  prefillSource: "" as const,
  sidingType: "" as const,
  stories: "" as const,
};
const emptyPrep = {
  carsMoved: false,
  gatesUnlocked: false,
  petsInside: false,
  windowsClosed: false,
};

export const isPressureWashingErrorKey = (key: string) =>
  key.startsWith(PRESSURE_WASHING_ERROR_PREFIX);

export const pressureWashingDraftSchema = z.object({
  addOns: z
    .object({
      gutterBrightening: z.boolean().catch(false),
      patio: z.boolean().catch(false),
      patioSqft: z.string().catch(""),
    })
    .catch(emptyAddOns),
  /** Address point the draft was last used for. Moving it resets address-specific data. */
  addressPoint: latLngSchema.nullable().catch(null),
  driveway: z
    .object({
      carsWillBeMoved: z.boolean().catch(false),
      heavyStains: emptyable(["yes", "no"] as const).catch(""),
      polygon: z
        .array(latLngSchema)
        .max(MAX_PRESSURE_WASHING_POLYGON_VERTICES)
        .catch([]),
      preset: emptyable(DRIVEWAY_PRESETS).catch(""),
      surface: emptyable(DRIVEWAY_SURFACES).catch(""),
    })
    .catch(emptyDriveway),
  house: z
    .object({
      homeSqft: z.string().catch(""),
      prefillSource: emptyable(["rentcast", "manual"] as const).catch(""),
      sidingType: emptyable(SIDING_TYPES).catch(""),
      stories: emptyable(HOUSE_STORIES).catch(""),
    })
    .catch(emptyHouse),
  /**
   * Photo ids + names plus uploaded R2 metadata. File bytes stay in memory for
   * previews (see photo-store.ts); uploaded metadata survives reloads.
   */
  photos: z
    .array(
      z.object({
        id: z.string(),
        mediaAssetId: z.number().int().positive().nullish().catch(null),
        name: z.string(),
        storagePath: z.string().nullish().catch(null),
      })
    )
    .max(MAX_PRESSURE_WASHING_PHOTOS)
    .catch([]),
  prep: z
    .object({
      carsMoved: z.boolean().catch(false),
      gatesUnlocked: z.boolean().catch(false),
      petsInside: z.boolean().catch(false),
      windowsClosed: z.boolean().catch(false),
    })
    .catch(emptyPrep),
  scope: emptyable(PRESSURE_WASHING_SCOPES).catch(""),
  spigot: emptyable(["yes", "no"] as const).catch(""),
});

export type PressureWashingDraft = z.infer<typeof pressureWashingDraftSchema>;

export const createEmptyPressureWashingDraft = (): PressureWashingDraft => ({
  addOns: { ...emptyAddOns },
  addressPoint: null,
  driveway: { ...emptyDriveway, polygon: [] },
  house: { ...emptyHouse },
  photos: [],
  prep: { ...emptyPrep },
  scope: "",
  spigot: "",
});

export const parsePressureWashingDraft = (
  value: unknown
): PressureWashingDraft => {
  const parsed = pressureWashingDraftSchema.safeParse(value);
  return parsed.success ? parsed.data : createEmptyPressureWashingDraft();
};

export const readStoredPressureWashingDraft = (): PressureWashingDraft => {
  if (typeof window === "undefined") {
    return createEmptyPressureWashingDraft();
  }
  try {
    // Storage can throw (Safari private mode, disabled storage), so guard the read too.
    const stored = window.localStorage.getItem(
      PRESSURE_WASHING_DRAFT_STORAGE_KEY
    );
    return stored
      ? parsePressureWashingDraft(JSON.parse(stored))
      : createEmptyPressureWashingDraft();
  } catch {
    return createEmptyPressureWashingDraft();
  }
};

export const writeStoredPressureWashingDraft = (
  draft: PressureWashingDraft
) => {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(
      PRESSURE_WASHING_DRAFT_STORAGE_KEY,
      JSON.stringify(draft)
    );
  } catch {
    // Quota or privacy errors: keep the in-memory draft only.
  }
};

const toPositiveNumber = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

export const getMeasuredDrivewaySqft = (draft: PressureWashingDraft) => {
  if (draft.driveway.polygon.length < 3) {
    return null;
  }
  const sqft = Math.round(polygonAreaSqft(draft.driveway.polygon));
  // A collinear or duplicate-point outline measures 0; treat it as unmeasured.
  return sqft > 0 ? sqft : null;
};

export const getPressureWashingQuote = (
  draft: PressureWashingDraft
): PressureWashingQuote | null => {
  if (!draft.scope) {
    return null;
  }
  return calculatePressureWashingQuote({
    addOns: {
      gutterBrightening: draft.addOns.gutterBrightening,
      patio: draft.addOns.patio,
      patioSqft: toPositiveNumber(draft.addOns.patioSqft) ?? 0,
    },
    driveway: {
      heavyStains: draft.driveway.heavyStains === "yes",
      measuredSqft: getMeasuredDrivewaySqft(draft),
      preset: draft.driveway.preset || null,
    },
    house: {
      homeSqft: toPositiveNumber(draft.house.homeSqft),
      stories: draft.house.stories || null,
    },
    scope: draft.scope,
  });
};

export const includesDriveway = (draft: PressureWashingDraft) =>
  draft.scope !== "" && pressureWashingScopeIncludesDriveway(draft.scope);

export const includesHouse = (draft: PressureWashingDraft) =>
  draft.scope !== "" && pressureWashingScopeIncludesHouse(draft.scope);

/** True when RentCast returned real home size data (not a fallback). */
export const hasPropertyRecord = (property: PropertyEstimate | null) =>
  Boolean(property && !property.fallbackUsed && property.homeSqft);

/** A new address farther than this from the last one counts as a different property. */
const ADDRESS_MOVE_METERS = 60;
/** A drawn outline whose center is farther than this from the address belongs elsewhere. */
const POLYGON_MAX_DISTANCE_METERS = 150;

const polygonCenter = (polygon: readonly LatLng[]): LatLng => ({
  lat: polygon.reduce((sum, point) => sum + point.lat, 0) / polygon.length,
  lng: polygon.reduce((sum, point) => sum + point.lng, 0) / polygon.length,
});

/**
 * Keep address-specific data tied to the current address. When the address moves to
 * a different property, drop the old driveway outline and any house size that came
 * from property records. Values the customer typed stay.
 */
export const syncPressureWashingAddress = (
  draft: PressureWashingDraft,
  point: LatLng | null
): PressureWashingDraft => {
  if (!point) {
    return draft;
  }
  const { polygon } = draft.driveway;
  const samePoint =
    draft.addressPoint?.lat === point.lat &&
    draft.addressPoint?.lng === point.lng;
  if (samePoint) {
    return draft;
  }
  const addressMoved =
    draft.addressPoint !== null &&
    distanceMeters(draft.addressPoint, point) > ADDRESS_MOVE_METERS;
  // Moving to a different property drops the old outline. If no address was
  // recorded yet, only drop an outline clearly drawn around another place.
  const polygonIsElsewhere =
    polygon.length > 0 &&
    (addressMoved ||
      (draft.addressPoint === null &&
        distanceMeters(polygonCenter(polygon), point) >
          POLYGON_MAX_DISTANCE_METERS));
  const clearPrefill = addressMoved && draft.house.prefillSource === "rentcast";
  return {
    ...draft,
    addressPoint: { lat: point.lat, lng: point.lng },
    driveway: polygonIsElsewhere
      ? { ...draft.driveway, polygon: [] }
      : draft.driveway,
    house: clearPrefill
      ? { ...draft.house, homeSqft: "", prefillSource: "", stories: "" }
      : draft.house,
  };
};

/**
 * Prefill home size and stories from RentCast data when the fields are still empty.
 * Never overwrites what the customer typed.
 */
export const applyPropertyPrefill = (
  draft: PressureWashingDraft,
  property: PropertyEstimate | null
): PressureWashingDraft => {
  if (!property || property.fallbackUsed) {
    return draft;
  }
  const nextHouse = { ...draft.house };
  let changed = false;
  if (!nextHouse.homeSqft && property.homeSqft && property.homeSqft > 0) {
    nextHouse.homeSqft = String(Math.round(property.homeSqft));
    changed = true;
  }
  if (!nextHouse.stories && property.stories && property.stories > 0) {
    // RentCast can report fractional stories (e.g. 1.5), so round to a valid choice.
    const roundedStories = Math.max(1, Math.round(property.stories));
    if (roundedStories >= 3) {
      nextHouse.stories = "3+";
    } else {
      nextHouse.stories = roundedStories === 1 ? "1" : "2";
    }
    changed = true;
  }
  if (!changed) {
    return draft;
  }
  return {
    ...draft,
    house: {
      ...nextHouse,
      // Keep "manual" so a later address change never wipes a typed value.
      prefillSource:
        draft.house.prefillSource === "manual" ? "manual" : "rentcast",
    },
  };
};

/**
 * Errors that block leaving the Details step. Spigot "No" always blocks online
 * booking; the UI shows call or text fallback copy instead.
 */
export const getPressureWashingDetailErrors = (draft: PressureWashingDraft) => {
  const errors: Record<string, string> = {};
  if (!draft.scope) {
    errors["pw.scope"] = "Choose what we should wash.";
    return errors;
  }
  if (includesDriveway(draft)) {
    if (!draft.driveway.preset && getMeasuredDrivewaySqft(draft) === null) {
      errors["pw.drivewaySize"] =
        "Draw your driveway or pick a size to see your price.";
    }
    if (!draft.driveway.surface) {
      errors["pw.surface"] = "Choose the driveway surface.";
    }
    if (!draft.driveway.heavyStains) {
      errors["pw.heavyStains"] = "Tell us about heavy stains.";
    }
    if (!draft.driveway.carsWillBeMoved) {
      errors["pw.carsWillBeMoved"] = "Confirm cars will be moved.";
    }
  }
  if (includesHouse(draft)) {
    if (!draft.house.stories) {
      errors["pw.stories"] = "Choose the number of stories.";
    }
    if (
      draft.house.stories !== "3+" &&
      !toPositiveNumber(draft.house.homeSqft)
    ) {
      errors["pw.homeSqft"] = "Enter the home size in sq ft.";
    }
    if (!draft.house.sidingType) {
      errors["pw.sidingType"] = "Choose the siding type.";
    }
  }
  if (draft.addOns.patio && !toPositiveNumber(draft.addOns.patioSqft)) {
    errors["pw.patioSqft"] = "Enter the patio size in sq ft.";
  }
  if (draft.spigot === "") {
    errors["pw.spigot"] = "Tell us if there is a working outdoor spigot.";
  } else if (draft.spigot === "no") {
    errors["pw.spigot"] =
      "We need a working outdoor spigot to book online. Call or text us and we will sort it out.";
  }
  return errors;
};

/** Extra checks before the booking can be confirmed. */
export const getPressureWashingConfirmationErrors = (
  draft: PressureWashingDraft,
  availablePhotoCount: number
) => {
  const errors = getPressureWashingDetailErrors(draft);
  if (availablePhotoCount < 1) {
    errors["pw.photos"] = "Add at least 1 photo before you confirm.";
  }
  const missingPrep = prepChecklistItems.filter(({ id }) => !draft.prep[id]);
  if (missingPrep.length > 0) {
    errors["pw.prep"] = "Check each prep item before you confirm.";
  }
  return errors;
};
