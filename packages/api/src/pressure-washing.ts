import { STANDARD_DEPOSIT_CENTS } from "./pricing";

/**
 * CastleCare Pressure Washing pricing.
 *
 * Every amount is integer cents. Fixed tiers are prices, not estimates.
 * Only the custom path is a quote, and it charges the standard deposit today.
 */

export const PRESSURE_WASHING_SCOPES = ["driveway", "house", "both"] as const;
export type PressureWashingScope = (typeof PRESSURE_WASHING_SCOPES)[number];

export const PRESSURE_WASHING_SIZE_TIERS = [
  "small",
  "standard",
  "large",
] as const;
export type PressureWashingSizeTier =
  (typeof PRESSURE_WASHING_SIZE_TIERS)[number];
export type PressureWashingTier = PressureWashingSizeTier | "custom";

export const DRIVEWAY_SURFACES = ["concrete", "asphalt", "pavers"] as const;
export type DrivewaySurface = (typeof DRIVEWAY_SURFACES)[number];

export const SIDING_TYPES = [
  "vinyl",
  "brick",
  "stucco",
  "wood",
  "fiber-cement",
  "other",
] as const;
export type SidingType = (typeof SIDING_TYPES)[number];

export const HOUSE_STORIES = ["1", "2", "3+"] as const;
export type HouseStories = (typeof HOUSE_STORIES)[number];

/** No-draw driveway sizes. "not-sure" prices as Standard until photos confirm. */
export const DRIVEWAY_PRESETS = [
  "one-car",
  "two-car",
  "three-car",
  "not-sure",
] as const;
export type DrivewayPreset = (typeof DRIVEWAY_PRESETS)[number];

export const DRIVEWAY_PRESET_TIERS = {
  "not-sure": "standard",
  "one-car": "small",
  "three-car": "large",
  "two-car": "standard",
} as const satisfies Record<DrivewayPreset, PressureWashingSizeTier>;

export const DRIVEWAY_TIER_CENTS = {
  large: 27_900,
  small: 14_900,
  standard: 19_900,
} as const satisfies Record<PressureWashingSizeTier, number>;

export const HOUSE_TIER_CENTS = {
  large: 42_900,
  small: 24_900,
  standard: 32_900,
} as const satisfies Record<PressureWashingSizeTier, number>;

export const DRIVEWAY_CUSTOM_RATE_CENTS_PER_SQFT = 30;
export const PRESSURE_WASHING_CUSTOM_DEPOSIT_CENTS = STANDARD_DEPOSIT_CENTS;

export const PATIO_BASE_CENTS = 7900;
export const PATIO_INCLUDED_SQFT = 300;
export const PATIO_EXTRA_CENTS_PER_SQFT = 30;
export const GUTTER_BRIGHTENING_CENTS = 7900;
export const HEAVY_STAIN_CENTS = 5000;

/** Mixed-size Full Castle Exterior: 15% off separate prices, rounded to whole dollars. */
export const FULL_CASTLE_MIXED_DISCOUNT_PERCENT = 15;

/** Flat Full Castle Exterior prices when both sides are the same size. */
const SAME_SIZE_PACKAGE_CENTS = {
  large: 59_900,
  small: 34_900,
  standard: 44_900,
} as const satisfies Record<PressureWashingSizeTier, number>;

/**
 * Price for a Full Castle Exterior package. Mixed-size pairs use the 15% formula.
 * Same-size pairs use flat package prices that are intentionally not 15% off.
 */
export const getMixedPackageCents = (
  drivewayTier: PressureWashingSizeTier,
  houseTier: PressureWashingSizeTier
) => {
  if (drivewayTier === houseTier) {
    return SAME_SIZE_PACKAGE_CENTS[drivewayTier];
  }
  const drivewayDollars = DRIVEWAY_TIER_CENTS[drivewayTier] / 100;
  const houseDollars = HOUSE_TIER_CENTS[houseTier] / 100;
  // Integer math equivalent of Math.round((d + h) * 0.85) * 100 without float drift.
  const discountedDollars = Math.round(
    ((drivewayDollars + houseDollars) *
      (100 - FULL_CASTLE_MIXED_DISCOUNT_PERCENT)) /
      100
  );
  return discountedDollars * 100;
};

