import {
  DRIVEWAY_TIER_CENTS,
  HOUSE_TIER_CENTS,
  LAUNDRY_PLAN_PRICES,
  LAWNCARE_PLAN_PRICES,
  PRESSURE_WASHING_CUSTOM_DEPOSIT_CENTS,
  PRESSURE_WASHING_MEMBER_SEASONAL_CENTS,
  PRESSURE_WASHING_PLAN_PRICES,
  WINDOW_WASHING_SUBSCRIPTION_PRICES,
} from "@callcastlecare/api";

import type { ServiceId } from "@/lib/service-catalog";

export interface PlanDetailLine {
  label: string;
  price: string;
}

export interface PlanDetails {
  lines: PlanDetailLine[];
  note: string;
  title: string;
}

const CENTS_PER_DOLLAR = 100;

export const formatWholeDollars = (cents: number) =>
  `$${Math.round(cents / CENTS_PER_DOLLAR).toLocaleString("en-US")}`;

/**
 * Every service gets its own entry, so adding a service to the catalog fails
 * the type check here instead of silently reusing Window Washing plans.
 */
const planDetailsByService: Record<ServiceId, PlanDetails> = {
  laundry: {
    lines: [
      {
        label: "Royal Wash Supreme, weekly pickup",
        price: `${formatWholeDollars(LAUNDRY_PLAN_PRICES["royal-wash-supreme"])}/mo`,
      },
      {
        label: "Royal Wash, one order",
        price: formatWholeDollars(LAUNDRY_PLAN_PRICES["royal-wash-basic"]),
      },
      {
        label: "Royal Wash + Bedding",
        price: formatWholeDollars(LAUNDRY_PLAN_PRICES["royal-wash-deluxe"]),
      },
    ],
    note: "Supreme includes weekly pickup, wash, fold, delivery, and bedding. Pause or skip a week for a credit.",
    title: "Laundry plans",
  },
  lawncare: {
    lines: [
      {
        label: "Monthly mow",
        price: `from ${formatWholeDollars(LAWNCARE_PLAN_PRICES["groundskeeper-monthly"])}/mo`,
      },
      {
        label: "Bi-weekly mow",
        price: `from ${formatWholeDollars(LAWNCARE_PLAN_PRICES["groundskeeper-bi-weekly"])}/mo`,
      },
    ],
    note: "Plan price follows your lot size, which we look up from your address.",
    title: "Lawn care plans",
  },
  "pressure-washing": {
    lines: [
      {
        label: "Member seasonal tier",
        price: formatWholeDollars(PRESSURE_WASHING_MEMBER_SEASONAL_CENTS),
      },
      {
        label: "Driveway wash",
        price: `from ${formatWholeDollars(DRIVEWAY_TIER_CENTS.small)}`,
      },
      {
        label: "House soft wash",
        price: `from ${formatWholeDollars(HOUSE_TIER_CENTS.small)}`,
      },
      {
        label: "Full Castle Exterior",
        price: `from ${formatWholeDollars(PRESSURE_WASHING_PLAN_PRICES["full-castle-exterior-small-small"])}`,
      },
    ],
    note: `Reserve with a ${formatWholeDollars(PRESSURE_WASHING_CUSTOM_DEPOSIT_CENTS)} deposit today or pay in full. Custom driveway or house jobs are quoted from photos.`,
    title: "Pressure washing plans",
  },
  "window-washing": {
    lines: [
      {
        label: "Monthly exterior",
        price: `${formatWholeDollars(WINDOW_WASHING_SUBSCRIPTION_PRICES["royal-pane-monthly"])}/mo`,
      },
      {
        label: "Bi-annual, two visits",
        price: `${formatWholeDollars(WINDOW_WASHING_SUBSCRIPTION_PRICES["royal-pane-bi-annual"])}/yr`,
      },
    ],
    note: "Bundle with lawn care or laundry for a combo plan.",
    title: "Window washing plans",
  },
};

/** Plan summary shown in the info tip beside each service's starting price. */
export const getPlanDetails = (serviceId: ServiceId): PlanDetails =>
  planDetailsByService[serviceId];
