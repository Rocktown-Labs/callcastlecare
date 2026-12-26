import { bookingTimeZone } from "@callcastlecare/api";
import { z } from "zod";

import type { ServiceId } from "@/lib/catalog";

/** The order fields the app reads from GET /orders. */
export const orderSchema = z.object({
  createdAt: z.string(),
  id: z.number(),
  scheduledEndAt: z.string().nullable(),
  scheduledStartAt: z.string().nullable(),
  serviceType: z.string(),
  status: z.string(),
  tipAmountCents: z.number().default(0),
  totalPriceCents: z.number(),
});
export type Order = z.infer<typeof orderSchema>;

export const ordersResponseSchema = z.object({ orders: z.array(orderSchema) });

const mediaLinkSchema = z.object({
  asset: z
    .object({
      id: z.number(),
      mediaType: z.string(),
      storagePath: z.string(),
    })
    .nullable(),
  id: z.number(),
});
export type MediaLink = z.infer<typeof mediaLinkSchema>;

export const orderDetailSchema = z.object({
  address: z.object({ formattedAddress: z.string() }).nullable(),
  customerTimeline: z.array(
    z.object({ at: z.string(), key: z.string(), label: z.string() })
  ),
  legsMedia: z.array(mediaLinkSchema),
  order: orderSchema,
  orderMedia: z.array(mediaLinkSchema),
});
export type OrderDetail = z.infer<typeof orderDetailSchema>;

/**
 * What a customer sees instead of the backend status. No live map: a pro
 * arrives in the 2-hour window, works at least an hour and closes out with
 * photos, so five plain stages say everything.
 */
export const ORDER_STAGES = [
  "booked",
  "confirmed",
  "on_the_way",
  "on_site",
  "done",
] as const;
export type OrderStage = (typeof ORDER_STAGES)[number];

const STAGE_BY_STATUS: Record<string, OrderStage> = {
  arrived: "on_site",
  assigned: "confirmed",
  completed: "done",
  dispatching: "booked",
  en_route: "on_the_way",
  in_progress: "on_site",
  paid: "booked",
};

/** Null when the order is not on the happy path (unpaid, cancelled, failed). */
export const getOrderStage = (status: string): OrderStage | null =>
  STAGE_BY_STATUS[status] ?? null;

export const getStageIndex = (status: string) => {
  const stage = getOrderStage(status);
  return stage ? ORDER_STAGES.indexOf(stage) : -1;
};

const STAGE_LABELS: Record<OrderStage, string> = {
  booked: "Booked",
  confirmed: "Pro confirmed",
  done: "Done",
  on_site: "On site",
  on_the_way: "On the way",
};

/** Laundry is picked up, washed off site and brought back the same day. */
const LAUNDRY_STAGE_LABELS: Record<OrderStage, string> = {
  booked: "Booked",
  confirmed: "Driver confirmed",
  done: "Delivered",
  on_site: "Washing & folding",
  on_the_way: "Coming for pickup",
};

export const getStageLabel = (stage: OrderStage, serviceType: string) =>
  serviceType === "laundry" ? LAUNDRY_STAGE_LABELS[stage] : STAGE_LABELS[stage];

const OFF_PATH_LABELS: Record<string, string> = {
  cancelled: "Cancelled",
  draft: "Not booked yet",
  failed: "Could not complete",
  pending_payment: "Awaiting payment",
  quoted: "Quote ready",
};

/** One short line for a card: the current stage, or why there is none. */
export const getStatusLine = (status: string, serviceType: string) => {
  const stage = getOrderStage(status);
  if (stage) {
    return getStageLabel(stage, serviceType);
  }
  return OFF_PATH_LABELS[status] ?? "Updating";
};

const CLOSED_STATUSES = new Set(["cancelled", "completed", "failed"]);

export const isOpenOrder = (order: Pick<Order, "status">) =>
  !CLOSED_STATUSES.has(order.status);

const startOf = (order: Order) =>
  new Date(order.scheduledStartAt ?? order.createdAt).getTime();

/**
 * Sorts a fresh array in place. Expo Go's Hermes has no toSorted, and
 * every caller passes the new array filter() returns.
 */
const sortFresh = (list: Order[], compare: (a: Order, b: Order) => number) =>
  // oxlint-disable-next-line unicorn/no-array-sort
  list.sort(compare);

/** Open visits soonest first, then closed ones newest first. */
export const splitOrders = (orders: readonly Order[]) => {
  const open = sortFresh(
    orders.filter(isOpenOrder),
    (first, second) => startOf(first) - startOf(second)
  );
  const past = sortFresh(
    orders.filter((order) => !isOpenOrder(order)),
    (first, second) => startOf(second) - startOf(first)
  );
  return { open, past };
};

/** Backend service types use underscores; the app catalog uses hyphens. */
export const toServiceId = (serviceType: string): ServiceId | null => {
  if (serviceType === "lawncare" || serviceType === "laundry") {
    return serviceType;
  }
  if (serviceType === "window_washing") {
    return "window-washing";
  }
  if (serviceType === "pressure_washing") {
    return "pressure-washing";
  }
  return null;
};

const dayFormat = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: bookingTimeZone,
  weekday: "short",
});

const hourFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: bookingTimeZone,
});

const trimMinutes = (value: string) => value.replace(":00", "");

/** "Sat, Dec 13 · 8 AM – 10 AM" in Central time. */
export const formatVisitWindow = (
  start: string | null,
  end: string | null
): string => {
  if (!start) {
    return "Time to be confirmed";
  }
  const startDate = new Date(start);
  const day = dayFormat.format(startDate);
  const from = trimMinutes(hourFormat.format(startDate));
  if (!end) {
    return `${day} · ${from}`;
  }
  const to = trimMinutes(hourFormat.format(new Date(end)));
  return `${day} · ${from} – ${to}`;
};

/** "8:42 AM" for a timeline step. */
export const formatStageTime = (at: string) => hourFormat.format(new Date(at));

const BEFORE_TYPES = new Set(["service_before", "lawncare_before"]);
const AFTER_TYPES = new Set([
  "service_after",
  "lawncare_after",
  "laundry_dropoff",
  "laundry_folded",
]);

/** Photos the crew took at the start and the end of the visit. */
export const getVisitPhotos = (
  detail: Pick<OrderDetail, "legsMedia" | "orderMedia">
) => {
  const links = [...detail.orderMedia, ...detail.legsMedia];
  const paths = (types: Set<string>) =>
    links.flatMap((link) =>
      link.asset && types.has(link.asset.mediaType)
        ? [link.asset.storagePath]
        : []
    );
  return { after: paths(AFTER_TYPES), before: paths(BEFORE_TYPES) };
};
