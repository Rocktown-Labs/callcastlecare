import { Button } from "@callcastlecare/ui/components/button";
import { Label } from "@callcastlecare/ui/components/label";
import { cn } from "@callcastlecare/ui/lib/utils";
import { Link, useNavigate } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { Calendar, ChevronDown, Clock } from "lucide-react";
import type { FormEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { PressureWashingConfigurator } from "@/components/pressure-washing/pressure-washing-configurator";
import {
  applyPropertyPrefill,
  createEmptyPressureWashingDraft,
  readStoredPressureWashingDraft,
  syncPressureWashingAddress,
  writeStoredPressureWashingDraft,
} from "@/lib/pressure-washing/draft";
import type { PressureWashingDraft } from "@/lib/pressure-washing/draft";
import {
  bookingTimeSlots,
  fetchBookingAvailability,
  isBookingTimeSlot,
} from "@/lib/scheduling";
import type { BookingTimeSlot } from "@/lib/scheduling";
import { serviceIdSchema, serviceOptions } from "@/lib/service-catalog";

import { RadarAddressInput } from "./radar-address-input";
import ServiceAvailability from "./service-availability";
import { validateAddress } from "./use-radar-address-autocomplete";
import type {
  PropertyEstimate,
  RadarAddressSuggestion,
  TravelEstimateClient,
} from "./use-radar-address-autocomplete";

const todayDateValue = () => new Date().toISOString().slice(0, 10);

const bookingSchema = z.object({
  address: z.string().min(5, "Enter a service address."),
  date: z
    .string()
    .min(1, "Choose a date.")
    .refine((value) => !value || value >= todayDateValue(), {
      message: "Choose today or a future date.",
    }),
  services: z.array(serviceIdSchema).min(1),
  timeSlot: z.enum(bookingTimeSlots, {
    message: "Choose one of the available time windows.",
  }),
});

type ServiceId = (typeof serviceOptions)[number]["id"];
type BookingErrors = Partial<
  Record<keyof z.infer<typeof bookingSchema>, string>
>;

export const heroGridVariants = ["A", "B"] as const;
export type HeroGridVariant = (typeof heroGridVariants)[number];

const heroGridClassName: Record<HeroGridVariant, string> = {
  A: "grid-cols-4",
  B: "grid-cols-2",
};

export default function HeroSection({
  heroGrid = "A",
}: {
  heroGrid?: HeroGridVariant;
}) {
  const navigate = useNavigate({ from: "/" });
  const [pressureWashing, setPressureWashing] = useState<PressureWashingDraft>(
    createEmptyPressureWashingDraft
  );
  const [isPressureWashingLoaded, setIsPressureWashingLoaded] = useState(false);
  const [addressPoint, setAddressPoint] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [property, setProperty] = useState<PropertyEstimate | null>(null);
  const [travel, setTravel] = useState<TravelEstimateClient | null>(null);
  const [isPropertyLoading, setIsPropertyLoading] = useState(false);
  const addressLookupId = useRef(0);
  const [selectedServices, setSelectedServices] = useState<ServiceId[]>([]);
  const [address, setAddress] = useState("");
  const [date, setDate] = useState("");
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<
    BookingTimeSlot | ""
  >("");
  const [availableTimeSlots, setAvailableTimeSlots] = useState<
    BookingTimeSlot[]
  >([...bookingTimeSlots]);
  const [isAddressValidated, setIsAddressValidated] = useState(false);
  const [errors, setErrors] = useState<BookingErrors>({});

  useEffect(() => {
    let isCurrent = true;

    const loadAvailability = async () => {
      try {
        const availability = await fetchBookingAvailability(date);
        if (!isCurrent) {
          return;
        }

        setAvailableTimeSlots(availability.availableSlots);
        if (
          selectedTimeSlot &&
          !availability.availableSlots.includes(selectedTimeSlot)
        ) {
          setSelectedTimeSlot("");
        }
      } catch {
        if (isCurrent) {
          setAvailableTimeSlots([...bookingTimeSlots]);
        }
      }
    };

    void loadAvailability();

    return () => {
      isCurrent = false;
    };
  }, [date, selectedTimeSlot]);

  // Client-only: the draft lives in localStorage, so load it after mount to
  // keep the server render and the first client render identical.
  useEffect(() => {
    // eslint-disable-next-line react/react-compiler -- Read localStorage after hydration so server and client markup match.
    setPressureWashing(readStoredPressureWashingDraft());
    setIsPressureWashingLoaded(true);
  }, []);

  // Write only after the stored draft is in state, so the empty initial draft
  // never overwrites it.
  useEffect(() => {
    if (isPressureWashingLoaded) {
      writeStoredPressureWashingDraft(pressureWashing);
    }
  }, [isPressureWashingLoaded, pressureWashing]);

  const isPressureWashingSelected =
    selectedServices.includes("pressure-washing");

  const toggleService = (serviceId: ServiceId) => {
    setSelectedServices((current) =>
      current.includes(serviceId)
        ? current.filter((id) => id !== serviceId)
        : [...current, serviceId]
    );
    setErrors((current) => ({ ...current, services: undefined }));
  };

  const handleAddressChange = (value: string) => {
    setAddress(value);
    setIsAddressValidated(false);
    setAddressPoint(null);
    setProperty(null);
    setTravel(null);
    addressLookupId.current += 1;
    setIsPropertyLoading(false);
    setErrors((current) => ({ ...current, address: undefined }));
  };

  const handleAddressSelect = async (suggestion: RadarAddressSuggestion) => {
    setAddress(suggestion.label);
    setIsAddressValidated(true);
    setErrors((current) => ({ ...current, address: undefined }));
    const suggestionPoint =
      suggestion.latitude !== null && suggestion.longitude !== null
        ? { lat: suggestion.latitude, lng: suggestion.longitude }
        : null;
    setAddressPoint(suggestionPoint);
    setProperty(suggestion.property ?? null);
    setTravel(suggestion.travel ?? null);
    setPressureWashing((current) =>
      applyPropertyPrefill(
        syncPressureWashingAddress(current, suggestionPoint),
        suggestion.property ?? null
      )
    );

    addressLookupId.current += 1;
    const lookupId = addressLookupId.current;
    setIsPropertyLoading(true);
    try {
      const validated = await validateAddress(suggestion.label, {
        includeProperty: true,
      });
      if (validated && lookupId === addressLookupId.current) {
        const validatedPoint =
          validated.latitude !== null && validated.longitude !== null
            ? { lat: validated.latitude, lng: validated.longitude }
            : null;
        if (validatedPoint) {
          setAddressPoint(validatedPoint);
        }
        setProperty(validated.property ?? null);
        setTravel(validated.travel ?? null);
        setPressureWashing((current) =>
          applyPropertyPrefill(
            syncPressureWashingAddress(current, validatedPoint),
            validated.property ?? null
          )
        );
      }
    } catch {
      // Home size stays editable, so a failed lookup only skips the prefill.
    } finally {
      if (lookupId === addressLookupId.current) {
        setIsPropertyLoading(false);
      }
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = bookingSchema.safeParse({
      address,
      date,
      services: selectedServices,
      timeSlot: selectedTimeSlot,
    });

    if (!result.success) {
      const nextErrors: BookingErrors = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof BookingErrors;
        nextErrors[field] ??= issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    toast.success("Service request started");
    navigate({
      search: {
        address: result.data.address,
        date: result.data.date,
        services: result.data.services.join(","),
        // Price before contact: pressure washing opens on Details.
        step: result.data.services.includes("pressure-washing")
          ? "details"
          : "contact",
        timeSlot: result.data.timeSlot,
      },
      to: "/book",
    });
  };

  return (
    <section className="relative min-h-screen overflow-hidden bg-[#080c16] pt-20">
      <div className="absolute inset-x-0 bottom-0 top-20 hidden sm:block">
        <Image
          alt=""
          aria-hidden="true"
          className="size-full object-cover object-center opacity-90"
          layout="fullWidth"
          priority
          src="/callcastlecare/media/hero-workers-bg.jpg"
        />
        <div className="absolute inset-0 bg-slate-950/35" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/58 to-slate-950/20" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/85 to-transparent" />
      </div>

      <div className="relative mx-auto grid min-h-[calc(100svh-80px)] max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_460px] lg:px-8">
        <div className="max-w-3xl space-y-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-lime-300/30 bg-lime-300/15 px-3 py-1 text-sm font-medium text-lime-100 shadow-lg shadow-lime-950/20">
            <span className="size-2 rounded-full bg-lime-300" />
            Now serving Arkansas
          </div>

          <h1 className="max-w-4xl text-pretty text-5xl font-black leading-tight text-white sm:text-6xl lg:text-7xl">
            Book home services like you book a ride.
          </h1>

          <p className="max-w-2xl text-lg leading-8 text-white/65">
            CallCastleCare brings vetted lawn care, laundry pickup, window
            washing, and pressure washing into one simple home service
            marketplace across Arkansas.
          </p>

          <ServiceAvailability />
        </div>

        <form
          className="rounded-3xl border border-white/15 bg-slate-950/80 p-5 text-white shadow-2xl shadow-slate-950/50 backdrop-blur-xl"
          onSubmit={handleSubmit}
        >
          <h2 className="text-lg font-bold text-white">Book a service</h2>

          <div className="mt-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <Label className="text-white/60">Services</Label>
              <fieldset
                aria-label="Prototype layout"
                className="flex items-center gap-1 rounded-full border border-dashed border-white/20 px-2 py-0.5 text-[11px] text-white/50"
                data-testid="hero-grid-toggle"
              >
                <span>Prototype layout</span>
                {heroGridVariants.map((variant) => (
                  <Link
                    aria-current={variant === heroGrid ? "true" : undefined}
                    className={cn(
                      "rounded-full px-1.5 font-bold",
                      variant === heroGrid
                        ? "bg-lime-300 text-slate-950"
                        : "hover:text-white"
                    )}
                    key={variant}
                    replace
                    resetScroll={false}
                    search={{ heroGrid: variant }}
                    to="/"
                  >
                    {variant}
                  </Link>
                ))}
              </fieldset>
            </div>
            <div
              className={cn("grid gap-2", heroGridClassName[heroGrid])}
              data-hero-grid={heroGrid}
              data-testid="hero-service-grid"
            >
              {serviceOptions.map(({ icon: Icon, id, name }) => {
                const isSelected = selectedServices.includes(id);

                return (
                  <button
                    className={cn(
                      "flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-sm transition-colors",
                      isSelected
                        ? "border-lime-400 bg-lime-400/15 text-lime-200"
                        : "border-white/10 bg-white/[0.04] text-white/55 hover:border-white/20 hover:bg-white/[0.08]"
                    )}
                    aria-pressed={isSelected}
                    key={id}
                    onClick={() => toggleService(id)}
                    type="button"
                  >
                    <Icon className="size-6" />
                    <span className="text-center leading-tight">{name}</span>
                  </button>
                );
              })}
            </div>
            {errors.services ? (
              <p className="text-sm text-rose-300">
                Select at least one service.
              </p>
            ) : null}
          </div>

          {isPressureWashingSelected ? (
            // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Delegated Enter guard for the inputs inside; the section itself is not a control.
            <section
              aria-label="Pressure washing details"
              className="mt-5 max-h-[70vh] overflow-y-auto rounded-2xl bg-white p-3 text-slate-950"
              onKeyDown={(event) => {
                // The configurator sits inside the hero form; Enter in its
                // inputs must not submit the booking form.
                if (
                  event.key === "Enter" &&
                  event.target instanceof HTMLInputElement
                ) {
                  event.preventDefault();
                }
              }}
            >
              <PressureWashingConfigurator
                address={addressPoint}
                onChange={setPressureWashing}
                property={property}
                propertyLoading={isPropertyLoading}
                travelFeeCents={travel?.feeCents ?? 0}
                value={pressureWashing}
              />
            </section>
          ) : null}

          <div className="mt-5 flex flex-col gap-2">
            <Label className="text-white/60">Address</Label>
            <RadarAddressInput
              error={errors.address}
              isValidated={isAddressValidated}
              onChange={handleAddressChange}
              onSelectSuggestion={(suggestion) => {
                void handleAddressSelect(suggestion);
              }}
              tone="dark"
              value={address}
            />
            {errors.address ? (
              <p className="text-sm text-rose-300">{errors.address}</p>
            ) : null}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label className="text-white/60">Date</Label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/35" />
                <input
                  className="h-11 w-full appearance-none rounded-2xl border border-white/10 bg-white/[0.04] pl-10 pr-10 text-sm text-white outline-none focus:border-lime-300/50 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0"
                  min={todayDateValue()}
                  onChange={(event) => {
                    setDate(event.target.value);
                    setErrors((current) => ({ ...current, date: undefined }));
                  }}
                  type="date"
                  value={date}
                />
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/45"
                />
              </div>
              {errors.date ? (
                <p className="text-sm text-rose-300">{errors.date}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Label className="text-white/60">Time</Label>
              <div className="relative">
                <Clock className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/35" />
                <select
                  className="h-11 w-full appearance-none truncate rounded-2xl border border-white/10 bg-slate-950 pl-10 pr-10 text-sm font-semibold text-white outline-none focus:border-lime-300/50"
                  onChange={(event) => {
                    if (isBookingTimeSlot(event.target.value)) {
                      setSelectedTimeSlot(event.target.value);
                    }
                  }}
                  value={selectedTimeSlot}
                >
                  {availableTimeSlots.length > 0 ? (
                    <>
                      <option disabled value="">
                        Choose A Time
                      </option>
                      {availableTimeSlots.map((timeSlot) => (
                        <option key={timeSlot}>{timeSlot}</option>
                      ))}
                    </>
                  ) : (
                    <option>No slots open</option>
                  )}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-lime-200"
                />
              </div>
            </div>
          </div>

          <Button
            className="mt-6 h-12 w-full rounded-2xl bg-lime-300 text-base font-semibold text-slate-950 hover:bg-lime-200"
            type="submit"
          >
            Get quote
          </Button>
          <p className="mt-3 text-xs leading-5 text-slate-500">
            Pick services now. We will guide the exact details next.
          </p>
        </form>
      </div>
    </section>
  );
}
