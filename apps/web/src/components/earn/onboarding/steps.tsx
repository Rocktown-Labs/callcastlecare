import {
  equipmentOwnershipLabels,
  equipmentOwnershipOptions,
  providerEquipmentCatalog,
  providerLaneLabels,
  providerLanes,
  providerReadinessLabels,
} from "@callcastlecare/api";
import type {
  EquipmentOwnership,
  ProviderLane,
  ProviderReadinessResult,
} from "@callcastlecare/api";
import { formatUsPhoneInput } from "@callcastlecare/api/validation";
import { Label } from "@callcastlecare/ui/components/label";
import { cn } from "@callcastlecare/ui/lib/utils";
import {
  AlertTriangle,
  BadgeCheck,
  Box,
  CalendarDays,
  Check,
  Crown,
  Droplets,
  FileText,
  Grid2x2,
  HardHat,
  Lock,
  Mail,
  Package,
  Phone,
  Scissors,
  ShieldCheck,
  Upload,
  User,
  Video,
} from "lucide-react";
import type { ChangeEvent } from "react";

import { RadarAddressInput } from "@/components/home/radar-address-input";
import type { RadarAddressSuggestion } from "@/components/home/use-radar-address-autocomplete";

import {
  CheckRow,
  ChoiceChip,
  SectionCard,
  SegmentedControl,
  SelectField,
  TextField,
} from "./controls";
import {
  availabilityDays,
  availabilityWindows,
  cargoSizes,
  crewFamiliarityOptions,
} from "./draft";
import type {
  ApplicationDraft,
  ApplicationFiles,
  ApplicationSecrets,
  PressureDraft,
  StepErrors,
  Track,
} from "./draft";
import { FieldError, VehicleLookup, WizardInput } from "./wizard-fields";

export interface StepProps {
  draft: ApplicationDraft;
  errors: StepErrors;
  files: ApplicationFiles;
  readiness: ProviderReadinessResult;
  secrets: ApplicationSecrets;
  setFiles: (patch: Partial<ApplicationFiles>) => void;
  sessionPending: boolean;
  setSecrets: (patch: Partial<ApplicationSecrets>) => void;
  signedIn: boolean;
  update: (patch: Partial<ApplicationDraft>) => void;
}

const laneIcons: Record<ProviderLane, typeof Scissors> = {
  laundry: Box,
  lawncare: Scissors,
  "pressure-washing": Droplets,
  "window-washing": Grid2x2,
};

const trackCards: {
  badge: string;
  bullets: string[];
  icon: typeof Crown;
  id: Track;
  price: string;
  priceNote: string;
  subLabel: string;
  title: string;
}[] = [
  {
    badge: "Now Onboarding • Fastest Start",
    bullets: [
      "Bring your own vehicle and equipment.",
      "Claim 2-hour ZIP route blocks that fit your week.",
      "Earn 60% to 80% per job. Start at 60/40, reach Gold 70/30 after 25 jobs at 4.7 stars, and Elite 80/20 after 75 jobs at 4.9 stars.",
      "Stripe Connect payouts unlock after screening approval.",
    ],
    icon: Crown,
    id: "contractor_1099",
    price: "$50",
    priceNote: "one-time background and MVR screening",
    subLabel: "1099 Independent Contractor",
    title: "Independent Pro Partner",
  },
  {
    badge: "Free Application • Hiring Waitlist",
    bullets: [
      "Apply to join a company-equipped field crew as route demand expands.",
      "CastleCare supplies the van, equipment, training, and a set schedule.",
      "Upload your resume to enter the CastleCare Crew Holding Portal.",
      "Applications are reviewed and advanced as local route revenue supports opening new crew seats. No dispatch access until hired.",
    ],
    icon: HardHat,
    id: "w2_applicant",
    price: "$0",
    priceNote: "to apply",
    subLabel: "W-2 Company Crew Track",
    title: "CastleCare Field Crew",
  },
];

