import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@callcastlecare/ui/components/popover";
import { Info } from "lucide-react";

import { getPlanDetails } from "@/lib/plan-details";
import type { ServiceId } from "@/lib/service-catalog";

interface PlanInfoTipProps {
  label: string;
  serviceId: ServiceId;
}

/**
 * Plan availability line with an info button. A popover (not a tooltip) so
 * it opens on tap as well as hover and keyboard focus.
 */
export const PlanInfoTip = ({ label, serviceId }: PlanInfoTipProps) => {
  const details = getPlanDetails(serviceId);

  return (
    <Popover>
      <PopoverTrigger
        aria-label={`${label} - ${details.title} prices`}
        className="mt-1 inline-flex min-h-8 touch-manipulation items-center gap-1.5 rounded-full px-2 text-xs font-semibold text-slate-600 transition-colors select-none hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-500 active:bg-slate-200"
        delay={120}
        openOnHover
      >
        {label}
        <Info aria-hidden className="size-3.5 text-slate-400" />
      </PopoverTrigger>
      <PopoverContent
        className="w-64 gap-3 rounded-2xl bg-slate-950 p-4 text-white ring-0 shadow-xl shadow-slate-950/20"
        side="top"
        sideOffset={8}
      >
        <PopoverTitle className="text-sm font-bold">
          {details.title}
        </PopoverTitle>
        <dl className="grid gap-1.5">
          {details.lines.map((line) => (
            <div
              className="flex items-baseline justify-between gap-3"
              key={line.label}
            >
              <dt className="text-xs text-white/70">{line.label}</dt>
              <dd className="shrink-0 text-sm font-bold text-lime-300 tabular-nums">
                {line.price}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-xs leading-5 text-white/55">{details.note}</p>
      </PopoverContent>
    </Popover>
  );
};