export const PRESSURE_WASHING_PLAN_PRICES = {
  "curb-reset-custom": PRESSURE_WASHING_CUSTOM_DEPOSIT_CENTS,
  "curb-reset-large": DRIVEWAY_TIER_CENTS.large,
  "curb-reset-small": DRIVEWAY_TIER_CENTS.small,
  "curb-reset-standard": DRIVEWAY_TIER_CENTS.standard,
  "full-castle-exterior-custom": PRESSURE_WASHING_CUSTOM_DEPOSIT_CENTS,
  "full-castle-exterior-large-large": SAME_SIZE_PACKAGE_CENTS.large,
  "full-castle-exterior-large-small": getMixedPackageCents("large", "small"),
  "full-castle-exterior-large-standard": getMixedPackageCents(
    "large",
    "standard"
  ),
  "full-castle-exterior-small-large": getMixedPackageCents("small", "large"),
  "full-castle-exterior-small-small": SAME_SIZE_PACKAGE_CENTS.small,
  "full-castle-exterior-small-standard": getMixedPackageCents(
    "small",
    "standard"
  ),
  "full-castle-exterior-standard-large": getMixedPackageCents(
    "standard",
    "large"
  ),
  "full-castle-exterior-standard-small": getMixedPackageCents(
    "standard",
    "small"
  ),
  "full-castle-exterior-standard-standard": SAME_SIZE_PACKAGE_CENTS.standard,
  "house-refresh-custom": PRESSURE_WASHING_CUSTOM_DEPOSIT_CENTS,
  "house-refresh-large": HOUSE_TIER_CENTS.large,
  "house-refresh-small": HOUSE_TIER_CENTS.small,
  "house-refresh-standard": HOUSE_TIER_CENTS.standard,
} as const;

export type PressureWashingPlanId = keyof typeof PRESSURE_WASHING_PLAN_PRICES;

export const PRESSURE_WASHING_PLAN_NAMES = {
  curbReset: "Curb Reset",
  fullCastleExterior: "Full Castle Exterior",
  houseRefresh: "House Refresh",
} as const;

const tierLabels = {
  custom: "Custom",
  large: "Large",
  small: "Small",
  standard: "Standard",
} as const satisfies Record<PressureWashingTier, string>;

export const getPressureWashingPlanLabel = (planId: PressureWashingPlanId) => {
  if (planId.startsWith("curb-reset-")) {
    const tier = planId.replace("curb-reset-", "") as PressureWashingTier;
    return `${PRESSURE_WASHING_PLAN_NAMES.curbReset} ${tierLabels[tier]}`;
  }
  if (planId.startsWith("house-refresh-")) {
    const tier = planId.replace("house-refresh-", "") as PressureWashingTier;
    return `${PRESSURE_WASHING_PLAN_NAMES.houseRefresh} ${tierLabels[tier]}`;
  }
  const [drivewayTier, houseTier] = planId
    .replace("full-castle-exterior-", "")
    .split("-") as [PressureWashingTier, PressureWashingTier | undefined];
  if (!houseTier || houseTier === drivewayTier) {
    return `${PRESSURE_WASHING_PLAN_NAMES.fullCastleExterior} ${tierLabels[drivewayTier]}`;
  }
  return `${PRESSURE_WASHING_PLAN_NAMES.fullCastleExterior} (${tierLabels[drivewayTier]} driveway, ${tierLabels[houseTier]} house)`;
};

/** Driveway sq ft tiers: <=400 Small, 401-700 Standard, 701-1000 Large, >1000 Custom. */
export const getDrivewayTierForSqft = (sqft: number): PressureWashingTier => {
  const rounded = Math.round(sqft);
  if (rounded <= 400) {
    return "small";
  }
  if (rounded <= 700) {
    return "standard";
  }
  if (rounded <= 1000) {
    return "large";
  }
  return "custom";
};

/**
 * House soft wash tiers.
 * 3+ stories or >3000 sq ft: Custom.
 * 2 stories: <=2000 Standard, 2001-3000 Large.
 * 1 story: <=1500 Small, 1501-2200 Standard, 2201-3000 Large.
 */
