import { Clock } from "lucide-react";
import { useEffect, useState } from "react";

import { serviceHoursLabel } from "@/lib/scheduling";

const getIsOpenNow = () => {
  const hour = new Date().getHours();
  return hour >= 6 && hour < 18;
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

  return (
    <div className="hidden sm:flex">
      <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-2">
        <span
          className={
            isOpen === null
              ? "size-2 rounded-full bg-white/30"
              : isOpen
                ? "size-2 rounded-full bg-lime-300"
                : "size-2 rounded-full bg-rose-300"
          }
        />
        <Clock className="size-4 text-white/50" />
        <span className="text-sm font-medium text-white/75">
          {isOpen === null ? "Checking hours" : isOpen ? "Open now" : "Closed now"}
        </span>
        <span className="text-xs text-white/40">{serviceHoursLabel}</span>
      </div>
    </div>
  );
}
