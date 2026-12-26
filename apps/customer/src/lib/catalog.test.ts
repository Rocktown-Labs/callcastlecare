import { describe, expect, it } from "vitest";

import {
  formatDollars,
  getEligiblePlans,
  getPlanName,
  getService,
} from "./catalog";
import { buildCheckoutUrl } from "./checkout-url";
import { formatDayLabel, getUpcomingDays } from "./dates";
import { toServiceId } from "./orders";

describe("getEligiblePlans", () => {
  it("offers no plan for a single service", () => {
    expect(getEligiblePlans(["laundry"])).toEqual([]);
  });

  it("matches duo plans to exactly two services", () => {
    expect(getEligiblePlans(["lawncare", "laundry"]).map((p) => p.id)).toEqual([
      "bi_weekly_royal_duo",
    ]);
    expect(
      getEligiblePlans(["window-washing", "laundry"]).map((p) => p.id)
    ).toEqual(["royal_linen_panes_duo"]);
  });

  it("offers only trio plans for all three services", () => {
    expect(
      getEligiblePlans(["lawncare", "laundry", "window-washing"]).map(
        (p) => p.id
      )
    ).toEqual(["crown_estate_trio", "crown_estate_trio_deluxe"]);
  });

  it("uses catalog prices in cents", () => {
    const [trio] = getEligiblePlans(["lawncare", "laundry", "window-washing"]);
    expect(trio?.fromCents).toBe(30_000);
  });
});

describe("services", () => {
  it("prices laundry from the shared package and leads with same-day", () => {
    const laundry = getService("laundry");
    expect(formatDollars(laundry.startingCents)).toBe("$40");
    expect(laundry.tagline).toContain("Same-day");
  });

  it("lists pressure washing from the shared driveway small tier", () => {
    const pressure = getService("pressure-washing");
    expect(pressure.name).toBe("Pressure washing");
    expect(formatDollars(pressure.startingCents)).toBe("$149");
  });

  it("maps a pressure washing order back to its service", () => {
    expect(toServiceId("pressure_washing")).toBe("pressure-washing");
  });
});

describe("pressure washing booking", () => {
  it("hands pressure washing to the web checkout with its service id", () => {
    const url = new URL(
      buildCheckoutUrl({
        address: "100 Main St, Little Rock, AR",
        date: "2026-12-19",
        services: ["pressure-washing"],
        timeSlot: null,
      })
    );
    expect(url.searchParams.get("services")).toBe("pressure-washing");
  });

  it("keeps out-of-state addresses in the handoff for the web upsell", () => {
    const url = new URL(
      buildCheckoutUrl({
        address: "100 Main St, Dallas, TX",
        date: "",
        services: ["lawncare"],
        timeSlot: null,
      })
    );
    expect(url.searchParams.get("address")).toBe("100 Main St, Dallas, TX");
  });
});

describe("formatDollars", () => {
  it("drops cents only for whole dollars", () => {
    expect(formatDollars(7500)).toBe("$75");
    expect(formatDollars(7550)).toBe("$75.50");
  });
});

describe("buildCheckoutUrl", () => {
  it("hands services, address, date and window to the web contact step", () => {
    const url = new URL(
      buildCheckoutUrl({
        address: " 100 Main St, Little Rock, AR ",
        date: "2026-12-19",
        services: ["lawncare", "laundry"],
        timeSlot: "12:00 PM - 2:00 PM",
      })
    );
    expect(url.origin + url.pathname).toBe("https://callcastlecare.com/book");
    expect(url.searchParams.get("services")).toBe("lawncare,laundry");
    expect(url.searchParams.get("address")).toBe(
      "100 Main St, Little Rock, AR"
    );
    expect(url.searchParams.get("date")).toBe("2026-12-19");
    expect(url.searchParams.get("timeSlot")).toBe("12:00 PM - 2:00 PM");
    expect(url.searchParams.get("step")).toBe("contact");
  });

  it("keeps the chosen monthly plan for the web contact step", () => {
    const url = new URL(
      buildCheckoutUrl({
        address: "100 Main St, Little Rock, AR",
        date: "2026-12-19",
        planId: "monthly_castle_care",
        services: ["lawncare", "window-washing"],
        timeSlot: "12:00 PM - 2:00 PM",
      })
    );
    expect(url.searchParams.get("plan")).toBe("monthly_castle_care");
  });

  it("omits the plan when the customer chose a single visit", () => {
    const url = new URL(
      buildCheckoutUrl({
        address: "",
        date: "",
        planId: null,
        services: ["laundry"],
        timeSlot: null,
      })
    );
    expect(url.searchParams.has("plan")).toBe(false);
  });

  it("omits empty fields", () => {
    const url = new URL(
      buildCheckoutUrl({ address: "", date: "", services: [], timeSlot: null })
    );
    expect([...url.searchParams.keys()]).toEqual(["step", "utm_source"]);
  });
});

describe("dates", () => {
  it("lists two weeks starting today in Central time", () => {
    const days = getUpcomingDays(new Date("2026-12-12T15:00:00Z"));
    expect(days).toHaveLength(14);
    expect(days[0]).toMatchObject({ label: "Today", value: "2026-12-12" });
    expect(days[1]?.label).toBe("Tomorrow");
  });

  it("uses the Central date late at night UTC", () => {
    expect(getUpcomingDays(new Date("2026-12-13T03:00:00Z"))[0]?.value).toBe(
      "2026-12-12"
    );
  });

  it("formats a stored date", () => {
    expect(formatDayLabel("2026-12-19")).toBe("Sat, Dec 19");
  });
});

describe("getPlanName", () => {
  it("names combo plans from their sized plan codes", () => {
    expect(getPlanName("crown-estate-trio-small")).toBe("Crown Estate Trio");
    expect(getPlanName("crown-estate-trio-deluxe-large")).toBe(
      "Crown Estate Trio Deluxe"
    );
    expect(getPlanName("royal-linen-panes-duo")).toBe(
      "Royal Linen & Panes Duo"
    );
  });

  it("title-cases codes outside the combo catalog", () => {
    expect(getPlanName("groundskeeper-monthly")).toBe("Groundskeeper Monthly");
  });
});
