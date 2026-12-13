import { bookingTimeSlots, getSlotStartHour } from "@callcastlecare/api";
import type { BookingTimeSlot } from "@callcastlecare/api";

import type { BookingDraft } from "@/lib/booking";
import { getEligiblePlans } from "@/lib/catalog";
import type { ServiceId } from "@/lib/catalog";
import { getUpcomingDays } from "@/lib/dates";
import type { DayOption } from "@/lib/dates";

/** Long enough to hold a street number, name and city. */
export const MIN_ADDRESS_LENGTH = 8;

export type BookingStep = "details" | "plan" | "review";

/** The details card collects everything the web hero does before checkout. */
export const isDetailsComplete = (draft: BookingDraft) =>
  draft.services.length > 0 &&
  draft.address.trim().length >= MIN_ADDRESS_LENGTH &&
  draft.date !== "" &&
  draft.timeSlot !== null;

/**
 * What the Get quote button asks for next, in the order the card reads.
 * Null once the card is complete.
 */
export const getMissingDetail = (draft: BookingDraft) => {
  if (draft.services.length === 0) {
    return "Choose a service";
  }
  if (draft.address.trim().length < MIN_ADDRESS_LENGTH) {
    return "Add your address";
  }
  if (draft.date === "") {
    return "Pick a date";
  }
  if (draft.timeSlot === null) {
    return "Pick a time";
  }
  return null;
};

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

/**
 * Today when a window is still open, otherwise tomorrow, so the card
 * starts on a bookable day and the customer only picks a time.
 */
export const getDefaultBookingDate = ({
  currentHour,
  now = new Date(),
}: {
  currentHour: number;
  now?: Date;
}) => {
  const [today, tomorrow] = getUpcomingDays(now);
  const todayOpen = getOpenSlots({ currentHour, isToday: true }).length > 0;
  return (todayOpen ? today?.value : tomorrow?.value) ?? "";
};

/** The next two weeks, minus today once its last window has started. */
export const getBookableDays = ({
  currentHour,
  now = new Date(),
}: {
  currentHour: number;
  now?: Date;
}): DayOption[] => {
  const days = getUpcomingDays(now);
  const todayOpen = getOpenSlots({ currentHour, isToday: true }).length > 0;
  return todayOpen ? days : days.slice(1);
};
