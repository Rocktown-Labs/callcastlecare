import {
  DRIVEWAY_CUSTOM_RATE_CENTS_PER_SQFT,
  DRIVEWAY_SURFACES,
  DRIVEWAY_TIER_CENTS,
  getCheckoutDepositCents,
  getDrivewayTierForSqft,
  getHouseTier,
  GUTTER_BRIGHTENING_CENTS,
  HEAVY_STAIN_CENTS,
  HOUSE_STORIES,
  PATIO_BASE_CENTS,
  PATIO_EXTRA_CENTS_PER_SQFT,
  PATIO_INCLUDED_SQFT,
  PRESSURE_WASHING_PLAN_NAMES,
  SIDING_TYPES,
  TECHNOLOGY_FEE_CENTS,
} from "@callcastlecare/api";
import type {
  DrivewayPreset,
  DrivewaySurface,
  PressureWashingQuote,
  PressureWashingScope,
  PressureWashingTier,
  SidingType,
} from "@callcastlecare/api";
import { cn } from "@callcastlecare/ui/lib/utils";
import { Link } from "@tanstack/react-router";
import { ImagePlus, Info, PhoneCall, X } from "lucide-react";
import type { ChangeEvent } from "react";
import { useState } from "react";

import type { PropertyEstimate } from "@/components/home/use-radar-address-autocomplete";
import {
  AERIAL_SAMPLE_CENTER,
  isInsideAerialCoverage,
} from "@/lib/pressure-washing/aerial-config";
import {
  getMeasuredDrivewaySqft,
  getPressureWashingQuote,
  hasPropertyRecord,
  includesDriveway,
  includesHouse,
  MAX_PRESSURE_WASHING_PHOTOS,
  prepChecklistItems,
} from "@/lib/pressure-washing/draft";
import type { PressureWashingDraft } from "@/lib/pressure-washing/draft";
import {
  addPressureWashingPhoto,
  MAX_PRESSURE_WASHING_PHOTO_BYTES,
  filterAvailablePressureWashingPhotos,
  getPressureWashingPhotoFile,
  removePressureWashingPhoto,
  usePressureWashingPhotoStoreVersion,
} from "@/lib/pressure-washing/photo-store";

import { AerialDrawMap } from "./aerial-draw-map";
import { PhotoThumbnail } from "./photo-thumbnail";

const wholeDollarFormatter = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
  style: "currency",
});
const centsFormatter = new Intl.NumberFormat("en-US", {
  currency: "USD",
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
  style: "currency",
});

const formatCents = (cents: number) =>
  (cents % 100 === 0 ? wholeDollarFormatter : centsFormatter).format(
    cents / 100
  );

const customRateLabel = `${formatCents(DRIVEWAY_CUSTOM_RATE_CENTS_PER_SQFT)} per sq ft`;

const PhotoPreview = ({
  file,
  isUploaded,
  label,
}: {
  file: File | undefined;
  isUploaded: boolean;
  label: string;
}) => {
  if (file) {
    return <PhotoThumbnail file={file} label={label} />;
  }
  if (isUploaded) {
    return (
      <div className="flex aspect-square items-center justify-center p-2 text-center text-[11px] font-semibold text-emerald-700">
        Uploaded
      </div>
    );
  }
  return (
    <div className="flex aspect-square items-center justify-center p-2 text-center text-[11px] text-slate-500">
      Add this photo again
    </div>
  );
};

const scopeOptions = [
  {
    description: "Driveway, front walkway, and porch.",
    id: "driveway",
    name: "Driveway",
    plan: PRESSURE_WASHING_PLAN_NAMES.curbReset,
  },
  {
    description: "Soft wash for siding, trim, soffits, fascia, and foundation.",
    id: "house",
    name: "House",
    plan: PRESSURE_WASHING_PLAN_NAMES.houseRefresh,
  },
  {
    description: "Driveway and house together at a package price.",
    id: "both",
    name: "Both",
    plan: PRESSURE_WASHING_PLAN_NAMES.fullCastleExterior,
  },
] as const satisfies readonly {
  description: string;
  id: PressureWashingScope;
  name: string;
  plan: string;
}[];