export const TrackStep = ({ draft, errors, update }: StepProps) => (
  <div className="space-y-4">
    <div className="grid gap-4 lg:grid-cols-2">
      {trackCards.map((card) => {
        const selected = draft.track === card.id;
        const recommended = card.id === "contractor_1099";
        const Icon = card.icon;
        return (
          <button
            aria-pressed={selected}
            className={cn(
              "relative flex h-full flex-col rounded-3xl border p-6 text-left transition-colors",
              recommended
                ? "border-lime-300/35 bg-white/[0.04] hover:bg-white/[0.07]"
                : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]",
              selected &&
                "border-lime-300 bg-lime-300/[0.08] ring-2 ring-lime-300/40"
            )}
            data-testid={`track-${card.id}`}
            key={card.id}
            onClick={() => update({ track: card.id })}
            type="button"
          >
            <div className="flex items-start justify-between gap-3">
              <span
                className={cn(
                  "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold",
                  recommended
                    ? "bg-lime-300 text-slate-950"
                    : "border border-white/15 bg-white/[0.06] text-white/75"
                )}
              >
                {card.badge}
              </span>
              {selected ? (
                <span className="flex size-7 items-center justify-center rounded-full bg-lime-300 text-slate-950">
                  <Check className="size-4" />
                </span>
              ) : null}
            </div>
            <div className="mt-5 flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05]">
                <Icon className="size-5 text-lime-300" />
              </span>
              <div>
                <h4 className="text-xl font-bold text-white">{card.title}</h4>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/45">
                  {card.subLabel}
                </p>
              </div>
            </div>
            <div className="mt-5 flex items-baseline gap-2">
              <span className="text-4xl font-bold text-white">
                {card.price}
              </span>
              <span className="text-sm text-white/55">{card.priceNote}</span>
            </div>
            <ul className="mt-5 space-y-3 text-sm leading-6 text-white/70">
              {card.bullets.map((bullet) => (
                <li className="flex gap-2" key={bullet}>
                  <BadgeCheck className="mt-1 size-4 shrink-0 text-lime-300" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </button>
        );
      })}
    </div>
    <FieldError>{errors.track}</FieldError>
  </div>
);

const AccountAccessNote = ({
  sessionPending,
  signedIn,
}: {
  sessionPending: boolean;
  signedIn: boolean;
}) => {
  if (sessionPending) {
    return (
      <p className="rounded-2xl border border-white/15 bg-white/[0.05] p-4 text-sm text-white/65">
        Checking your sign-in status...
      </p>
    );
  }
  if (signedIn) {
    return (
      <p className="rounded-2xl border border-lime-300/25 bg-lime-300/10 p-4 text-sm text-lime-100">
        You are signed in. This application attaches to your current account.
      </p>
    );
  }
  return null;
};

export const AccountStep = ({
  draft,
  errors,
  onAddressChange,
  onAddressSelect,
  secrets,
  sessionPending,
  setSecrets,
  signedIn,
  update,
}: StepProps & {
  onAddressChange: (value: string) => void;
  onAddressSelect: (suggestion: RadarAddressSuggestion) => void;
}) => (
  <div className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2">
      <WizardInput
        autoComplete="given-name"
        error={errors.firstName}
        icon={User}
        id="earn-first-name"
        label="First name"
        onChange={(event) => update({ firstName: event.target.value })}
        value={draft.firstName}
      />
      <WizardInput
        autoComplete="family-name"
        error={errors.lastName}
        icon={User}
        id="earn-last-name"
        label="Last name"
        onChange={(event) => update({ lastName: event.target.value })}
        value={draft.lastName}
      />
      <WizardInput
        autoComplete="email"
        disabled={signedIn || sessionPending}
        error={errors.email}
        icon={Mail}
        id="earn-email"
        label="Email"
        onChange={(event) => update({ email: event.target.value })}
        type="email"
        value={draft.email}
      />
      <div>
        <WizardInput
          autoComplete="tel"
          error={errors.phone}
          icon={Phone}
          id="earn-phone"
          inputMode="tel"
          label="Mobile phone"
          onChange={(event) =>
            update({ phone: formatUsPhoneInput(event.target.value) })
          }
          value={draft.phone}
        />
        <p className="mt-2 text-xs leading-5 text-white/45">
          Email handles verification for now. We save your phone for route and
          SMS alerts once texting goes live.
        </p>
      </div>
      <WizardInput
        error={errors.dateOfBirth}
        icon={CalendarDays}
        id="earn-dob"
        label="Date of birth (18+)"
        onChange={(event) => update({ dateOfBirth: event.target.value })}
        type="date"
        value={draft.dateOfBirth}
      />
    </div>

    <div>
      <Label className="text-white/72">Home address</Label>
      <div className="mt-2">
        <RadarAddressInput
          error={errors.streetAddress}
          isValidated={draft.addressValidated}
          onChange={onAddressChange}
          onSelectSuggestion={onAddressSelect}
          tone="dark"
          value={draft.fullAddress || draft.streetAddress}
        />
      </div>
      <FieldError>{errors.streetAddress}</FieldError>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_6rem_8rem]">
        <TextField
          autoComplete="address-level2"
          error={errors.city}
          id="earn-city"
          label="City"
          onChange={(city) => update({ city })}
          value={draft.city}
        />
        <TextField
          autoComplete="address-level1"
          error={errors.state}
          id="earn-state"
          label="State"
          maxLength={2}
          onChange={(state) => update({ state: state.toUpperCase() })}
          value={draft.state}
        />
        <TextField
          autoComplete="postal-code"
          error={errors.zip}
          id="earn-zip"
          inputMode="numeric"
          label="ZIP"
          onChange={(zip) => update({ zip })}
          value={draft.zip}
        />
      </div>
    </div>

    {signedIn || sessionPending ? (
      <AccountAccessNote sessionPending={sessionPending} signedIn={signedIn} />
    ) : (
      <div className="grid gap-4 sm:grid-cols-2">
        <WizardInput
          autoComplete="new-password"
          error={errors.password}
          icon={Lock}
          id="earn-password"
          label="Create password"
          onChange={(event) => setSecrets({ password: event.target.value })}
          type="password"
          value={secrets.password}
        />
        <WizardInput
          autoComplete="new-password"
          error={errors.confirmPassword}
          icon={Lock}
          id="earn-confirm-password"
          label="Confirm password"
          onChange={(event) =>
            setSecrets({ confirmPassword: event.target.value })
          }
          type="password"
          value={secrets.confirmPassword}
        />
        <p className="text-xs leading-5 text-white/45 sm:col-span-2">
          Both tracks create a real CastleCare account with this email. We never
          ask for your SSN or bank details here.
        </p>
      </div>
    )}
  </div>
);

const toggle = <T,>(list: readonly T[], value: T) =>
  list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];

