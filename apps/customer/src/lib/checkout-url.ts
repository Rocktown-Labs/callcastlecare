import type { BookingTimeSlot } from "@callcastlecare/api";

import type { ServiceId } from "@/lib/catalog";

export const WEB_ORIGIN = "https://callcastlecare.com";

export interface CheckoutHandoff {
  address: string;
  date: string;
  /** Monthly combo plan id, the same code the web wizard uses. */
  planId?: string | null;
  services: readonly ServiceId[];
  timeSlot: BookingTimeSlot | null;
}

/**
 * Secure checkout still runs on the web booking flow (Stripe, contact,
 * service details). The app hands over what it collected natively so the
 * customer lands on the contact step with services, address and time set.
 */
export const buildCheckoutUrl = (draft: CheckoutHandoff) => {
  const params = new URLSearchParams();
  if (draft.services.length > 0) {
    params.set("services", draft.services.join(","));
  }
  if (draft.address.trim()) {
    params.set("address", draft.address.trim());
  }
  if (draft.date) {
    params.set("date", draft.date);
  }
  if (draft.timeSlot) {
    params.set("timeSlot", draft.timeSlot);
  }
  if (draft.planId) {
    params.set("plan", draft.planId);
  }
  params.set("step", "contact");
  params.set("utm_source", "customer_app");
  return `${WEB_ORIGIN}/book?${params.toString()}`;
};