const drivewayPresetOptions = [
  { id: "one-car", label: "1-car", priceCents: DRIVEWAY_TIER_CENTS.small },
  { id: "two-car", label: "2-car", priceCents: DRIVEWAY_TIER_CENTS.standard },
  {
    id: "three-car",
    label: "3-car or long driveway",
    priceCents: DRIVEWAY_TIER_CENTS.large,
  },
  { id: "not-sure", label: "Not sure", priceCents: null },
] as const satisfies readonly {
  id: DrivewayPreset;
  label: string;
  priceCents: number | null;
}[];

const surfaceLabels = {
  asphalt: "Asphalt",
  concrete: "Concrete",
  pavers: "Pavers",
} as const satisfies Record<DrivewaySurface, string>;
const surfaceOptions = DRIVEWAY_SURFACES.map((id) => ({
  id,
  label: surfaceLabels[id],
}));

const sidingLabels = {
  brick: "Brick",
  "fiber-cement": "Fiber cement",
  other: "Other",
  stucco: "Stucco",
  vinyl: "Vinyl",
  wood: "Wood",
} as const satisfies Record<SidingType, string>;
const sidingOptions = SIDING_TYPES.map((id) => ({
  id,
  label: sidingLabels[id],
}));

const storyOptions = HOUSE_STORIES;

const tierLabel = {
  custom: "Custom",
  large: "Large",
  small: "Small",
  standard: "Standard",
} as const;

export interface PressureWashingConfiguratorProps {
  address: { lat: number; lng: number } | null;
  errors?: Record<string, string>;
  onChange: (next: PressureWashingDraft) => void;
  property: PropertyEstimate | null;
  /** True while the address lookup for home size is still running. */
  propertyLoading?: boolean;
  travelFeeCents: number;
  value: PressureWashingDraft;
}

const FieldError = ({ message }: { message?: string }) =>
  message ? (
    <p
      className="text-sm font-medium text-rose-600 outline-none"
      data-booking-error
      role="alert"
      tabIndex={-1}
    >
      {message}
    </p>
  ) : null;

