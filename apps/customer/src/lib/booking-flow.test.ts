import { describe, expect, it } from "vitest";

import type { BookingDraft } from "./booking";
import {
  getBookableDays,
  getBookingSteps,
  getDefaultBookingDate,
  getMissingDetail,
  getOpenSlots,
  getStepAfterDetails,
  getStepNumber,
  isDetailsComplete,
} from "./booking-flow";

const complete: BookingDraft = {
  address: "100 Main St, Little Rock, AR",
  date: "2026-12-19",
  planId: null,
  services: ["laundry"],
  timeSlot: "8:00 AM - 10:00 AM",
};

describe("isDetailsComplete", () => {
  it("accepts a fully filled card", () => {
    expect(isDetailsComplete(complete)).toBe(true);
  });

  it("requires a service, address, day and window", () => {
    expect(isDetailsComplete({ ...complete, services: [] })).toBe(false);
    expect(isDetailsComplete({ ...complete, address: "  12 Elm  " })).toBe(
      false
    );
    expect(isDetailsComplete({ ...complete, date: "" })).toBe(false);
    expect(isDetailsComplete({ ...complete, timeSlot: null })).toBe(false);
  });
});

describe("booking steps", () => {
  it("skips the plan step for a single service", () => {
    expect(getBookingSteps(["laundry"])).toEqual(["details", "review"]);
    expect(getStepAfterDetails(["laundry"])).toBe("/book/review");
    expect(getStepNumber(["laundry"], "review")).toBe(2);
  });

  it("adds the plan step when services qualify for a combo", () => {
    const duo = ["lawncare", "laundry"] as const;
    expect(getBookingSteps(duo)).toEqual(["details", "plan", "review"]);
    expect(getStepAfterDetails(duo)).toBe("/book/plan");
    expect(getStepNumber(duo, "review")).toBe(3);
  });
});

describe("getOpenSlots", () => {
  it("offers every window on a future day", () => {
    expect(getOpenSlots({ currentHour: 23, isToday: false })).toHaveLength(6);
  });

  it("hides windows that already started today", () => {
    const slots = getOpenSlots({ currentHour: 13, isToday: true });
    expect(slots[0]).toBe("2:00 PM - 4:00 PM");
    expect(getOpenSlots({ currentHour: 18, isToday: true })).toEqual([]);
  });
});

describe("getDefaultBookingDate", () => {
  const noonCentral = new Date("2026-12-12T18:00:00Z");

  it("starts today while a window is still open", () => {
    expect(getDefaultBookingDate({ currentHour: 12, now: noonCentral })).toBe(
      "2026-12-12"
    );
  });

  it("rolls to tomorrow after the last window starts", () => {
    expect(getDefaultBookingDate({ currentHour: 16, now: noonCentral })).toBe(
      "2026-12-13"
    );
  });
});

describe("getBookableDays", () => {
  const noonCentral = new Date("2026-12-12T18:00:00Z");

  it("includes today while a window is open", () => {
    const days = getBookableDays({ currentHour: 12, now: noonCentral });
    expect(days[0]?.label).toBe("Today");
    expect(days).toHaveLength(14);
  });

  it("starts tomorrow once today is full", () => {
    const days = getBookableDays({ currentHour: 17, now: noonCentral });
    expect(days[0]?.label).toBe("Tomorrow");
    expect(days[0]?.value).toBe("2026-12-13");
  });
});

describe("getMissingDetail", () => {
  it("asks for fields in the order the card shows them", () => {
    expect(getMissingDetail({ ...complete, services: [] })).toBe(
      "Choose a service"
    );
    expect(getMissingDetail({ ...complete, address: "" })).toBe(
      "Add your address"
    );
    expect(getMissingDetail({ ...complete, timeSlot: null })).toBe(
      "Pick a time"
    );
  });

  it("clears once the card is complete", () => {
    expect(getMissingDetail(complete)).toBeNull();
  });
});
