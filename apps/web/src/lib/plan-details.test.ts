import { describe, expect, it } from "vitest";

import { formatWholeDollars, getPlanDetails } from "./plan-details";
import { serviceCatalog } from "./service-catalog";

const pricesFor = (serviceId: Parameters<typeof getPlanDetails>[0]) =>
  getPlanDetails(serviceId).lines.map((line) => line.price);

describe("getPlanDetails", () => {
  it("lists lawn plans from the pricing catalog", () => {
    expect(pricesFor("lawncare")).toEqual(["from $75/mo", "from $125/mo"]);
  });

  it("lists the weekly Supreme plan and one-time laundry prices", () => {
    expect(pricesFor("laundry")).toEqual(["$399/mo", "$75", "$125"]);
  });

  it("lists monthly and bi-annual window plans", () => {
    expect(pricesFor("window-washing")).toEqual(["$125/mo", "$360/yr"]);
  });

  it("lists pressure washing plans and prices from the shared catalog", () => {
    const details = getPlanDetails("pressure-washing");

    expect(details.title).toBe("Pressure washing plans");
    expect(details.lines.map((line) => line.price)).toEqual([
      "$379",
      "from $149",
      "from $249",
      "from $349",
    ]);
  });

  it("gives every catalog service its own details with no fallback", () => {
    const titles = serviceCatalog.map(
      (service) => getPlanDetails(service.id).title
    );

    expect(new Set(titles).size).toBe(serviceCatalog.length);
    expect(getPlanDetails("pressure-washing").title).not.toBe(
      getPlanDetails("window-washing").title
    );
  });
});

describe("formatWholeDollars", () => {
  it("formats integer cents as whole dollars", () => {
    expect(formatWholeDollars(7500)).toBe("$75");
    expect(formatWholeDollars(123_400)).toBe("$1,234");
  });
});
