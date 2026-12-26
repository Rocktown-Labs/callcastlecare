import type {
  CheckoutPreviewItemInput,
  CheckoutPreviewLineItem,
  CheckoutPreviewRequest,
  PressureWashingItemInput,
  TimingType,
} from "@callcastlecare/api";
import {
  COMBO_SUBSCRIPTION_PRICES,
  HOME_PREORDER_DEPOSIT_CENTS,
  LAUNDRY_PLAN_LABELS,
  LAUNDRY_PLAN_PRICES,
  LAWNCARE_PLAN_LABELS,
  LAWNCARE_PLAN_PRICES,
  TECHNOLOGY_FEE_CENTS,
  WINDOW_WASHING_SUBSCRIPTION_PRICES,
  calculatePressureWashingQuote,
  calculateTravelFeeCents,
  calculateWindowWashingQuote,
  getCheckoutDepositCents,
  getLawncarePricingTier,
  getRecurringServiceUnits,
  requiresUpfrontPayFull,
} from "@callcastlecare/api";
import {
  getHomePriceCents,
  homeConfigurationSchema,
  homeModels,
} from "@callcastlecare/api/homes";
import type { HomeConfiguration } from "@callcastlecare/api/homes";

type PricingTier = "custom" | "large" | "medium" | "small";

const getHomeModelName = (configuration: HomeConfiguration) =>
  homeModels.find((model) => model.id === configuration.model)?.name ??
  configuration.model;

export const hasHomePreorderItem = (
  items: readonly Pick<CheckoutPreviewItemInput, "itemKind">[]
) => items.some((item) => item.itemKind === "home_preorder");

export const isHomesOnlyCheckout = (
  items: readonly Pick<CheckoutPreviewItemInput, "itemKind">[]
) =>
  items.length > 0 && items.every((item) => item.itemKind === "home_preorder");

export type CheckoutServiceType =
  | "lawncare"
  | "laundry"
  | "pressure_washing"
  | "window_washing";

const EARTH_RADIUS_METERS = 6_371_008.8;
const SQFT_PER_SQ_METER = 10.763910416709722;

const polygonAreaSqft = (
  ring: readonly { lat: number; lng: number }[]
): number => {
  if (ring.length < 3) {
    return 0;
  }
  let total = 0;
  for (const [index, lower] of ring.entries()) {
    const middle = ring[(index + 1) % ring.length];
    const upper = ring[(index + 2) % ring.length];
    if (!(lower && middle && upper)) {
      continue;
    }
    total +=
      (((upper.lng - lower.lng) * Math.PI) / 180) *
      Math.sin((middle.lat * Math.PI) / 180);
  }
  return (
    Math.abs((total * EARTH_RADIUS_METERS * EARTH_RADIUS_METERS) / 2) *
    SQFT_PER_SQ_METER
  );
};

export const resolvePressureWashingDetails = (
  input: PressureWashingItemInput,
  options?: { removeProvisionalStainFee?: boolean }
) => {
  const polygon = input.drivewayPolygon ?? [];
  let measuredSqft: number | null = null;
  if (polygon.length >= 3) {
    measuredSqft = Math.round(polygonAreaSqft(polygon)) || null;
  } else if (typeof input.drivewaySqft === "number" && input.drivewaySqft > 0) {
    measuredSqft = Math.round(input.drivewaySqft);
  }
  const heavyStains =
    input.heavyStainTreatment === true &&
    options?.removeProvisionalStainFee !== true;
  const patioSqft = Math.max(0, Math.round(input.patioSqft ?? 0));
  const quote = calculatePressureWashingQuote({
    addOns: {
      gutterBrightening: input.gutterBrightening === true,
      patio: patioSqft > 0,
      patioSqft,
    },
    driveway: {
      heavyStains,
      measuredSqft,
      preset: input.drivewayPreset ?? null,
    },
    house: {
      homeSqft: input.houseSqft ?? null,
      stories: input.houseStories ?? null,
    },
    scope: input.scope,
  });
  if (!quote) {
    return null;
  }
  return {
    metadata: {
      ...input,
      addOns: quote.addOns,
      drivewayTier: quote.drivewayTier,
      heavyStainTreatment: heavyStains,
      houseTier: quote.houseTier,
      isCustom: quote.isCustom,
      measuredDrivewaySqft: measuredSqft ?? input.drivewaySqft ?? null,
      planCents: quote.planCents,
      planId: quote.planId,
      planLabel: quote.planLabel,
      provisionalStainFeeWaived: options?.removeProvisionalStainFee === true,
      quote,
      subtotalCents: quote.subtotalCents,
    },
    quote,
  };
};