const CheckRow = ({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) => (
  <label className="flex min-h-11 items-start gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-sm text-slate-700">
    <input
      checked={checked}
      className="mt-0.5 size-5 shrink-0 accent-lime-500"
      onChange={(event) => onChange(event.target.checked)}
      type="checkbox"
    />
    <span>{label}</span>
  </label>
);

const ChoiceButton = ({
  children,
  isSelected,
  label,
  onClick,
}: {
  children: React.ReactNode;
  isSelected: boolean;
  label?: string;
  onClick: () => void;
}) => (
  <button
    aria-label={label}
    aria-pressed={isSelected}
    className={cn(
      "min-h-11 rounded-2xl border p-2.5 text-left transition-colors sm:p-3",
      isSelected
        ? "border-lime-500 bg-lime-100 text-slate-950"
        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
    )}
    onClick={onClick}
    type="button"
  >
    {children}
  </button>
);

const Notice = ({ children }: { children: React.ReactNode }) => (
  <p className="flex gap-2 rounded-2xl border border-sky-200 bg-sky-50 p-3 text-sm leading-6 text-sky-950">
    <Info className="mt-1 size-4 shrink-0" />
    <span>{children}</span>
  </p>
);

const Section = ({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) => (
  <section className="grid gap-3 border-t border-slate-100 pt-4">
    <h4 className="text-base font-black">{title}</h4>
    {children}
  </section>
);

const GuardrailCopy = () => (
  <div className="grid gap-1 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs leading-5 text-slate-600">
    <p className="font-bold text-slate-950">Good to know</p>
    <p>House soft wash uses low pressure to protect siding.</p>
    <p>Oil and rust stains may lighten but may not fully disappear.</p>
    <p>We do not wash roofs or clean out gutters.</p>
    <p>We do not take on ladder-heavy work.</p>
  </div>
);

const SummaryRow = ({
  label,
  strong = false,
  tone = "default",
  value,
}: {
  label: string;
  strong?: boolean;
  tone?: "accent" | "default";
  value: string;
}) => (
  <div className="flex items-start justify-between gap-3">
    <span className={cn(strong ? "font-bold" : "text-white/80")}>{label}</span>
    <span
      className={cn(
        "shrink-0 font-bold",
        strong && "text-base font-black",
        tone === "accent" && "text-lime-300"
      )}
    >
      {value}
    </span>
  </div>
);

const PhotoSection = ({
  error,
  onChange,
  photos,
}: {
  error?: string;
  onChange: (photos: PressureWashingDraft["photos"]) => void;
  photos: PressureWashingDraft["photos"];
}) => {
  usePressureWashingPhotoStoreVersion();
  const [addMessage, setAddMessage] = useState("");

  const addFiles = (files: File[]) => {
    // Keep photos that were already uploaded or still have an in-memory file,
    // then apply the cap before adding new files.
    const kept = filterAvailablePressureWashingPhotos(photos);
    const remaining = Math.max(0, MAX_PRESSURE_WASHING_PHOTOS - kept.length);
    const imageFiles = files.filter(
      (file) => file.type.startsWith("image/") || file.type === ""
    );
    const addedResults = imageFiles
      .slice(0, remaining)
      .map((file) => addPressureWashingPhoto(file));
    const added = addedResults.filter(
      (photo): photo is NonNullable<typeof photo> => Boolean(photo)
    );
    let nextMessage = "";
    if (files.length > imageFiles.length) {
      nextMessage = "Only image files can be added.";
    } else if (imageFiles.length > remaining) {
      nextMessage = `You can add up to ${MAX_PRESSURE_WASHING_PHOTOS} photos.`;
    } else if (added.length < addedResults.length) {
      nextMessage = `Some photos could not be added. Keep each photo under ${Math.round(
        MAX_PRESSURE_WASHING_PHOTO_BYTES / (1024 * 1024)
      )} MB.`;
    }
    setAddMessage(nextMessage);
    onChange([...kept, ...added]);
  };

  return (
    <Section title="Photos">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm leading-6 text-slate-600">
          Add at least 1 photo of the areas to wash. We use photos to confirm
          size and stains.
        </p>
        <span className="shrink-0 text-xs font-semibold text-slate-500">
          {photos.length} of {MAX_PRESSURE_WASHING_PHOTOS}
        </span>
      </div>
      <label className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-sm font-semibold text-slate-700 hover:border-lime-500">
        <ImagePlus className="size-4" />
        Add photos
        <input
          accept="image/*"
          aria-label="Add pressure washing photos"
          className="sr-only"
          multiple
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            addFiles([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
          type="file"
        />
      </label>
      {photos.length > 0 ? (
        <ul aria-label="Selected photos" className="grid grid-cols-3 gap-2">
          {photos.map((photo) => {
            const file = getPressureWashingPhotoFile(photo.id);
            const isUploaded =
              typeof photo.mediaAssetId === "number" &&
              Boolean(photo.storagePath);
            return (
              <li
                className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                key={photo.id}
              >
                <PhotoPreview
                  file={file}
                  isUploaded={isUploaded}
                  label={photo.name}
                />
                <button
                  aria-label={`Remove ${photo.name}`}
                  className="absolute right-1 top-1 flex size-8 items-center justify-center rounded-full bg-white/95 text-slate-950 shadow"
                  onClick={() => {
                    removePressureWashingPhoto(photo.id);
                    onChange(photos.filter(({ id }) => id !== photo.id));
                  }}
                  type="button"
                >
                  <X className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {addMessage ? (
        <p
          className="text-sm font-medium text-rose-600 outline-none"
          data-booking-error
          role="alert"
          tabIndex={-1}
        >
          {addMessage}
        </p>
      ) : null}
      <p className="text-xs text-slate-500">
        Photos upload securely when you continue. We use them to confirm size
        and staining before the final invoice.
      </p>
      <FieldError message={error} />
    </Section>
  );
};

export const PressureWashingSummary = ({
  quote,
  travelFeeCents,
}: {
  quote: PressureWashingQuote | null;
  travelFeeCents: number;
}) => {
  if (!quote) {
    return (
      <div
        className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600"
        data-testid="pressure-washing-summary"
      >
        Pick what to wash and a size to see your price.
      </div>
    );
  }

  const totalCents =
    quote.subtotalCents + travelFeeCents + TECHNOLOGY_FEE_CENTS;
  const depositCents = getCheckoutDepositCents(totalCents);
  const balanceCents = totalCents - depositCents;

  return (
    <div
      aria-live="polite"
      className="grid gap-2 rounded-2xl bg-slate-950 p-4 text-sm text-white"
      data-testid="pressure-washing-summary"
    >
      <p className="text-xs font-black uppercase tracking-widest text-lime-300">
        Your price
      </p>
      <SummaryRow
        label={quote.planLabel}
        value={quote.isCustom ? "Quote" : formatCents(quote.planCents)}
      />
      {quote.packageMath ? (
        <p className="text-xs leading-5 text-white/70">{quote.packageMath}</p>
      ) : null}
      {quote.savingsCents > 0 ? (
        <SummaryRow
          label="Package savings vs separate"
          tone="accent"
          value={`-${formatCents(quote.savingsCents)}`}
        />
      ) : null}
      {quote.addOns.map((addOn) => (
        <div key={addOn.id}>
          <SummaryRow
            label={addOn.label}
            value={quote.isCustom ? "In final quote" : formatCents(addOn.cents)}
          />
          <p className="text-xs leading-5 text-white/60">{addOn.note}</p>
        </div>
      ))}
      <SummaryRow
        label="Travel fee"
        value={travelFeeCents > 0 ? formatCents(travelFeeCents) : "Free"}
      />
      <SummaryRow
        label="Technology fee"
        value={formatCents(TECHNOLOGY_FEE_CENTS)}
      />
      <div className="mt-1 grid gap-1 border-t border-white/15 pt-2">
        {quote.isCustom ? (
          <>
            <SummaryRow
              label="Deposit today"
              strong
              tone="accent"
              value={formatCents(depositCents)}
            />
            <p className="text-xs leading-5 text-white/70">
              This is a custom quote. We confirm the price from your photos
              before any balance is charged.
              {quote.customReferenceCents === null
                ? ""
                : ` Driveway reference: ${formatCents(
                    quote.customReferenceCents
                  )} at ${customRateLabel}.`}
            </p>
          </>
        ) : (
          <>
            <SummaryRow label="Total" strong value={formatCents(totalCents)} />
            <SummaryRow
              label="Deposit today"
              tone="accent"
              value={formatCents(depositCents)}
            />
            <SummaryRow
              label="Balance after service"
              value={formatCents(balanceCents)}
            />
          </>
        )}
      </div>
      <p className="text-xs leading-5 text-white/60">
        Optional tip is added at checkout. You share contact details after you
        see this price.
      </p>
    </div>
  );
};

const NO_ERRORS: Record<string, string> = {};

/**
 * Pressure washing configurator plus live price summary.
 * Rendered in the /book wizard Details step only.
 */
// eslint-disable-next-line complexity -- One form with conditional driveway and house sections.
export const PressureWashingConfigurator = ({
  address,
  errors = NO_ERRORS,
  onChange,
  property,
  propertyLoading = false,
  travelFeeCents,
  value,
}: PressureWashingConfiguratorProps) => {
  const quote = getPressureWashingQuote(value);
  const measuredSqft = getMeasuredDrivewaySqft(value);
  const measuredTier =
    measuredSqft === null ? null : getDrivewayTierForSqft(measuredSqft);
  const houseStories = value.house.stories;
  const parsedHomeSqft = Number(value.house.homeSqft);
  let houseTier: PressureWashingTier | null = null;
  if (houseStories === "3+") {
    houseTier = "custom";
  } else if (
    houseStories &&
    Number.isFinite(parsedHomeSqft) &&
    parsedHomeSqft > 0
  ) {
    houseTier = getHouseTier(parsedHomeSqft, houseStories);
  }
  const showDriveway = includesDriveway(value);
  const showHouse = includesHouse(value);

  const update = (patch: Partial<PressureWashingDraft>) =>
    onChange({ ...value, ...patch });
  const updateDriveway = (patch: Partial<PressureWashingDraft["driveway"]>) =>
    update({ driveway: { ...value.driveway, ...patch } });
  const updateHouse = (patch: Partial<PressureWashingDraft["house"]>) =>
    update({ house: { ...value.house, ...patch } });
  const updateAddOns = (patch: Partial<PressureWashingDraft["addOns"]>) =>
    update({ addOns: { ...value.addOns, ...patch } });

  return (
    <div
      className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-4 text-slate-950 sm:p-5"
      data-testid="pressure-washing-configurator"
    >
      <div>
        <p className="text-xs font-black uppercase tracking-widest text-lime-700">
          Pressure Washing
        </p>
        <h3 className="mt-1 text-lg font-black">What should we wash?</h3>
      </div>

      <fieldset
        aria-label="Pressure washing scope"
        className="grid grid-cols-3 gap-2"
      >
        {scopeOptions.map((option) => (
          <ChoiceButton
            isSelected={value.scope === option.id}
            key={option.id}
            onClick={() =>
              update({
                addOns:
                  option.id === "driveway"
                    ? { ...value.addOns, gutterBrightening: false }
                    : value.addOns,
                scope: option.id,
              })
            }
          >
            <span className="block text-sm font-bold">{option.name}</span>
            <span className="mt-1 block text-[11px] font-semibold text-lime-700">
              {option.plan}
            </span>
            <span className="mt-1 hidden text-xs leading-5 text-slate-500 sm:block">
              {option.description}
            </span>
          </ChoiceButton>
        ))}
      </fieldset>
      <FieldError message={errors["pw.scope"]} />

      {showDriveway ? (
        <Section title="Driveway size">
          <p className="text-sm leading-6 text-slate-600">
            Tap each corner of your driveway, walkway, and porch. Drag a corner
            to adjust it.
          </p>
          {address && !isInsideAerialCoverage(address) ? (
            <p
              className="rounded-2xl bg-amber-50 p-3 text-sm leading-6 text-amber-950"
              data-testid="aerial-out-of-coverage"
            >
              Aerial view covers Arkansas addresses for now. Pick your driveway
              size below instead.
            </p>
          ) : (
            <AerialDrawMap
              center={
                address ?? {
                  lat: AERIAL_SAMPLE_CENTER.lat,
                  lng: AERIAL_SAMPLE_CENTER.lng,
                }
              }
              centerNotice={address ? null : AERIAL_SAMPLE_CENTER.label}
              measuredSqft={measuredSqft}
              onPolygonChange={(polygon) =>
                updateDriveway({
                  polygon,
                  preset: polygon.length >= 3 ? "" : value.driveway.preset,
                })
              }
              polygon={value.driveway.polygon}
            />
          )}
          {measuredSqft !== null && measuredTier ? (
            <p
              className="rounded-2xl bg-lime-50 p-3 text-sm font-semibold text-slate-950"
              data-testid="driveway-measured-tier"
            >
              {measuredSqft.toLocaleString()} sq ft measured.{" "}
              {measuredTier === "custom"
                ? `Over 1,000 sq ft is a custom quote at ${customRateLabel}.`
                : `${tierLabel[measuredTier]} driveway: ${formatCents(
                    DRIVEWAY_TIER_CENTS[measuredTier]
                  )}.`}
            </p>
          ) : null}

          <p className="text-sm font-semibold">No drawing needed</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {drivewayPresetOptions.map((option) => (
              <ChoiceButton
                isSelected={
                  measuredSqft === null && value.driveway.preset === option.id
                }
                key={option.id}
                onClick={() =>
                  updateDriveway({ polygon: [], preset: option.id })
                }
              >
                <span className="block text-sm font-bold">{option.label}</span>
                <span className="mt-1 block text-xs font-semibold text-lime-700">
                  {option.priceCents === null
                    ? `${formatCents(DRIVEWAY_TIER_CENTS.standard)} to start`
                    : formatCents(option.priceCents)}
                </span>
              </ChoiceButton>
            ))}
          </div>
          {value.driveway.preset === "not-sure" && measuredSqft === null ? (
            <p className="text-sm leading-6 text-slate-600">
              We start you at Standard,{" "}
              {formatCents(DRIVEWAY_TIER_CENTS.standard)}. Size is confirmed
              from photos before we charge the balance.
            </p>
          ) : null}
          <FieldError message={errors["pw.drivewaySize"]} />

          <p className="text-sm font-semibold">Surface</p>
          <div className="grid grid-cols-3 gap-2">
            {surfaceOptions.map((option) => (
              <ChoiceButton
                isSelected={value.driveway.surface === option.id}
                key={option.id}
                onClick={() => updateDriveway({ surface: option.id })}
              >
                <span className="text-sm font-bold">{option.label}</span>
              </ChoiceButton>
            ))}
          </div>
          <FieldError message={errors["pw.surface"]} />

          <p className="text-sm font-semibold">
            Heavy stains like oil, rust, or red clay?
          </p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["yes", "Yes"],
                ["no", "No"],
              ] as const
            ).map(([id, label]) => (
              <ChoiceButton
                isSelected={value.driveway.heavyStains === id}
                key={id}
                onClick={() => updateDriveway({ heavyStains: id })}
              >
                <span className="text-sm font-bold">{label}</span>
              </ChoiceButton>
            ))}
          </div>
          {value.driveway.heavyStains === "yes" ? (
            <p className="text-xs leading-5 text-slate-600">
              Adds {formatCents(HEAVY_STAIN_CENTS)} for stain treatment. We
              confirm it from your photos and remove it before the final invoice
              if staining is light.
            </p>
          ) : null}
          <FieldError message={errors["pw.heavyStains"]} />

          <CheckRow
            checked={value.driveway.carsWillBeMoved}
            label="Cars will be moved off the driveway before we arrive."
            onChange={(checked) => updateDriveway({ carsWillBeMoved: checked })}
          />
          <FieldError message={errors["pw.carsWillBeMoved"]} />
        </Section>
      ) : null}

      {showHouse ? (
        <Section title="House details">
          {value.house.prefillSource === "rentcast" ? (
            <Notice>
              We filled in size and stories from property records. Edit them if
              they look off.
            </Notice>
          ) : null}
          {!propertyLoading &&
          value.house.prefillSource !== "rentcast" &&
          !hasPropertyRecord(property) ? (
            <Notice>
              We could not find home size records for this address. Enter your
              best guess. We confirm it from photos before we charge the
              balance.
            </Notice>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-semibold">
              Home size (sq ft)
              <input
                className="h-11 rounded-2xl border border-slate-200 px-3 text-base font-normal outline-none focus:border-lime-500"
                inputMode="numeric"
                onChange={(event) =>
                  updateHouse({
                    homeSqft: event.target.value.replaceAll(/\D/gu, ""),
                    prefillSource: "manual",
                  })
                }
                placeholder="1800"
                value={value.house.homeSqft}
              />
            </label>
            <div className="grid gap-1">
              <span className="text-sm font-semibold">Stories</span>
              <div className="grid grid-cols-3 gap-2">
                {storyOptions.map((story) => (
                  <ChoiceButton
                    isSelected={value.house.stories === story}
                    key={story}
                    label={`${story} ${story === "1" ? "story" : "stories"}`}
                    onClick={() =>
                      updateHouse({ prefillSource: "manual", stories: story })
                    }
                  >
                    <span className="text-sm font-bold">{story}</span>
                  </ChoiceButton>
                ))}
              </div>
            </div>
          </div>
          <FieldError message={errors["pw.homeSqft"] ?? errors["pw.stories"]} />
          {houseTier ? (
            <p className="rounded-2xl bg-lime-50 p-3 text-sm font-semibold">
              {houseTier === "custom"
                ? "3+ stories or over 3,000 sq ft is a custom quote."
                : `${tierLabel[houseTier]} house.`}
            </p>
          ) : null}

          <p className="text-sm font-semibold">Siding</p>
          <div className="grid grid-cols-3 gap-2">
            {sidingOptions.map((option) => (
              <ChoiceButton
                isSelected={value.house.sidingType === option.id}
                key={option.id}
                onClick={() => updateHouse({ sidingType: option.id })}
              >
                <span className="text-sm font-bold">{option.label}</span>
              </ChoiceButton>
            ))}
          </div>
          <FieldError message={errors["pw.sidingType"]} />
        </Section>
      ) : null}

      {value.scope ? (
        <>
          <Section title="Add-ons">
            <CheckRow
              checked={value.addOns.patio}
              label={`Back patio. ${formatCents(PATIO_BASE_CENTS)} up to ${PATIO_INCLUDED_SQFT} sq ft, then ${formatCents(PATIO_EXTRA_CENTS_PER_SQFT)} per sq ft.`}
              onChange={(checked) => updateAddOns({ patio: checked })}
            />
            {value.addOns.patio ? (
              <label className="grid gap-1 text-sm font-semibold">
                Patio size (sq ft)
                <input
                  className="h-11 rounded-2xl border border-slate-200 px-3 text-base font-normal outline-none focus:border-lime-500"
                  inputMode="numeric"
                  onChange={(event) =>
                    updateAddOns({
                      patioSqft: event.target.value.replaceAll(/\D/gu, ""),
                    })
                  }
                  placeholder="300"
                  value={value.addOns.patioSqft}
                />
              </label>
            ) : null}
            {value.addOns.patio ? (
              <FieldError message={errors["pw.patioSqft"]} />
            ) : null}
            {showHouse ? (
              <CheckRow
                checked={value.addOns.gutterBrightening}
                label={`Gutter exterior brightening. ${formatCents(GUTTER_BRIGHTENING_CENTS)}. Outside face only.`}
                onChange={(checked) =>
                  updateAddOns({ gutterBrightening: checked })
                }
              />
            ) : null}
          </Section>

          <Section title="Outdoor water">
            <p className="text-sm font-semibold">
              Is there a working outdoor spigot we can use?
            </p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["yes", "Yes"],
                  ["no", "No"],
                ] as const
              ).map(([id, label]) => (
                <ChoiceButton
                  isSelected={value.spigot === id}
                  key={id}
                  label={`Spigot ${label}`}
                  onClick={() => update({ spigot: id })}
                >
                  <span className="text-sm font-bold">{label}</span>
                </ChoiceButton>
              ))}
            </div>
            {value.spigot === "no" ? (
              <div
                className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm leading-6 text-amber-950"
                role="alert"
              >
                <PhoneCall className="mt-1 size-4 shrink-0" />
                <p>
                  We need a working outdoor spigot to book online. Call or text
                  us through the{" "}
                  <Link className="font-bold underline" to="/help">
                    help page
                  </Link>{" "}
                  and we will find a way to get it done.
                </p>
              </div>
            ) : (
              <FieldError message={errors["pw.spigot"]} />
            )}
          </Section>

          <PhotoSection
            error={errors["pw.photos"]}
            onChange={(photos) => update({ photos })}
            photos={value.photos}
          />

          <Section title="Prep checklist">
            <p className="text-sm text-slate-600">
              Please have these done before we arrive.
            </p>
            {prepChecklistItems.map((item) => (
              <CheckRow
                checked={value.prep[item.id]}
                key={item.id}
                label={item.label}
                onChange={(checked) =>
                  update({ prep: { ...value.prep, [item.id]: checked } })
                }
              />
            ))}
            <FieldError message={errors["pw.prep"]} />
          </Section>

          <GuardrailCopy />
        </>
      ) : null}

      <PressureWashingSummary quote={quote} travelFeeCents={travelFeeCents} />
    </div>
  );
};