export const getHouseTier = (
  homeSqft: number,
  stories: HouseStories
): PressureWashingTier => {
  const rounded = Math.round(homeSqft);
  if (stories === "3+" || rounded > 3000) {
    return "custom";
  }
  if (stories === "2") {
    return rounded <= 2000 ? "standard" : "large";
  }
  if (rounded <= 1500) {
    return "small";
  }
  if (rounded <= 2200) {
    return "standard";
  }
  return "large";
};

export const getPatioAddOnCents = (patioSqft: number) => {
  const safeSqft = Number.isFinite(patioSqft) ? Math.round(patioSqft) : 0;
  return (
    PATIO_BASE_CENTS +
    Math.max(0, safeSqft - PATIO_INCLUDED_SQFT) * PATIO_EXTRA_CENTS_PER_SQFT
  );
};

export const getPressureWashingPlanId = (
  scope: PressureWashingScope,
  drivewayTier: PressureWashingTier | null,
  houseTier: PressureWashingTier | null
): PressureWashingPlanId | null => {
  if (scope === "driveway") {
    return drivewayTier ? `curb-reset-${drivewayTier}` : null;
  }
  if (scope === "house") {
    return houseTier ? `house-refresh-${houseTier}` : null;
  }
  if (!drivewayTier || !houseTier) {
    return null;
  }
  if (drivewayTier === "custom" || houseTier === "custom") {
    return "full-castle-exterior-custom";
  }
  return `full-castle-exterior-${drivewayTier}-${houseTier}`;
};

export interface PressureWashingQuoteInput {
  addOns: {
    gutterBrightening: boolean;
    patio: boolean;
    patioSqft: number;
  };
  driveway: {
    heavyStains: boolean;
    measuredSqft: number | null;
    preset: DrivewayPreset | null;
  };
  house: {
    homeSqft: number | null;
    stories: HouseStories | null;
  };
  scope: PressureWashingScope;
}

export interface PressureWashingAddOn {
  cents: number;
  id: "gutter-brightening" | "heavy-stain" | "patio";
  label: string;
  note: string;
}

export interface PressureWashingQuote {
  addOnCents: number;
  addOns: PressureWashingAddOn[];
  /** Custom driveway reference amount at $0.30 per sq ft. Confirmed from photos. */
  customReferenceCents: number | null;
  drivewayTier: PressureWashingTier | null;
  houseTier: PressureWashingTier | null;
  isCustom: boolean;
  /** Human-readable package math for mixed Full Castle Exterior sizes. */
  packageMath: string | null;
  planCents: number;
  planId: PressureWashingPlanId;
  planLabel: string;
  /** Sum of separate driveway and house prices when both are fixed tiers. */
  separateCents: number | null;
  savingsCents: number;
  subtotalCents: number;
}

const resolveDrivewayTier = (
  driveway: PressureWashingQuoteInput["driveway"]
): PressureWashingTier | null => {
  if (
    driveway.measuredSqft !== null &&
    Number.isFinite(driveway.measuredSqft) &&
    driveway.measuredSqft > 0
  ) {
    return getDrivewayTierForSqft(driveway.measuredSqft);
  }
  return driveway.preset ? DRIVEWAY_PRESET_TIERS[driveway.preset] : null;
};

const resolveHouseTier = (
  house: PressureWashingQuoteInput["house"]
): PressureWashingTier | null => {
  if (house.stories === "3+") {
    return "custom";
  }
  if (
    !house.stories ||
    house.homeSqft === null ||
    !Number.isFinite(house.homeSqft) ||
    house.homeSqft <= 0
  ) {
    return null;
  }
  return getHouseTier(house.homeSqft, house.stories);
};

// Whole dollars stay short ("$149"); anything with cents shows both digits ("$0.30").
const formatDollars = (cents: number) =>
  `$${(cents / 100).toLocaleString("en-US", {
    maximumFractionDigits: 2,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  })}`;

const MIXED_PACKAGE_MULTIPLIER =
  (100 - FULL_CASTLE_MIXED_DISCOUNT_PERCENT) / 100;