export const ServicesStep = ({ draft, errors, update }: StepProps) => {
  const isCrew = draft.track === "w2_applicant";
  return (
    <div className="space-y-5">
      <SectionCard
        description={
          isCrew
            ? "Pick the lanes you want to train on. CastleCare supplies the gear."
            : "Pick every lane you can run with your own gear or a provided kit."
        }
        title="Service lanes"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          {providerLanes.map((lane) => {
            const Icon = laneIcons[lane];
            const selected = draft.lanes.includes(lane);
            return (
              <div
                className={cn(
                  "rounded-2xl border p-4",
                  selected
                    ? "border-lime-300/60 bg-lime-300/[0.07]"
                    : "border-white/10 bg-white/[0.03]"
                )}
                key={lane}
              >
                <button
                  aria-pressed={selected}
                  className="flex w-full items-center gap-3 text-left"
                  data-testid={`lane-${lane}`}
                  onClick={() => update({ lanes: toggle(draft.lanes, lane) })}
                  type="button"
                >
                  <span
                    className={cn(
                      "flex size-10 items-center justify-center rounded-xl",
                      selected
                        ? "bg-lime-300 text-slate-950"
                        : "bg-white/[0.06] text-lime-300"
                    )}
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="flex-1 font-bold text-white">
                    {providerLaneLabels[lane]}
                  </span>
                  {selected ? <Check className="size-4 text-lime-300" /> : null}
                </button>
                {selected ? (
                  <div className="mt-3">
                    <TextField
                      error={errors[`experienceYears.${lane}`]}
                      id={`earn-experience-${lane}`}
                      inputMode="decimal"
                      label="Years of experience"
                      min={0}
                      onChange={(value) =>
                        update({
                          experienceYears: {
                            ...draft.experienceYears,
                            [lane]: value,
                          },
                        })
                      }
                      suffix="yrs"
                      type="number"
                      value={draft.experienceYears[lane] ?? ""}
                    />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
        <FieldError>{errors.lanes}</FieldError>
      </SectionCard>

      <SectionCard
        description={
          isCrew
            ? "Where would you like to work when a crew seat opens?"
            : "Where will you claim route blocks?"
        }
        title={isCrew ? "Preferred cities" : "Towns and radius"}
      >
        <div
          className={cn("grid gap-4", !isCrew && "sm:grid-cols-[1fr_10rem]")}
        >
          <TextField
            error={errors.towns}
            id="earn-towns"
            label={
              isCrew
                ? "Preferred cities (comma separated)"
                : "Towns you cover (comma separated)"
            }
            onChange={(towns) => update({ towns })}
            placeholder="Little Rock, North Little Rock, Conway"
            value={draft.towns}
          />
          {isCrew ? null : (
            <TextField
              error={errors.radiusMiles}
              id="earn-radius"
              inputMode="numeric"
              label="Radius"
              onChange={(radiusMiles) => update({ radiusMiles })}
              suffix="mi"
              type="number"
              value={draft.radiusMiles}
            />
          )}
        </div>
      </SectionCard>

      <SectionCard
        description="Tap every 2-hour block you can usually work. You can change this later."
        title="Weekly availability"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-separate border-spacing-1 text-xs">
            <thead>
              <tr>
                <th className="w-28">
                  <span className="sr-only">Time window</span>
                </th>
                {availabilityDays.map((day) => (
                  <th className="font-semibold text-white/55" key={day.id}>
                    {day.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {availabilityWindows.map((window) => (
                <tr key={window.id}>
                  <th className="pr-2 text-left font-semibold text-white/55">
                    {window.label}
                  </th>
                  {availabilityDays.map((day) => {
                    const key = `${day.id}:${window.id}`;
                    const selected = draft.availability.includes(key);
                    return (
                      <td key={key}>
                        <button
                          aria-label={`${day.label} ${window.label}`}
                          aria-pressed={selected}
                          className={cn(
                            "h-9 w-full rounded-lg border transition-colors",
                            selected
                              ? "border-lime-300 bg-lime-300/80"
                              : "border-white/10 bg-white/[0.04] hover:bg-white/10"
                          )}
                          onClick={() =>
                            update({
                              availability: toggle(draft.availability, key),
                            })
                          }
                          type="button"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <FieldError>{errors.availability}</FieldError>
      </SectionCard>
    </div>
  );
};

const ownershipOptions = equipmentOwnershipOptions.map((id) => ({
  id,
  label: equipmentOwnershipLabels[id],
}));

const laneDetailFields: Record<
  ProviderLane,
  ({ id: string; label: string } & (
    | { kind: "select"; options: readonly { id: string; label: string }[] }
    | { kind: "number"; suffix: string }
  ))[]
> = {
  laundry: [
    {
      id: "laundryCapacity",
      kind: "select",
      label: "Machine capacity",
      options: [
        { id: "standard", label: "Standard home machines" },
        { id: "large", label: "Large capacity home machines" },
        { id: "commercial", label: "Laundromat or commercial" },
      ],
    },
    {
      id: "sameDayTurnaround",
      kind: "select",
      label: "Same-day turnaround",
      options: [
        { id: "yes", label: "Yes, most days" },
        { id: "some", label: "Some days" },
        { id: "no", label: "Not yet" },
      ],
    },
  ],
  lawncare: [
    {
      id: "mowerType",
      kind: "select",
      label: "Mower type",
      options: [
        { id: "push", label: "Push" },
        { id: "self_propelled", label: "Self-propelled" },
        { id: "zero_turn", label: "Zero turn" },
        { id: "stand_on", label: "Stand-on" },
      ],
    },
    { id: "mowerDeckInches", kind: "number", label: "Deck size", suffix: "in" },
  ],
  "pressure-washing": [],
  "window-washing": [
    {
      id: "ladderHeightFeet",
      kind: "number",
      label: "Tallest ladder",
      suffix: "ft",
    },
    {
      id: "interiorAccess",
      kind: "select",
      label: "Interior work comfort",
      options: [
        { id: "yes", label: "Comfortable inside homes" },
        { id: "exterior_only", label: "Exterior only for now" },
      ],
    },
  ],
};

const PressureSpecs = ({
  errors,
  pressure,
  setPressure,
  warnings,
}: {
  errors: StepErrors;
  pressure: PressureDraft;
  setPressure: (patch: Partial<PressureDraft>) => void;
  warnings: string[];
}) => (
  <div className="mt-5 space-y-4 border-t border-white/10 pt-5">
    <p className="text-sm font-bold text-white">Machine specs</p>
    <div className="grid gap-3 sm:grid-cols-3">
      <TextField
        error={errors["pressure.psi"]}
        id="pw-psi"
        inputMode="numeric"
        label="Rated PSI"
        onChange={(psi) => setPressure({ psi })}
        suffix="PSI"
        type="number"
        value={pressure.psi}
      />
      <TextField
        error={errors["pressure.gpm"]}
        id="pw-gpm"
        inputMode="decimal"
        label="Rated GPM"
        onChange={(gpm) => setPressure({ gpm })}
        step="0.1"
        suffix="GPM"
        type="number"
        value={pressure.gpm}
      />
      <SelectField
        error={errors["pressure.powerSource"]}
        id="pw-power"
        label="Power source"
        onChange={(value) =>
          setPressure({ powerSource: value as PressureDraft["powerSource"] })
        }
        options={[
          { id: "gas", label: "Gas" },
          { id: "electric_120v", label: "Electric 120V" },
          { id: "electric_230v", label: "Electric 230V" },
        ]}
        value={pressure.powerSource}
      />
      <SelectField
        id="pw-pump"
        label="Pump type"
        onChange={(pumpType) => setPressure({ pumpType })}
        options={[
          { id: "triplex", label: "Triplex plunger" },
          { id: "axial", label: "Axial cam" },
          { id: "wobble", label: "Wobble plate" },
          { id: "unknown", label: "Not sure" },
        ]}
        value={pressure.pumpType}
      />
      <TextField
        id="pw-surface"
        inputMode="numeric"
        label="Surface cleaner width"
        onChange={(surfaceCleanerInches) =>
          setPressure({ surfaceCleanerInches })
        }
        suffix="in"
        type="number"
        value={pressure.surfaceCleanerInches}
      />
      <SelectField
        id="pw-chem"
        label="Chemical delivery"
        onChange={(value) =>
          setPressure({
            chemicalDelivery: value as PressureDraft["chemicalDelivery"],
          })
        }
        options={[
          { id: "downstream_injector", label: "Downstream injector" },
          { id: "sprayer", label: "Pump sprayer" },
          { id: "none", label: "None yet" },
        ]}
        value={pressure.chemicalDelivery}
      />
      <TextField
        id="pw-garden-hose"
        inputMode="numeric"
        label="Garden hose length"
        onChange={(gardenHoseFeet) => setPressure({ gardenHoseFeet })}
        suffix="ft"
        type="number"
        value={pressure.gardenHoseFeet}
      />
      <TextField
        id="pw-pressure-hose"
        inputMode="numeric"
        label="Pressure hose length"
        onChange={(pressureHoseFeet) => setPressure({ pressureHoseFeet })}
        suffix="ft"
        type="number"
        value={pressure.pressureHoseFeet}
      />
    </div>
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-white/45">
        Tips, valves, and chemicals on hand
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {["25 degree", "40 degree", "Black soap"].map((tip) => (
          <ChoiceChip
            checked={pressure.tips.includes(tip)}
            key={tip}
            onClick={() => setPressure({ tips: toggle(pressure.tips, tip) })}
          >
            {tip} tip
          </ChoiceChip>
        ))}
        <ChoiceChip
          checked={pressure.hasBallValve}
          onClick={() => setPressure({ hasBallValve: !pressure.hasBallValve })}
        >
          Ball valve
        </ChoiceChip>
        <ChoiceChip
          checked={pressure.hasSodiumHypochlorite}
          onClick={() =>
            setPressure({
              hasSodiumHypochlorite: !pressure.hasSodiumHypochlorite,
            })
          }
        >
          SH on hand
        </ChoiceChip>
        <ChoiceChip
          checked={pressure.hasSurfactant}
          onClick={() =>
            setPressure({ hasSurfactant: !pressure.hasSurfactant })
          }
        >
          Surfactant on hand
        </ChoiceChip>
      </div>
    </div>
    {warnings.length > 0 && (
      <output
        className="block space-y-2 rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4"
        data-testid="pressure-warnings"
      >
        <p className="flex items-center gap-2 text-sm font-bold text-amber-100">
          <AlertTriangle className="size-4" />
          Setup check
        </p>
        {warnings.map((warning) => (
          <p className="text-sm leading-6 text-amber-50/90" key={warning}>
            {warning}
          </p>
        ))}
      </output>
    )}
    {warnings.length === 0 && pressure.psi && pressure.gpm ? (
      <p className="flex items-center gap-2 rounded-2xl border border-lime-300/25 bg-lime-300/10 p-3 text-sm text-lime-100">
        <Check className="size-4" />
        Machine and surface cleaner look matched.
      </p>
    ) : null}
  </div>
);

export const EquipmentStep = ({
  draft,
  errors,
  readiness,
  update,
}: StepProps) => (
  <div className="space-y-5">
    <p className="text-sm leading-6 text-white/60">
      For each item, tell us if you own it, need CastleCare to provide it, or
      can buy it before your first route. Provided kit items are tracked in your
      holding portal.
    </p>
    {draft.lanes.map((lane) => (
      <SectionCard key={lane} title={`${providerLaneLabels[lane]} equipment`}>
        <div className="divide-y divide-white/5">
          {providerEquipmentCatalog[lane].map((item) => (
            <div
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              key={item.id}
            >
              <span className="text-sm text-white/80">
                {item.label}
                {item.required ? null : (
                  <span className="ml-2 text-xs text-white/40">optional</span>
                )}
              </span>
              <SegmentedControl<EquipmentOwnership>
                error={errors[`equipment.${item.id}`]}
                label={item.label}
                onChange={(value) =>
                  update({
                    equipment: { ...draft.equipment, [item.id]: value },
                  })
                }
                options={ownershipOptions}
                value={draft.equipment[item.id]}
              />
            </div>
          ))}
        </div>
        {laneDetailFields[lane].length > 0 ? (
          <div className="mt-4 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
            {laneDetailFields[lane].map((field) =>
              field.kind === "select" ? (
                <SelectField
                  id={`detail-${field.id}`}
                  key={field.id}
                  label={field.label}
                  onChange={(value) =>
                    update({ details: { ...draft.details, [field.id]: value } })
                  }
                  options={field.options}
                  value={draft.details[field.id] ?? ""}
                />
              ) : (
                <TextField
                  id={`detail-${field.id}`}
                  inputMode="numeric"
                  key={field.id}
                  label={field.label}
                  onChange={(value) =>
                    update({ details: { ...draft.details, [field.id]: value } })
                  }
                  suffix={field.suffix}
                  type="number"
                  value={draft.details[field.id] ?? ""}
                />
              )
            )}
          </div>
        ) : null}
        {lane === "pressure-washing" ? (
          <PressureSpecs
            errors={errors}
            pressure={draft.pressure}
            setPressure={(patch) =>
              update({ pressure: { ...draft.pressure, ...patch } })
            }
            warnings={readiness.equipmentWarnings}
          />
        ) : null}
      </SectionCard>
    ))}
  </div>
);

const FilePicker = ({
  accept,
  error,
  files,
  icon: Icon,
  id,
  label,
  multiple = false,
  note,
  onChange,
}: {
  accept: string;
  error?: string;
  files: File[];
  icon: typeof Upload;
  id: string;
  label: string;
  multiple?: boolean;
  note: string;
  onChange: (files: File[]) => void;
}) => (
  <div>
    <label
      className={cn(
        "flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed p-4 transition-colors hover:bg-white/[0.05]",
        error ? "border-red-300/60" : "border-white/20"
      )}
      htmlFor={id}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-lime-300">
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-white">{label}</span>
        <span className="block truncate text-xs text-white/50">
          {files.length > 0 ? files.map((file) => file.name).join(", ") : note}
        </span>
      </span>
      <span className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-white/75">
        {files.length > 0 ? "Replace" : "Choose"}
      </span>
    </label>
    <input
      accept={accept}
      className="sr-only"
      id={id}
      multiple={multiple}
      onChange={(event: ChangeEvent<HTMLInputElement>) => {
        onChange([...(event.target.files ?? [])]);
        event.target.value = "";
      }}
      type="file"
    />
    <FieldError>{error}</FieldError>
  </div>
);

export const VehicleProofStep = ({
  draft,
  errors,
  files,
  setFiles,
  update,
}: StepProps) => (
  <div className="space-y-5">
    <SectionCard title="Vehicle">
      <div className="grid gap-4 sm:grid-cols-2">
        <VehicleLookup
          error={errors.vehicleMake}
          onClear={() =>
            update({
              vehicleLabel: "",
              vehicleMake: "",
              vehicleModel: "",
              vehicleYear: "",
            })
          }
          onSelect={(option) =>
            update({
              vehicleLabel: option.label,
              vehicleMake: option.make,
              vehicleModel: option.model,
              vehicleYear: option.year,
            })
          }
          selectedLabel={draft.vehicleLabel}
        />
        <SelectField
          error={errors.cargoSize}
          id="earn-cargo"
          label="Trunk or cargo space"
          onChange={(cargoSize) => update({ cargoSize })}
          options={cargoSizes}
          value={draft.cargoSize}
        />
      </div>
    </SectionCard>
    <SectionCard title="Insurance and screening">
      <div className="space-y-3">
        <CheckRow
          checked={draft.insuranceConfirmed}
          id="earn-insurance"
          onChange={(insuranceConfirmed) => update({ insuranceConfirmed })}
        >
          I carry active auto insurance on this vehicle and will keep it current
          while I run CastleCare routes.
        </CheckRow>
        <CheckRow
          checked={draft.screeningConsent}
          error={errors.screeningConsent}
          id="earn-screening-consent"
          onChange={(screeningConsent) => update({ screeningConsent })}
        >
          I authorize CastleCare and its screening partner to run a background
          check and motor vehicle record (MVR) review. The partner collects
          identity details on its own secure form.
        </CheckRow>
      </div>
    </SectionCard>
    <SectionCard
      description="Optional now, required before your first route. You can add these later from your portal."
      title="Equipment proof"
    >
      <div className="space-y-3">
        <FilePicker
          accept="image/jpeg,image/png,image/webp,image/heic"
          error={errors.equipmentPhotos}
          files={files.equipmentPhotos}
          icon={Upload}
          id="earn-equipment-photos"
          label="Equipment photos"
          multiple
          note="Up to 6 photos, 25 MB each"
          onChange={(equipmentPhotos) => setFiles({ equipmentPhotos })}
        />
        {draft.lanes.includes("pressure-washing") ? (
          <FilePicker
            accept="video/mp4,video/quicktime,video/webm"
            error={errors.hoseTestVideo}
            files={files.hoseTestVideo ? [files.hoseTestVideo] : []}
            icon={Video}
            id="earn-hose-test"
            label="Pressure washer hose test video"
            note="15 to 30 seconds at the wand, MP4, MOV, or WebM up to 25 MB"
            onChange={([video]) => setFiles({ hoseTestVideo: video ?? null })}
          />
        ) : null}
      </div>
    </SectionCard>
  </div>
);

const readinessTone: Record<ProviderReadinessResult["status"], string> = {
  needs_training: "border-amber-300/40 bg-amber-300/10 text-amber-100",
  not_yet: "border-red-300/40 bg-red-300/10 text-red-100",
  ready_now: "border-lime-300/40 bg-lime-300/10 text-lime-100",
  ready_with_provided_kit: "border-sky-300/40 bg-sky-300/10 text-sky-100",
};

export const ReadinessBadge = ({
  status,
}: {
  status: ProviderReadinessResult["status"];
}) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold",
      readinessTone[status]
    )}
    data-testid="readiness-badge"
  >
    <ShieldCheck className="size-3.5" />
    {providerReadinessLabels[status]}
  </span>
);

export const ReadinessSummary = ({
  readiness,
}: {
  readiness: ProviderReadinessResult;
}) => (
  <SectionCard title="Readiness score">
    <ReadinessBadge status={readiness.status} />
    <ul className="mt-4 space-y-2 text-sm leading-6 text-white/70">
      {readiness.reasons.map((reason) => (
        <li className="flex gap-2" key={reason.text}>
          {reason.tone === "ok" ? (
            <Check className="mt-1 size-4 shrink-0 text-lime-300" />
          ) : (
            <AlertTriangle className="mt-1 size-4 shrink-0 text-amber-300" />
          )}
          {reason.text}
        </li>
      ))}
    </ul>
    {readiness.equipmentWarnings.length > 0 ? (
      <div className="mt-4 space-y-2 rounded-2xl border border-amber-300/40 bg-amber-300/10 p-4">
        {readiness.equipmentWarnings.map((warning) => (
          <p
            className="flex gap-2 text-sm leading-6 text-amber-50/90"
            key={warning}
          >
            <AlertTriangle className="mt-1 size-4 shrink-0 text-amber-200" />
            {warning}
          </p>
        ))}
      </div>
    ) : null}
  </SectionCard>
);

export const ProvidedKitList = ({
  items,
  title,
}: {
  items: string[];
  title: string;
}) => (
  <SectionCard title={title}>
    {items.length === 0 ? (
      <p className="text-sm text-white/55">
        Nothing needed from CastleCare. You bring the full kit.
      </p>
    ) : (
      <ul className="grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <li
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white/80"
            key={item}
          >
            <Package className="size-4 shrink-0 text-sky-300" />
            {item}
          </li>
        ))}
      </ul>
    )}
  </SectionCard>
);

const proStandards = [
  "Take before and after photos on every job in the app.",
  "Arrive inside the 2-hour window you claimed, or release it early.",
  "No side deals. Every CastleCare customer is booked and paid through CastleCare.",
  "Pressure safety gates: test spray away from people, pets, cars, and windows, and never use high pressure on roofs, screens, or painted wood.",
];

const crewStandards = [
  "Show up on time for scheduled crew shifts once hired.",
  "Follow CastleCare training, photo checklists, and safety rules.",
  "Treat company vans and equipment with care.",
  "No side deals with CastleCare customers.",
];

export const StandardsAgreement = ({ draft, errors, update }: StepProps) => {
  const isCrew = draft.track === "w2_applicant";
  return (
    <SectionCard
      title={isCrew ? "CastleCare Crew Standards" : "CastleCare Pro Standards"}
    >
      <ul className="space-y-2 text-sm leading-6 text-white/70">
        {(isCrew ? crewStandards : proStandards).map((standard) => (
          <li className="flex gap-2" key={standard}>
            <BadgeCheck className="mt-1 size-4 shrink-0 text-lime-300" />
            {standard}
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <CheckRow
          checked={draft.standardsAccepted}
          error={errors.standardsAccepted}
          id="earn-standards"
          onChange={(standardsAccepted) => update({ standardsAccepted })}
        >
          I agree to the CastleCare {isCrew ? "Crew" : "Pro"} Standards and the
          CastleCare terms.
        </CheckRow>
      </div>
    </SectionCard>
  );
};

export const ReadinessStep = (props: StepProps) => (
  <div className="space-y-5">
    <ReadinessSummary readiness={props.readiness} />
    <ProvidedKitList
      items={props.readiness.providedKitItems}
      title="Provided-kit issue list"
    />
    <StandardsAgreement {...props} />
    <div className="rounded-3xl border border-lime-300/30 bg-lime-300/[0.07] p-5">
      <p className="text-sm font-bold text-white">$50 Express Screening</p>
      <p className="mt-1 text-sm leading-6 text-white/65">
        Submitting creates your account, saves this profile, and opens secure
        Stripe Checkout for the one-time $50 background and MVR screening.
        Stripe Connect payouts unlock after screening approval.
      </p>
    </div>
  </div>
);

export const CrewResumeStep = ({
  draft,
  errors,
  files,
  setFiles,
  update,
}: StepProps) => (
  <div className="space-y-5">
    <SectionCard
      description="PDF, DOC, or DOCX up to 10 MB. Recent work, references, and any equipment or crew experience help most."
      title="Resume"
    >
      <FilePicker
        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        error={errors.resume}
        files={files.resume ? [files.resume] : []}
        icon={FileText}
        id="earn-resume"
        label="Upload resume (required)"
        note="Required to enter the Crew Holding Portal"
        onChange={([resume]) => setFiles({ resume: resume ?? null })}
      />
    </SectionCard>
    <SectionCard title="Crew profile">
      <div className="space-y-3">
        <CheckRow
          checked={draft.crewLicense}
          error={errors.crewLicense}
          id="earn-crew-license"
          onChange={(crewLicense) => update({ crewLicense })}
        >
          I hold a valid driver&apos;s license.
        </CheckRow>
        <CheckRow
          checked={draft.crewLift}
          error={errors.crewLift}
          id="earn-crew-lift"
          onChange={(crewLift) => update({ crewLift })}
        >
          I can lift 50 lbs or more.
        </CheckRow>
        <CheckRow
          checked={draft.crewOutdoors}
          error={errors.crewOutdoors}
          id="earn-crew-outdoors"
          onChange={(crewOutdoors) => update({ crewOutdoors })}
        >
          I am comfortable working outdoors in Arkansas heat and cold.
        </CheckRow>
      </div>
      <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-white/45">
        Equipment I have used before
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {crewFamiliarityOptions.map((option) => (
          <ChoiceChip
            checked={draft.crewFamiliarity.includes(option)}
            key={option}
            onClick={() =>
              update({ crewFamiliarity: toggle(draft.crewFamiliarity, option) })
            }
          >
            {option}
          </ChoiceChip>
        ))}
      </div>
    </SectionCard>
  </div>
);

const formatAvailability = (availability: string[]) => {
  const dayLabel = Object.fromEntries(
    availabilityDays.map((day) => [day.id, day.label])
  );
  const windowLabel = Object.fromEntries(
    availabilityWindows.map((window) => [window.id, window.label])
  );
  return availability.map((entry) => {
    const [day = "", window = ""] = entry.split(":");
    return `${dayLabel[day] ?? day} ${windowLabel[window] ?? window}`;
  });
};

export const CrewReviewStep = (props: StepProps) => {
  const { draft, files } = props;
  const rows: [string, string][] = [
    ["Name", `${draft.firstName} ${draft.lastName}`.trim()],
    ["Email", draft.email],
    ["Phone", draft.phone],
    [
      "Home",
      [draft.streetAddress, draft.city, draft.state, draft.zip]
        .filter(Boolean)
        .join(", "),
    ],
    ["Lanes", draft.lanes.map((lane) => providerLaneLabels[lane]).join(", ")],
    ["Preferred cities", draft.towns],
    ["Availability", formatAvailability(draft.availability).join(", ")],
    ["Resume", files.resume?.name ?? "Missing"],
  ];
  return (
    <div className="space-y-5">
      <SectionCard title="Review your Field Crew application">
        <dl className="divide-y divide-white/5 text-sm">
          {rows.map(([label, value]) => (
            <div
              className="grid gap-1 py-2 sm:grid-cols-[10rem_1fr]"
              key={label}
            >
              <dt className="text-white/45">{label}</dt>
              <dd className="text-white/85">{value || "Not provided"}</dd>
            </div>
          ))}
        </dl>
      </SectionCard>
      <StandardsAgreement {...props} />
      <div className="rounded-3xl border border-white/15 bg-white/[0.04] p-5">
        <p className="text-sm font-bold text-white">Free to apply</p>
        <p className="mt-1 text-sm leading-6 text-white/65">
          Submitting creates your account, uploads your resume, and places you
          in the CastleCare Crew Holding Portal. No fee and no payout setup. We
          reach out as local route revenue opens new crew seats.
        </p>
      </div>
    </div>
  );
};
