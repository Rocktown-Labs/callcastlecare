/* eslint-disable promise/prefer-await-to-then -- zod .catch() is a schema fallback, not a promise. */
import {
  calculatePressureWashingQuote,
  DRIVEWAY_PRESETS,
  DRIVEWAY_SURFACES,
  HOUSE_STORIES,
  PRESSURE_WASHING_SCOPES,
  SIDING_TYPES,
} from "@callcastlecare/api";
import type { PressureWashingQuote } from "@callcastlecare/api";
import { z } from "zod";

import type { PropertyEstimate } from "@/components/home/use-radar-address-autocomplete";

import { polygonAreaSqft } from "./geo";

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

export type PrepChecklistId = (typeof prepChecklistItems)[number]["id"];

export const pressureWashingDraftSchema = z.object({
  addOns: z.object({
    gutterBrightening: z.boolean().catch(false),
    patio: z.boolean().catch(false),
    patioSqft: z.string().catch(""),
  }),
  driveway: z.object({
    carsWillBeMoved: z.boolean().catch(false),
    heavyStains: emptyable(["yes", "no"] as const).catch(""),
    polygon: z.array(latLngSchema).max(40).catch([]),
    preset: emptyable(DRIVEWAY_PRESETS).catch(""),
    surface: emptyable(DRIVEWAY_SURFACES).catch(""),
  }),
  house: z.object({
    homeSqft: z.string().catch(""),
    prefillSource: emptyable(["rentcast", "manual"] as const).catch(""),
    sidingType: emptyable(SIDING_TYPES).catch(""),
    stories: emptyable(HOUSE_STORIES).catch(""),
  }),
  /** Photo ids + names only. File bytes stay in memory (see photo-store.ts). */
  photos: z
    .array(z.object({ id: z.string(), name: z.string() }))
    .max(12)
    .catch([]),
  prep: z.object({
    carsMoved: z.boolean().catch(false),
    gatesUnlocked: z.boolean().catch(false),
    petsInside: z.boolean().catch(false),
    windowsClosed: z.boolean().catch(false),
  }),
  scope: emptyable(PRESSURE_WASHING_SCOPES).catch(""),
  spigot: emptyable(["yes", "no"] as const).catch(""),
});

export type PressureWashingDraft = z.infer<typeof pressureWashingDraftSchema>;

export const createEmptyPressureWashingDraft = (): PressureWashingDraft => ({
  addOns: { gutterBrightening: false, patio: false, patioSqft: "" },
  driveway: {
    carsWillBeMoved: false,
    heavyStains: "",
    polygon: [],
    preset: "",
    surface: "",
  },
  house: { homeSqft: "", prefillSource: "", sidingType: "", stories: "" },
  photos: [],
  prep: {
    carsMoved: false,
    gatesUnlocked: false,
    petsInside: false,
    windowsClosed: false,
  },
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
  const stored = window.localStorage.getItem(
    PRESSURE_WASHING_DRAFT_STORAGE_KEY
  );
  if (!stored) {
    return createEmptyPressureWashingDraft();
  }
  try {
    return parsePressureWashingDraft(JSON.parse(stored));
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
  window.localStorage.setItem(
    PRESSURE_WASHING_DRAFT_STORAGE_KEY,
    JSON.stringify(draft)
  );
};

const toPositiveNumber = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

export const getMeasuredDrivewaySqft = (draft: PressureWashingDraft) => {
  if (draft.driveway.polygon.length < 3) {
    return null;
  }
  return Math.round(polygonAreaSqft(draft.driveway.polygon));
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
  draft.scope === "driveway" || draft.scope === "both";

export const includesHouse = (draft: PressureWashingDraft) =>
  draft.scope === "house" || draft.scope === "both";

/** True when RentCast returned real home size data (not a fallback). */
export const hasPropertyRecord = (property: PropertyEstimate | null) =>
  Boolean(property && !property.fallbackUsed && property.homeSqft);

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
    nextHouse.stories =
      property.stories >= 3 ? "3+" : (String(property.stories) as "1" | "2");
    changed = true;
  }
  if (!changed) {
    return draft;
  }
  return {
    ...draft,
    house: { ...nextHouse, prefillSource: "rentcast" },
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
