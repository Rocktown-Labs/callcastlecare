import { bookingTimeSlots, getSlotStartHour } from "@callcastlecare/api";
import type { BookingTimeSlot } from "@callcastlecare/api";

import type { BookingDraft } from "@/lib/booking";
import { getEligiblePlans } from "@/lib/catalog";
import type { ServiceId } from "@/lib/catalog";

/** Long enough to hold a street number, name and city. */
export const MIN_ADDRESS_LENGTH = 8;

export type BookingStep = "details" | "plan" | "review";

/** The details card collects everything the web hero does before checkout. */
export const isDetailsComplete = (draft: BookingDraft) =>
  draft.services.length > 0 &&
  draft.address.trim().length >= MIN_ADDRESS_LENGTH &&
  draft.date !== "" &&
  draft.timeSlot !== null;

/** The plan step only appears when the services qualify for a combo plan. */
export const getBookingSteps = (
  services: readonly ServiceId[]
): BookingStep[] =>
  getEligiblePlans(services).length > 0
    ? ["details", "plan", "review"]
    : ["details", "review"];

export const getStepAfterDetails = (services: readonly ServiceId[]) =>
  getEligiblePlans(services).length > 0
    ? ("/book/plan" as const)
    : ("/book/review" as const);

/** 1-based position of a step, for the progress bar. */
export const getStepNumber = (
  services: readonly ServiceId[],
  step: BookingStep
) => getBookingSteps(services).indexOf(step) + 1;

/** Today only offers windows that have not started yet. */
export const getOpenSlots = ({
  currentHour,
  isToday,
}: {
  currentHour: number;
  isToday: boolean;
}): BookingTimeSlot[] =>
  bookingTimeSlots.filter(
    (slot) => !isToday || getSlotStartHour(slot) > currentHour
  );

const trimMinutes = (time = "") => time.replace(":00", "");

/** "12:00 PM - 2:00 PM" becomes "12 – 2 PM" for compact chips. */
export const formatSlotChip = (slot: BookingTimeSlot) => {
  const [start = "", end = ""] = slot.split(" - ");
  const [startTime, startPeriod] = start.split(" ");
  const [endTime, endPeriod] = end.split(" ");
  return startPeriod === endPeriod
    ? `${trimMinutes(startTime)} – ${trimMinutes(endTime)} ${endPeriod}`
    : `${trimMinutes(startTime)} ${startPeriod} – ${trimMinutes(endTime)} ${endPeriod}`;
};
