import type { BookingTimeSlot } from "@callcastlecare/api";
import { createContext, use, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { getEligiblePlans } from "@/lib/catalog";
import type { ServiceId } from "@/lib/catalog";

export interface BookingDraft {
  address: string;
  /** YYYY-MM-DD in the booking time zone. */
  date: string;
  planId: string | null;
  services: ServiceId[];
  timeSlot: BookingTimeSlot | null;
}

const emptyDraft: BookingDraft = {
  address: "",
  date: "",
  planId: null,
  services: [],
  timeSlot: null,
};

interface BookingContextValue {
  draft: BookingDraft;
  reset: (start?: Partial<BookingDraft>) => void;
  toggleService: (id: ServiceId) => void;
  update: (patch: Partial<BookingDraft>) => void;
}

const BookingContext = createContext<BookingContextValue | null>(null);

/** Drops a chosen plan once the services no longer qualify for it. */
const withValidPlan = (draft: BookingDraft): BookingDraft => {
  if (!draft.planId) {
    return draft;
  }
  const stillEligible = getEligiblePlans(draft.services).some(
    (plan) => plan.id === draft.planId
  );
  return stillEligible ? draft : { ...draft, planId: null };
};

export const BookingProvider = ({ children }: { children: ReactNode }) => {
  const [draft, setDraft] = useState<BookingDraft>(emptyDraft);

  const value = useMemo<BookingContextValue>(
    () => ({
      draft,
      reset: (start) => setDraft({ ...emptyDraft, ...start }),
      toggleService: (id) =>
        setDraft((current) =>
          withValidPlan({
            ...current,
            services: current.services.includes(id)
              ? current.services.filter((item) => item !== id)
              : [...current.services, id],
          })
        ),
      update: (patch) =>
        setDraft((current) => withValidPlan({ ...current, ...patch })),
    }),
    [draft]
  );

  return <BookingContext value={value}>{children}</BookingContext>;
};

export const useBooking = () => {
  const value = use(BookingContext);
  if (!value) {
    throw new Error("useBooking must be used inside BookingProvider");
  }
  return value;
};