const comboServiceTypes = {
  "bi-weekly-royal-duo": ["lawncare", "laundry"],
  "crown-estate-trio": ["lawncare", "laundry", "window_washing"],
  "crown-estate-trio-deluxe": ["lawncare", "laundry", "window_washing"],
  "monthly-castle-care": ["lawncare", "window_washing"],
  "royal-linen-panes-duo": ["laundry", "window_washing"],
} as const satisfies Record<string, readonly CheckoutServiceType[]>;

export const getComboServiceTypes = (planId: string) => {
  const combo = Object.entries(comboServiceTypes).find(
    ([prefix]) => planId === prefix || planId.startsWith(`${prefix}-`)
  );
  return combo?.[1] ?? null;
};

const recurringPlanPrefixes = [
  "groundskeeper-bi-weekly",
  "groundskeeper-monthly",
  "royal-pane-bi-annual",
  "royal-pane-monthly",
  "royal-wash-supreme",
] as const;

export const getComboPricingTier = (planId: string): PricingTier => {
  if (planId.endsWith("-large")) {
    return "large";
  }
  if (planId.endsWith("-medium")) {
    return "medium";
  }
  return "small";
};

export const isRecurringPlanId = (planId: string) =>
  getComboServiceTypes(planId) !== null ||
  recurringPlanPrefixes.some(
    (prefix) => planId === prefix || planId.startsWith(`${prefix}-`)
  );

export const isRecurringCheckoutItem = (item: CheckoutPreviewItemInput) =>
  item.isSubscription === true ||
  (typeof item.planId === "string" && isRecurringPlanId(item.planId));

interface ParsedPlanPrice {
  basePriceCents: number;
  label: string;
  comboServiceTypes?: readonly CheckoutServiceType[];
  pricingTier?: PricingTier;
  serviceType?: "combo" | CheckoutServiceType;
  serviceUnits?: ReturnType<typeof getRecurringServiceUnits>;
  homeConfiguration?: HomeConfiguration;
  pressureWashingMetadata?: Record<string, unknown>;
  windowWashingQuote?: ReturnType<typeof calculateWindowWashingQuote>;
}

const getComboPlanPrice = (
  planId: string | undefined
): ParsedPlanPrice | null => {
  if (!planId || !(planId in COMBO_SUBSCRIPTION_PRICES)) {
    return null;
  }
  const comboPlanId = planId as keyof typeof COMBO_SUBSCRIPTION_PRICES;
  const comboLabels = {
    "bi-weekly-royal-duo-large": "Bi-Weekly Royal Duo Large",
    "bi-weekly-royal-duo-medium": "Bi-Weekly Royal Duo Medium",
    "bi-weekly-royal-duo-small": "Bi-Weekly Royal Duo Small",
    "crown-estate-trio-deluxe-large": "Crown Estate Trio Deluxe Large",
    "crown-estate-trio-deluxe-medium": "Crown Estate Trio Deluxe Medium",
    "crown-estate-trio-deluxe-small": "Crown Estate Trio Deluxe Small",
    "crown-estate-trio-large": "Crown Estate Trio Large",
    "crown-estate-trio-medium": "Crown Estate Trio Medium",
    "crown-estate-trio-small": "Crown Estate Trio Small",
    "monthly-castle-care-large": "Monthly CastleCare Large",
    "monthly-castle-care-medium": "Monthly CastleCare Medium",
    "monthly-castle-care-small": "Monthly CastleCare Small",
    "royal-linen-panes-duo": "Royal Linen & Panes Duo",
  } as const satisfies Record<keyof typeof COMBO_SUBSCRIPTION_PRICES, string>;

  return {
    basePriceCents: COMBO_SUBSCRIPTION_PRICES[comboPlanId],
    comboServiceTypes: getComboServiceTypes(comboPlanId) ?? undefined,
    label: comboLabels[comboPlanId],
    pricingTier: getComboPricingTier(comboPlanId),
    serviceType: "combo",
    serviceUnits: getRecurringServiceUnits(comboPlanId),
  };
};

