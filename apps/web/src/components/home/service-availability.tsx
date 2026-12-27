import {
  bookingTimeSlots,
  bookingWindowHours,
  getBookingZoneHour,
  getSlotStartHour,
  serviceDayOpenMinutes,
} from "@callcastlecare/api";
import { Clock } from "lucide-react";
import { useEffect, useState } from "react";

import { serviceHoursLabel } from "@/lib/scheduling";

const OPEN_HOUR = serviceDayOpenMinutes / 60;
// The slot tuple is non-empty; the fallback only narrows the type without
// inventing hours that are not in the shared schedule.
const LAST_SLOT = bookingTimeSlots.at(-1) ?? bookingTimeSlots[0];
const CLOSE_HOUR = getSlotStartHour(LAST_SLOT) + bookingWindowHours;

const getIsOpenNow = () => {
  const hour = getBookingZoneHour(new Date());
  return hour >= OPEN_HOUR && hour < CLOSE_HOUR;
};

export default function ServiceAvailability() {
  // Resolve open/closed after hydration so the server and client render the
  // same initial markup regardless of when or where the page is rendered.
  const [isOpen, setIsOpen] = useState<boolean | null>(null);

  useEffect(() => {
    const update = () => setIsOpen(getIsOpenNow());
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  let dotClassName = "size-2 rounded-full bg-white/30";
  let statusLabel = "Checking hours";
  if (isOpen !== null) {
    dotClassName = isOpen
      ? "size-2 rounded-full bg-lime-300"
      : "size-2 rounded-full bg-rose-300";
    statusLabel = isOpen ? "Open now" : "Closed now";
  }

  return (
    <div className="hidden sm:flex">
      <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-2">
        <span className={dotClassName} />
        <Clock className="size-4 text-white/50" />
        <span className="text-sm font-medium text-white/75">{statusLabel}</span>
        <span className="text-xs text-white/40">{serviceHoursLabel}</span>
      </div>
    </div>
  );
}
