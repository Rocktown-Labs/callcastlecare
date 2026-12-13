import { describe, expect, it } from "vitest";

import {
  formatVisitWindow,
  getOrderStage,
  getStageIndex,
  getStatusLine,
  getVisitPhotos,
  splitOrders,
  toServiceId,
} from "./orders";
import type { Order } from "./orders";

const order = (patch: Partial<Order>): Order => ({
  createdAt: "2026-12-01T12:00:00.000Z",
  id: 1,
  scheduledEndAt: null,
  scheduledStartAt: null,
  serviceType: "lawncare",
  status: "paid",
  tipAmountCents: 0,
  totalPriceCents: 7500,
  ...patch,
});

describe("getOrderStage", () => {
  it("maps every happy-path status to a customer stage", () => {
    expect(getOrderStage("paid")).toBe("booked");
    expect(getOrderStage("dispatching")).toBe("booked");
    expect(getOrderStage("assigned")).toBe("confirmed");
    expect(getOrderStage("en_route")).toBe("on_the_way");
    expect(getOrderStage("arrived")).toBe("on_site");
    expect(getOrderStage("in_progress")).toBe("on_site");
    expect(getOrderStage("completed")).toBe("done");
  });

  it("has no stage for unpaid, cancelled or failed orders", () => {
    expect(getOrderStage("pending_payment")).toBeNull();
    expect(getOrderStage("cancelled")).toBeNull();
    expect(getOrderStage("failed")).toBeNull();
    expect(getStageIndex("cancelled")).toBe(-1);
  });

  it("orders the stages from booked to done", () => {
    expect(getStageIndex("paid")).toBe(0);
    expect(getStageIndex("completed")).toBe(4);
  });
});

describe("getStatusLine", () => {
  it("uses pickup language for laundry", () => {
    expect(getStatusLine("en_route", "laundry")).toBe("Coming for pickup");
    expect(getStatusLine("in_progress", "laundry")).toBe("Washing & folding");
    expect(getStatusLine("completed", "laundry")).toBe("Delivered");
  });

  it("explains off-path statuses", () => {
    expect(getStatusLine("pending_payment", "lawncare")).toBe(
      "Awaiting payment"
    );
    expect(getStatusLine("cancelled", "lawncare")).toBe("Cancelled");
  });
});

describe("splitOrders", () => {
  it("puts open visits soonest first and past visits newest first", () => {
    const { open, past } = splitOrders([
      order({ id: 1, scheduledStartAt: "2026-12-20T14:00:00.000Z" }),
      order({ id: 2, scheduledStartAt: "2026-12-15T14:00:00.000Z" }),
      order({
        id: 3,
        scheduledStartAt: "2026-11-01T14:00:00.000Z",
        status: "completed",
      }),
      order({
        id: 4,
        scheduledStartAt: "2026-11-20T14:00:00.000Z",
        status: "cancelled",
      }),
    ]);
    expect(open.map((item) => item.id)).toEqual([2, 1]);
    expect(past.map((item) => item.id)).toEqual([4, 3]);
  });
});

describe("formatVisitWindow", () => {
  it("shows the day and the 2-hour window in Central time", () => {
    expect(
      formatVisitWindow("2026-12-19T14:00:00.000Z", "2026-12-19T16:00:00.000Z")
    ).toBe("Sat, Dec 19 · 8 AM – 10 AM");
  });

  it("says when no time is set yet", () => {
    expect(formatVisitWindow(null, null)).toBe("Time to be confirmed");
  });
});

describe("toServiceId", () => {
  it("maps backend service types to catalog ids", () => {
    expect(toServiceId("window_washing")).toBe("window-washing");
    expect(toServiceId("laundry")).toBe("laundry");
    expect(toServiceId("homes")).toBeNull();
  });
});

const asset = (id: number, mediaType: string) => ({
  asset: { id, mediaType, storagePath: `p/${id}.jpg` },
  id,
});

describe("getVisitPhotos", () => {
  it("splits before and after photos and skips internal ones", () => {
    const photos = getVisitPhotos({
      legsMedia: [asset(3, "laundry_folded"), asset(4, "laundry_bag_tag")],
      orderMedia: [asset(1, "lawncare_before"), asset(2, "lawncare_after")],
    });
    expect(photos.before).toEqual(["p/1.jpg"]);
    expect(photos.after).toEqual(["p/2.jpg", "p/3.jpg"]);
  });
});
