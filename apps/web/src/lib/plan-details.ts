import {
  LAUNDRY_PLAN_PRICES,
  LAWNCARE_PLAN_PRICES,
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

/** Recurring plan summary shown in the info tip beside each starting price. */
export const getPlanDetails = (serviceId: ServiceId): PlanDetails => {
  if (serviceId === "lawncare") {
    return {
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
    };
  }

  if (serviceId === "laundry") {
    return {
      lines: [
        {
          label: "Royal Wash Supreme, weekly pickup",
          price: `${formatWholeDollars(LAUNDRY_PLAN_PRICES["royal-wash-supreme"])}/mo`,
        },
      ],
      note: "Four same-day wash and fold pickups a month, billed monthly.",
      title: "Laundry plan",
    };
  }

  return {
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
  };
};
