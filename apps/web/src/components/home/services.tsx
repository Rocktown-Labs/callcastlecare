import { buttonVariants } from "@callcastlecare/ui/components/button";
import { cn } from "@callcastlecare/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Crown,
  MapPin,
  Route,
  ShieldCheck,
} from "lucide-react";

import { PlanInfoTip } from "@/components/home/plan-info-tip";
import { serviceCatalog } from "@/lib/service-catalog";
import { getServiceAreaCopy } from "@/lib/service-regions";
import type { ServiceRegion } from "@/lib/service-regions";

const getBookingSteps = (addressStep: string) => [
  {
    description:
      "Pick lawn care, laundry, window washing, pressure washing, or a qualified bundle.",
    icon: Check,
    title: "Choose services",
  },
  {
    description: addressStep,
    icon: CalendarCheck,
    title: "Schedule the job",
  },
  {
    description:
      "CastleCare guides the details, checkout choice, and status updates.",
    icon: Route,
    title: "Follow every step",
  },
];

interface ServicesSectionProps {
  region: ServiceRegion;
}

export default function ServicesSection({ region }: ServicesSectionProps) {
  const areaCopy = getServiceAreaCopy(region);
  const bookingSteps = getBookingSteps(areaCopy.addressStep);

  return (
    <section
      className="relative w-full overflow-hidden bg-white py-24 text-slate-950"
      id="services"
    >
      <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-14 max-w-3xl text-center">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-lime-600/20 bg-lime-100 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-lime-700">
            <Crown className="size-3.5" />
            Royal Home Care
          </span>
          <h2 className="mb-4 text-pretty text-4xl font-black tracking-tight text-slate-950 md:text-5xl">
            One app for the jobs that keep life moving
          </h2>
          <p className="text-lg leading-8 text-slate-600">
            {areaCopy.sectionIntro}
          </p>
        </div>

        <div className="mb-8 grid gap-3 md:grid-cols-3">
          {["Vetted local pros", "Status updates", "Clear booking flow"].map(
            (item) => (
              <div
                className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-700"
                key={item}
              >
                <ShieldCheck className="size-4 text-lime-600" />
                {item}
              </div>
            )
          )}
        </div>

        <div className="grid grid-cols-1 items-stretch gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {serviceCatalog.map((service) => {
            const Icon = service.icon;

            return (
              <article
                className={cn(
                  "group relative flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 transition-transform duration-300 hover:-translate-y-1.5",
                  service.id === "laundry" &&
                    "border-sky-300 ring-1 ring-sky-200"
                )}
                key={service.id}
              >
                {service.id === "laundry" ? (
                  <div className="absolute right-0 top-0 rounded-bl-xl bg-sky-400 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-950">
                    Most Popular
                  </div>
                ) : null}

                <div className="p-6 pt-12">
                  <div className="mb-5 flex items-start gap-4">
                    <div className="flex size-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 shadow-inner">
                      <Icon className="size-6 text-current" />
                    </div>
                    <div>
                      <span
                        className={cn(
                          "mb-2 inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider",
                          service.accentClassName
                        )}
                      >
                        {service.badge}
                      </span>
                      <h3 className="text-xl font-bold leading-tight text-slate-950">
                        {service.title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-sm leading-6 text-slate-600">
                    {service.description}
                  </p>
                </div>

                <div className="mx-6 flex min-h-28 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
                  <p className="text-xs font-semibold text-slate-500">
                    {service.cardPriceLabel ? "Laundry pricing" : "Starting at"}
                  </p>
                  {service.cardPriceLabel ? (
                    <p className="mt-1 text-xl font-black leading-tight text-slate-950">
                      {service.cardPriceLabel}
                    </p>
                  ) : (
                    <div className="mt-1 flex flex-wrap items-baseline justify-center gap-1">
                      <span className="text-3xl font-black text-slate-950">
                        ${service.startingPrice}
                      </span>
                      <span className="text-xs text-slate-500">
                        /{service.priceUnit}
                      </span>
                    </div>
                  )}
                  <PlanInfoTip
                    label={service.cardPriceDetail ?? service.subscriptionInfo}
                    serviceId={service.id}
                  />
                </div>

                <ul className="grow space-y-2.5 p-6 text-sm">
                  {service.features.map((feature) => (
                    <li className="flex items-start gap-2.5" key={feature}>
                      <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                      <span className="leading-normal text-slate-700">
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-slate-100 p-6 pt-0">
                  <Link
                    className={cn(
                      buttonVariants(),
                      "h-12 w-full rounded-2xl bg-slate-950 text-sm font-bold text-white shadow-md hover:bg-slate-800"
                    )}
                    params={{ serviceId: service.id }}
                    to="/services/$serviceId"
                  >
                    {service.ctaText}
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-16 grid gap-8 rounded-[2rem] border border-slate-200 bg-slate-50 p-6 shadow-sm sm:p-8 lg:grid-cols-[1fr_0.95fr] lg:items-center">
          <div>
            <div className="mb-5 inline-flex size-12 items-center justify-center rounded-2xl bg-lime-300/25 text-lime-700">
              <MapPin className="size-6" />
            </div>
            <p className="text-sm font-bold uppercase tracking-widest text-lime-700">
              {areaCopy.eyebrow}
            </p>
            <h2 className="mt-3 text-pretty text-3xl font-black text-slate-950 sm:text-4xl">
              {areaCopy.heading}
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
              {areaCopy.intro}
            </p>

            <ul
              aria-label={`${region.stateName} cities`}
              className="mt-6 flex flex-wrap gap-2"
            >
              {region.cities.map((city) => (
                <li
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm font-semibold",
                    city === region.visitorCity
                      ? "border-lime-500 bg-lime-100 text-slate-950"
                      : "border-slate-200 bg-white text-slate-700"
                  )}
                  key={city}
                >
                  {city === region.visitorCity ? (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin aria-hidden className="size-3.5 text-lime-700" />
                      {city}
                      <span className="sr-only"> (your city)</span>
                    </span>
                  ) : (
                    city
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-3">
            {bookingSteps.map(({ description, icon: Icon, title }) => (
              <div
                className="rounded-3xl border border-slate-200 bg-white p-5"
                key={title}
              >
                <div className="flex items-start gap-4">
                  <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-lime-300">
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-950">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {description}
                    </p>
                  </div>
                </div>
              </div>
            ))}
            <Link
              className={cn(
                buttonVariants(),
                "mt-2 h-12 w-full rounded-full bg-slate-950 font-bold text-white hover:bg-slate-800"
              )}
              search={{ step: "schedule" }}
              to="/book"
            >
              {areaCopy.ctaLabel}
              <ArrowRight className="size-4" />
            </Link>
            {areaCopy.secondaryCta ? (
              <Link
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "h-12 w-full rounded-full border-slate-300 bg-white font-bold text-slate-950 hover:bg-slate-100"
                )}
                to="/service-areas"
              >
                {areaCopy.secondaryCta}
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
