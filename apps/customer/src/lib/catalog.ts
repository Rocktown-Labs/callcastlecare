import {
  COMBO_SUBSCRIPTION_PRICES,
  LAUNDRY_PLAN_PRICES,
  LAWNCARE_PLAN_PRICES,
} from "@callcastlecare/api";
import type { SFSymbol } from "expo-symbols";

export const SERVICE_IDS = ["lawncare", "laundry", "window-washing"] as const;
export type ServiceId = (typeof SERVICE_IDS)[number];

export interface Service {
  id: ServiceId;
  name: string;
  /** Fits a one-line tile label. */
  shortName: string;
  /** One line under the name; laundry leads with same-day. */
  tagline: string;
  startingCents: number;
  unit: string;
  symbol: SFSymbol;
}

/** Royal Pane pricing starts at $5 a pane on the web catalog. */
const WINDOW_PANE_STARTING_CENTS = 500;

export const services: readonly Service[] = [
  {
    id: "lawncare",
    name: "Lawn care",
    shortName: "Lawn care",
    startingCents: LAWNCARE_PLAN_PRICES["groundskeeper-one-time"],
    symbol: "leaf.fill",
    tagline: "Mow, edge, trim and cleanup",
    unit: "visit",
  },
  {
    id: "laundry",
    name: "Laundry",
    shortName: "Laundry",
    startingCents: LAUNDRY_PLAN_PRICES["royal-wash-basic"],
    symbol: "tshirt.fill",
    tagline: "Same-day wash & fold, picked up and delivered",
    unit: "load",
  },
  {
    id: "window-washing",
    name: "Window washing",
    shortName: "Windows",
    startingCents: WINDOW_PANE_STARTING_CENTS,
    symbol: "window.casement",
    tagline: "Streak-free glass, inside or out",
    unit: "pane",
  },
];

export const getService = (id: ServiceId) => {
  const service = services.find((item) => item.id === id);
  if (!service) {
    throw new Error(`Unknown service: ${id}`);
  }
  return service;
};

export interface ComboPlan {
  id: string;
  name: string;
  description: string;
  /** Small-lot monthly price; lawn plans scale with lot size at checkout. */
  fromCents: number;
  requiredServices: readonly ServiceId[];
  includes: readonly { quantity: string; label: string }[];
}

export const comboPlans: readonly ComboPlan[] = [
  {
    description: "Lawn care and laundry, every other week.",
    fromCents: COMBO_SUBSCRIPTION_PRICES["bi-weekly-royal-duo-small"],
    id: "bi_weekly_royal_duo",
    includes: [
      { label: "Mow", quantity: "2x" },
      { label: "Wash & fold pickup", quantity: "2x" },
    ],
    name: "Bi-Weekly Royal Duo",
    requiredServices: ["lawncare", "laundry"],
  },
  {
    description: "A monthly mow and exterior window wash.",
    fromCents: COMBO_SUBSCRIPTION_PRICES["monthly-castle-care-small"],
    id: "monthly_castle_care",
    includes: [
      { label: "Mow", quantity: "1x" },
      { label: "Exterior window wash", quantity: "1x" },
    ],
    name: "Monthly CastleCare",
    requiredServices: ["lawncare", "window-washing"],
  },
  {
    description: "Weekly laundry plus a monthly window wash.",
    fromCents: COMBO_SUBSCRIPTION_PRICES["royal-linen-panes-duo"],
    id: "royal_linen_panes_duo",
    includes: [
      { label: "Wash & fold pickup", quantity: "4x" },
      { label: "Exterior window wash", quantity: "1x" },
    ],
    name: "Royal Linen & Panes Duo",
    requiredServices: ["laundry", "window-washing"],
  },
  {
    description: "Every service, handled every month.",
    fromCents: COMBO_SUBSCRIPTION_PRICES["crown-estate-trio-small"],
    id: "crown_estate_trio",
    includes: [
      { label: "Mow", quantity: "2x" },
      { label: "Wash & fold pickup", quantity: "2x" },
      { label: "Exterior window wash", quantity: "1x" },
    ],
    name: "Crown Estate Trio",
    requiredServices: ["lawncare", "laundry", "window-washing"],
  },
  {
    description: "The Trio with bedding and inside-and-out windows.",
    fromCents: COMBO_SUBSCRIPTION_PRICES["crown-estate-trio-deluxe-small"],
    id: "crown_estate_trio_deluxe",
    includes: [
      { label: "Mow", quantity: "2x" },
      { label: "Wash & fold with bedding", quantity: "2x" },
      { label: "Inside & out window wash", quantity: "1x" },
    ],
    name: "Crown Estate Trio Deluxe",
    requiredServices: ["lawncare", "laundry", "window-washing"],
  },
];

/** Same rule as the web wizard: plans must cover exactly the chosen services. */
export const getEligiblePlans = (selected: readonly ServiceId[]) => {
  const chosen = new Set(selected);
  return comboPlans.filter(
    (plan) =>
      plan.requiredServices.length === chosen.size &&
      plan.requiredServices.every((id) => chosen.has(id))
  );
};

const CENTS_PER_DOLLAR = 100;

export const formatDollars = (cents: number) => {
  const dollars = cents / CENTS_PER_DOLLAR;
  return Number.isInteger(dollars)
    ? `$${dollars.toLocaleString("en-US")}`
    : `$${dollars.toFixed(2)}`;
};
