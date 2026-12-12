import { describe, expect, it } from "vitest";

import { formatWholeDollars, getPlanDetails } from "./plan-details";

describe("getPlanDetails", () => {
  it("lists lawn plans from the pricing catalog", () => {
    const details = getPlanDetails("lawncare");

    expect(details.lines.map((line) => line.price)).toEqual([
      "from $75/mo",
      "from $125/mo",
    ]);
  });

  it("lists the weekly laundry plan", () => {
    expect(getPlanDetails("laundry").lines[0]?.price).toBe("$200/mo");
  });

  it("lists monthly and bi-annual window plans", () => {
    expect(
      getPlanDetails("window-washing").lines.map((line) => line.price)
    ).toEqual(["$125/mo", "$360/yr"]);
  });
});

describe("formatWholeDollars", () => {
  it("formats integer cents as whole dollars", () => {
    expect(formatWholeDollars(7500)).toBe("$75");
    expect(formatWholeDollars(123_400)).toBe("$1,234");
  });
});