const parsePlanPrice = (item: CheckoutPreviewItemInput): ParsedPlanPrice => {
  const comboPrice = getComboPlanPrice(item.planId);
  if (comboPrice) {
    return comboPrice;
  }

  if (item.itemKind === "window_washing") {
    if (
      item.planId === "royal-pane-monthly" ||
      item.planId === "royal-pane-bi-annual"
    ) {
      return {
        basePriceCents: WINDOW_WASHING_SUBSCRIPTION_PRICES[item.planId],
        label:
          item.planId === "royal-pane-bi-annual"
            ? "Royal Pane Bi-Annual Detail"
            : "Royal Pane Monthly",
        serviceType: "window_washing",
        serviceUnits: getRecurringServiceUnits(item.planId),
      };
    }

    const quote = calculateWindowWashingQuote({
      cleanScreens: item.cleanScreens ?? false,
      livingArea: item.livingArea ?? 1400,
      packageType: item.packageType ?? "EXTERIOR_ONLY",
      paneCount: item.paneCount,
      propertyType: item.propertyType ?? "residential",
      stories: item.stories ?? 1,
    });
    return {
      basePriceCents: quote.cents.finalPriceCents,
      label: `Window Washing - ${item.packageType === "FULL_SERVICE" ? "Inside & Out" : "Exterior Only"} (${quote.estimatedPanes} panes)`,
      serviceType: "window_washing",
      windowWashingQuote: quote,
    };
  }

  if (item.itemKind === "home_preorder") {
    const configuration = homeConfigurationSchema.parse(item.homeConfiguration);
    return {
      basePriceCents: HOME_PREORDER_DEPOSIT_CENTS,
      homeConfiguration: configuration,
      label: `CastleCare Homes ${getHomeModelName(configuration)} preorder deposit`,
    };
  }

  if (item.itemKind === "pressure_washing") {
    if (!item.pressureWashing) {
      throw new Error("Pressure washing details are required");
    }
    const resolved = resolvePressureWashingDetails(item.pressureWashing);
    if (!resolved) {
      throw new Error("Choose a pressure washing scope and size");
    }
    return {
      basePriceCents: resolved.quote.subtotalCents,
      label: `Pressure Washing - ${resolved.quote.planLabel}`,
      pressureWashingMetadata: resolved.metadata,
      serviceType: "pressure_washing",
    };
  }

  if (!item.planId) {
    throw new Error(`planId is required for ${item.itemKind}`);
  }

  if (item.itemKind === "lawncare") {
    const lawncarePrice =
      LAWNCARE_PLAN_PRICES[item.planId as keyof typeof LAWNCARE_PLAN_PRICES];

    if (!lawncarePrice) {
      throw new Error(`Unknown lawncare plan id: ${item.planId}`);
    }

    const planId = item.planId as keyof typeof LAWNCARE_PLAN_PRICES;
    const pricingTier = getLawncarePricingTier(planId);

    return {
      basePriceCents: lawncarePrice,
      label: LAWNCARE_PLAN_LABELS[planId],
      pricingTier,
      serviceType: "lawncare",
      serviceUnits: getRecurringServiceUnits(item.planId),
    };
  }

  const laundryPrice =
    LAUNDRY_PLAN_PRICES[item.planId as keyof typeof LAUNDRY_PLAN_PRICES];

  if (!laundryPrice) {
    throw new Error(`Unknown laundry plan id: ${item.planId}`);
  }

  return {
    basePriceCents: laundryPrice,
    label: LAUNDRY_PLAN_LABELS[item.planId as keyof typeof LAUNDRY_PLAN_LABELS],
    serviceType: "laundry",
    serviceUnits: getRecurringServiceUnits(item.planId),
  };
};

const normalizeTiming = (
  inputTimingType: TimingType | undefined,
  scheduledStartAt: string | undefined
): TimingType => {
  if (inputTimingType) {
    return inputTimingType;
  }

  if (scheduledStartAt) {
    return "scheduled";
  }

  return "asap";
};

export interface ComputedCheckout {
  depositCents: number;
  hasCustomQuote: boolean;
  /** Every item is a CastleCare Homes preorder deposit. */
  isHomesOnly: boolean;
  lineItems: CheckoutPreviewLineItem[];
  remainingBalanceCents: number;
  requiresFullPayment: boolean;
  subtotalCents: number;
  technologyFeeCents: number;
  tipAmountCents: number;
  totalCents: number;
  travelFeeCents: number;
}

const isCustomPressureWashingLineItem = (lineItem: CheckoutPreviewLineItem) => {
  if (lineItem.itemKind !== "pressure_washing") {
    return false;
  }
  const { pressureWashing } = lineItem.metadata;
  return Boolean(
    pressureWashing &&
    typeof pressureWashing === "object" &&
    (pressureWashing as { isCustom?: unknown }).isCustom === true
  );
};