/** Single source of truth for which sides of the property a scope covers. */
export const pressureWashingScopeIncludesDriveway = (
  scope: PressureWashingScope
) => scope !== "house";

export const pressureWashingScopeIncludesHouse = (
  scope: PressureWashingScope
) => scope !== "driveway";

// eslint-disable-next-line complexity -- Flat pricing rules read better in one place than split across helpers.
export const calculatePressureWashingQuote = (
  input: PressureWashingQuoteInput
): PressureWashingQuote | null => {
  const includesDriveway = pressureWashingScopeIncludesDriveway(input.scope);
  const includesHouse = pressureWashingScopeIncludesHouse(input.scope);
  const drivewayTier = includesDriveway
    ? resolveDrivewayTier(input.driveway)
    : null;
  const houseTier = includesHouse ? resolveHouseTier(input.house) : null;
  const planId = getPressureWashingPlanId(input.scope, drivewayTier, houseTier);
  if (!planId) {
    return null;
  }

  const isCustom = planId.endsWith("-custom");
  const planCents = PRESSURE_WASHING_PLAN_PRICES[planId];

  let separateCents: number | null = null;
  let packageMath: string | null = null;
  if (
    input.scope === "both" &&
    !isCustom &&
    drivewayTier &&
    houseTier &&
    drivewayTier !== "custom" &&
    houseTier !== "custom"
  ) {
    const drivewayCents = DRIVEWAY_TIER_CENTS[drivewayTier];
    const houseCents = HOUSE_TIER_CENTS[houseTier];
    separateCents = drivewayCents + houseCents;
    packageMath =
      drivewayTier === houseTier
        ? `${formatDollars(drivewayCents)} + ${formatDollars(houseCents)} = ${formatDollars(separateCents)} separate. Package price ${formatDollars(planCents)}.`
        : `(${formatDollars(drivewayCents)} + ${formatDollars(houseCents)}) x ${MIXED_PACKAGE_MULTIPLIER} = ${formatDollars(planCents)}, rounded to the nearest dollar.`;
  }

  const addOns: PressureWashingAddOn[] = [];
  if (input.addOns.patio) {
    const patioSqft = Number.isFinite(input.addOns.patioSqft)
      ? Math.max(0, Math.round(input.addOns.patioSqft))
      : 0;
    addOns.push({
      cents: getPatioAddOnCents(patioSqft),
      id: "patio",
      label: "Back patio",
      note:
        patioSqft > PATIO_INCLUDED_SQFT
          ? `${patioSqft} sq ft. First ${PATIO_INCLUDED_SQFT} sq ft included, then ${formatDollars(PATIO_EXTRA_CENTS_PER_SQFT)} per sq ft.`
          : `Up to ${PATIO_INCLUDED_SQFT} sq ft.`,
    });
  }
  if (includesHouse && input.addOns.gutterBrightening) {
    addOns.push({
      cents: GUTTER_BRIGHTENING_CENTS,
      id: "gutter-brightening",
      label: "Gutter exterior brightening",
      note: "Outside face of gutters only. No interior cleanout.",
    });
  }
  if (includesDriveway && input.driveway.heavyStains) {
    addOns.push({
      cents: HEAVY_STAIN_CENTS,
      id: "heavy-stain",
      label: "Heavy stain treatment",
      note: "Confirmed from photos. Removed before the final invoice if photos show light staining.",
    });
  }

  let addOnCents = 0;
  for (const addOn of addOns) {
    addOnCents += addOn.cents;
  }

  const measuredSqft = input.driveway.measuredSqft ?? 0;
  const customReferenceCents =
    includesDriveway && drivewayTier === "custom" && measuredSqft > 0
      ? Math.round(measuredSqft) * DRIVEWAY_CUSTOM_RATE_CENTS_PER_SQFT
      : null;

  return {
    addOnCents,
    addOns,
    customReferenceCents,
    drivewayTier,
    houseTier,
    isCustom,
    packageMath,
    planCents,
    planId,
    planLabel: getPressureWashingPlanLabel(planId),
    savingsCents: separateCents === null ? 0 : separateCents - planCents,
    separateCents,
    subtotalCents: planCents + addOnCents,
  };
};