const getCheckoutLineItem = (
  item: CheckoutPreviewItemInput
): CheckoutPreviewLineItem => {
  const parsed = parsePlanPrice(item);
  const tipAmountCents = Math.max(0, item.tipAmountCents ?? 0);
  const quantity = 1;

  return {
    basePriceCents: parsed.basePriceCents,
    itemKind: item.itemKind,
    label: parsed.label,
    metadata: {
      comboServiceTypes: parsed.comboServiceTypes ?? null,
      homeConfiguration: parsed.homeConfiguration ?? null,
      // Set only by the server when the checkout session is reserved; a
      // client-supplied quote id could point at another customer's quote.
      homeQuoteId: null,
      homeTotalPriceCents: parsed.homeConfiguration
        ? getHomePriceCents(parsed.homeConfiguration)
        : null,
      planId: item.planId ?? null,
      pressureWashing: parsed.pressureWashingMetadata ?? null,
      pricingTier: parsed.pricingTier ?? null,
      scheduledEndAt: item.scheduledEndAt ?? null,
      scheduledStartAt: item.scheduledStartAt ?? null,
      serviceDetails: item.serviceDetails ?? null,
      serviceType: parsed.serviceType ?? null,
      serviceUnits: parsed.serviceUnits ?? null,
      siteNotes: item.siteNotes ?? null,
      timingType: normalizeTiming(item.timingType, item.scheduledStartAt),
    },
    planId: item.planId,
    quantity,
    tipAmountCents,
    totalPriceCents: parsed.basePriceCents * quantity + tipAmountCents,
  };
};

const getResolvedTravel = (input: CheckoutPreviewRequest) =>
  calculateTravelFeeCents({
    distanceMiles: input.travelDistanceMiles,
    stateCode: input.travelStateCode,
  });

export const computeCheckoutPreview = (
  input: CheckoutPreviewRequest
): ComputedCheckout => {
  const lineItems = input.items.map(getCheckoutLineItem);
  const hasCustomQuote = lineItems.some(isCustomPressureWashingLineItem);
  const subtotalCents = lineItems.reduce(
    (sum, item) => sum + item.basePriceCents * item.quantity,
    0
  );
  // A home preorder is a fixed deposit: service fees and travel never apply.
  const homesOnly = isHomesOnlyCheckout(input.items);
  const technologyFeeCents = homesOnly ? 0 : TECHNOLOGY_FEE_CENTS;
  if (!homesOnly) {
    lineItems.push({
      basePriceCents: technologyFeeCents,
      itemKind: "lawncare",
      label: "Technology fee",
      metadata: { serviceType: "fee" },
      planId: "technology-fee",
      quantity: 1,
      tipAmountCents: 0,
      totalPriceCents: technologyFeeCents,
    });
  }

  const resolvedTravel = getResolvedTravel(input);
  const travelFeeCents = homesOnly ? 0 : resolvedTravel.feeCents;
  if (travelFeeCents > 0) {
    lineItems.push({
      basePriceCents: travelFeeCents,
      itemKind: "lawncare",
      label:
        resolvedTravel.feeKind === "out_of_state"
          ? "Travel fee (out of state)"
          : "Travel fee (in state)",
      metadata: {
        distanceMiles: input.travelDistanceMiles ?? null,
        feeKind: resolvedTravel.feeKind,
        serviceType: "fee",
      },
      planId:
        resolvedTravel.feeKind === "out_of_state"
          ? "travel-fee-out-of-state"
          : "travel-fee-in-state",
      quantity: 1,
      tipAmountCents: 0,
      totalPriceCents: travelFeeCents,
    });
  }

  // Home deposits are fixed; the request schema also rejects tips for them.
  const tipAmountCents = homesOnly
    ? 0
    : Math.max(
        0,
        input.tipAmountCents ??
          lineItems.reduce((sum, item) => sum + item.tipAmountCents, 0)
      );
  const hasItemTip = input.items.some((item) => item.tipAmountCents);
  if (tipAmountCents > 0 && !hasItemTip) {
    lineItems.push({
      basePriceCents: 0,
      itemKind: "lawncare",
      label: "Tip",
      metadata: { serviceType: "tip" },
      planId: "tip",
      quantity: 1,
      tipAmountCents,
      totalPriceCents: tipAmountCents,
    });
  }

  const totalCents =
    subtotalCents + technologyFeeCents + travelFeeCents + tipAmountCents;
  // The whole home preorder deposit is due today.
  const depositCents = homesOnly
    ? totalCents
    : getCheckoutDepositCents(totalCents);

  return {
    depositCents,
    hasCustomQuote,
    isHomesOnly: homesOnly,
    lineItems,
    remainingBalanceCents: totalCents - depositCents,
    // Custom pressure washing quotes only collect the standard deposit today;
    // the final price is confirmed from photos before invoicing the balance.
    requiresFullPayment:
      homesOnly || (!hasCustomQuote && requiresUpfrontPayFull(totalCents)),
    subtotalCents,
    technologyFeeCents,
    tipAmountCents,
    totalCents,
    travelFeeCents,
  };
};
