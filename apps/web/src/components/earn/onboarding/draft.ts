import {
  evaluateProviderReadiness,
  providerEquipmentCatalog,
  providerLanes,
  providerWorkerPaths,
} from "@callcastlecare/api";
import type {
  EquipmentOwnership,
  ProviderLane,
  ProviderReadinessResult,
  ProviderWorkerPath,
  PressureWasherPowerSource,
} from "@callcastlecare/api";
import { phoneSchema } from "@callcastlecare/api/validation";

export const draftStorageKey = "callcastlecare.earn-application.v3";

export type Track = ProviderWorkerPath;

export const trackSteps = {
  contractor_1099: [
    { id: "track", label: "Track" },
    { id: "account", label: "Account" },
    { id: "services", label: "Services" },
    { id: "equipment", label: "Equipment" },
    { id: "vehicle", label: "Vehicle & Proof" },
    { id: "readiness", label: "Readiness" },
  ],
  w2_applicant: [
    { id: "track", label: "Track" },
    { id: "account", label: "Account" },
    { id: "services", label: "Services" },
    { id: "resume", label: "Resume" },
    { id: "review", label: "Review" },
  ],
} as const;

export type StepId =
  | "track"
  | "account"
  | "services"
  | "equipment"
  | "vehicle"
  | "readiness"
  | "resume"
  | "review";

export const getSteps = (track: Track | null) =>
  trackSteps[track ?? "contractor_1099"] as readonly {
    id: StepId;
    label: string;
  }[];

export const availabilityDays = [
  { id: "mon", label: "Mon" },
  { id: "tue", label: "Tue" },
  { id: "wed", label: "Wed" },
  { id: "thu", label: "Thu" },
  { id: "fri", label: "Fri" },
  { id: "sat", label: "Sat" },
  { id: "sun", label: "Sun" },
] as const;

export const availabilityWindows = [
  { id: "morning", label: "8 to 10 AM" },
  { id: "midday", label: "10 AM to 12 PM" },
  { id: "afternoon", label: "12 to 4 PM" },
  { id: "evening", label: "4 to 7 PM" },
] as const;

export const cargoSizes = [
  { id: "trunk", label: "Sedan trunk" },
  { id: "suv", label: "SUV or hatchback" },
  { id: "truck_bed", label: "Pickup bed" },
  { id: "van", label: "Cargo van" },
  { id: "trailer", label: "Trailer" },
] as const;

export const crewFamiliarityOptions = [
  "Commercial mowers",
  "String trimmers and blowers",
  "Commercial washers and dryers",
  "Extension poles and squeegees",
  "Ladders over 20 feet",
  "Gas pressure washers",
  "Surface cleaners",
  "Soft wash chemicals",
] as const;

export interface PressureDraft {
  chemicalDelivery: "" | "downstream_injector" | "sprayer" | "none";
  gardenHoseFeet: string;
  gpm: string;
  hasBallValve: boolean;
  hasSodiumHypochlorite: boolean;
  hasSurfactant: boolean;
  powerSource: "" | PressureWasherPowerSource;
  pressureHoseFeet: string;
  psi: string;
  pumpType: string;
  surfaceCleanerInches: string;
  tips: string[];
}

export interface ApplicationDraft {
  addressValidated: boolean;
  availability: string[];
  cargoSize: string;
  city: string;
  crewFamiliarity: string[];
  crewLicense: boolean;
  crewLift: boolean;
  crewOutdoors: boolean;
  dateOfBirth: string;
  details: Record<string, string>;
  email: string;
  equipment: Record<string, EquipmentOwnership>;
  experienceYears: Partial<Record<ProviderLane, string>>;
  firstName: string;
  fullAddress: string;
  insuranceConfirmed: boolean;
  lanes: ProviderLane[];
  lastName: string;
  phone: string;
  pressure: PressureDraft;
  radiusMiles: string;
  screeningConsent: boolean;
  standardsAccepted: boolean;
  state: string;
  streetAddress: string;
  towns: string;
  track: Track | null;
  vehicleLabel: string;
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: string;
  zip: string;
}

/** Secrets never go into localStorage. Files cannot, so they live in memory. */
export interface ApplicationSecrets {
  confirmPassword: string;
  password: string;
}

export interface ApplicationFiles {
  equipmentPhotos: File[];
  hoseTestVideo: File | null;
  resume: File | null;
}

export const initialDraft: ApplicationDraft = {
  addressValidated: false,
  availability: [],
  cargoSize: "",
  city: "",
  crewFamiliarity: [],
  crewLicense: false,
  crewLift: false,
  crewOutdoors: false,
  dateOfBirth: "",
  details: {},
  email: "",
  equipment: {},
  experienceYears: {},
  firstName: "",
  fullAddress: "",
  insuranceConfirmed: false,
  lanes: [],
  lastName: "",
  phone: "",
  pressure: {
    chemicalDelivery: "",
    gardenHoseFeet: "",
    gpm: "",
    hasBallValve: false,
    hasSodiumHypochlorite: false,
    hasSurfactant: false,
    powerSource: "",
    pressureHoseFeet: "",
    psi: "",
    pumpType: "",
    surfaceCleanerInches: "",
    tips: [],
  },
  radiusMiles: "15",
  screeningConsent: false,
  standardsAccepted: false,
  state: "",
  streetAddress: "",
  towns: "",
  track: null,
  vehicleLabel: "",
  vehicleMake: "",
  vehicleModel: "",
  vehicleYear: "",
  zip: "",
};

const asObject = <T extends object>(value: unknown, fallback: T): T =>
  value && typeof value === "object" && !Array.isArray(value)
    ? { ...fallback, ...(value as T) }
    : fallback;

const stringList = (value: unknown, fallback: readonly string[]) =>
  Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [...fallback];

export const loadDraft = (): ApplicationDraft => {
  if (typeof window === "undefined") {
    return initialDraft;
  }
  try {
    const raw = window.localStorage.getItem(draftStorageKey);
    if (!raw) {
      return initialDraft;
    }
    const parsed = JSON.parse(raw) as Partial<ApplicationDraft> | null;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return initialDraft;
    }
    // Stored drafts can be stale or hand edited. Keep only values the wizard
    // can index safely so a bad draft falls back instead of crashing /earn.
    const track = providerWorkerPaths.includes(
      parsed.track as ProviderWorkerPath
    )
      ? (parsed.track as ProviderWorkerPath)
      : initialDraft.track;
    const lanes = Array.isArray(parsed.lanes)
      ? parsed.lanes.filter((lane): lane is ProviderLane =>
          providerLanes.includes(lane)
        )
      : initialDraft.lanes;
    const pressure = asObject(parsed.pressure, initialDraft.pressure);
    return {
      ...initialDraft,
      ...parsed,
      availability: stringList(parsed.availability, initialDraft.availability),
      crewFamiliarity: stringList(
        parsed.crewFamiliarity,
        initialDraft.crewFamiliarity
      ),
      equipment: asObject(parsed.equipment, initialDraft.equipment),
      experienceYears: asObject(
        parsed.experienceYears,
        initialDraft.experienceYears
      ),
      lanes,
      pressure: { ...pressure, tips: stringList(pressure.tips, []) },
      track,
    };
  } catch {
    return initialDraft;
  }
};

export const saveDraft = (draft: ApplicationDraft) => {
  try {
    window.localStorage.setItem(draftStorageKey, JSON.stringify(draft));
  } catch {
    // Private mode or full storage: the wizard still works without a draft.
  }
};

export const clearDraft = () => {
  try {
    window.localStorage.removeItem(draftStorageKey);
  } catch {
    // Ignore storage failures.
  }
};

const toNumber = (value: string) => {
  if (!value.trim()) {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const getAge = (value: string, now = new Date()) => {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) {
    return null;
  }
  // Rejects impossible dates such as Feb 31 that Date would roll over.
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  let age = now.getFullYear() - year;
  if (
    now.getMonth() + 1 < month ||
    (now.getMonth() + 1 === month && now.getDate() < day)
  ) {
    age -= 1;
  }
  return age;
};

export const toExperienceYears = (draft: ApplicationDraft) =>
  Object.fromEntries(
    draft.lanes.map((lane) => [
      lane,
      toNumber(draft.experienceYears[lane] ?? "") ?? 0,
    ])
  );

export const toPressureSpecs = (pressure: PressureDraft) => ({
  chemicalDelivery: pressure.chemicalDelivery || null,
  gardenHoseFeet: toNumber(pressure.gardenHoseFeet),
  gpm: toNumber(pressure.gpm),
  hasBallValve: pressure.hasBallValve,
  hasSodiumHypochlorite: pressure.hasSodiumHypochlorite,
  hasSurfactant: pressure.hasSurfactant,
  powerSource: pressure.powerSource || null,
  pressureHoseFeet: toNumber(pressure.pressureHoseFeet),
  psi: toNumber(pressure.psi),
  pumpType: pressure.pumpType.trim() || null,
  surfaceCleanerInches: toNumber(pressure.surfaceCleanerInches),
  tips: pressure.tips,
});

export const getDraftReadiness = (
  draft: ApplicationDraft,
  files: Pick<ApplicationFiles, "resume">
): ProviderReadinessResult =>
  evaluateProviderReadiness({
    availabilityWindowCount: draft.availability.length,
    equipment: draft.equipment,
    experienceYears: toExperienceYears(draft),
    hasInsurance: draft.insuranceConfirmed,
    hasVehicle: Boolean(
      draft.vehicleMake && draft.vehicleModel && draft.vehicleYear
    ),
    lanes: draft.lanes,
    pressureWashing: draft.lanes.includes("pressure-washing")
      ? toPressureSpecs(draft.pressure)
      : null,
    resumeUploaded: files.resume !== null,
    workerPath: draft.track ?? "contractor_1099",
  });

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;
const zipPattern = /^\d{5}(?:-\d{4})?$/u;
const RESUME_MAX_BYTES = 10 * 1024 * 1024;
const MEDIA_MAX_BYTES = 25 * 1024 * 1024;
const resumePattern = /\.(?:pdf|docx?)$/iu;

export type StepErrors = Record<string, string>;

// oxlint-disable-next-line complexity -- Flat per-step field checks read clearer than split helpers.
export const validateStep = (
  step: StepId,
  draft: ApplicationDraft,
  secrets: ApplicationSecrets,
  files: ApplicationFiles,
  options: { signedIn: boolean }
): StepErrors => {
  const errors: StepErrors = {};
  if (step === "track") {
    if (!draft.track) {
      errors.track = "Pick a track to continue.";
    }
    return errors;
  }

  if (step === "account") {
    if (!draft.firstName.trim()) {
      errors.firstName = "Enter your first name.";
    }
    if (!draft.lastName.trim()) {
      errors.lastName = "Enter your last name.";
    }
    if (!emailPattern.test(draft.email.trim())) {
      errors.email = "Enter a valid email.";
    }
    const phone = phoneSchema.safeParse(draft.phone);
    if (!phone.success) {
      errors.phone = phone.error.issues[0]?.message ?? "Enter a phone number.";
    }
    const age = getAge(draft.dateOfBirth);
    if (age === null) {
      errors.dateOfBirth = "Enter your date of birth.";
    } else if (age < 18) {
      errors.dateOfBirth = "You must be 18 or older to apply.";
    }
    if (!draft.streetAddress.trim()) {
      errors.streetAddress = "Enter your home address.";
    }
    if (!draft.city.trim()) {
      errors.city = "Enter your city.";
    }
    if (draft.state.trim().length < 2) {
      errors.state = "Enter your state.";
    }
    if (!zipPattern.test(draft.zip.trim())) {
      errors.zip = "Enter a 5 digit ZIP.";
    }
    if (!options.signedIn) {
      if (secrets.password.length < 8) {
        errors.password = "Use at least 8 characters.";
      }
      if (secrets.password !== secrets.confirmPassword) {
        errors.confirmPassword = "Passwords do not match.";
      }
    }
    return errors;
  }

  if (step === "services") {
    if (draft.lanes.length === 0) {
      errors.lanes = "Pick at least one service lane.";
    }
    for (const lane of draft.lanes) {
      const years = toNumber(draft.experienceYears[lane] ?? "");
      if (years === null || years < 0 || years > 60) {
        errors[`experienceYears.${lane}`] =
          "Enter years of experience (0 is fine).";
      }
    }
    if (draft.track === "contractor_1099") {
      const radius = toNumber(draft.radiusMiles);
      if (
        radius === null ||
        !Number.isInteger(radius) ||
        radius < 1 ||
        radius > 100
      ) {
        errors.radiusMiles = "Pick a whole number of miles from 1 to 100.";
      }
    }
    if (!draft.towns.trim()) {
      errors.towns =
        draft.track === "w2_applicant"
          ? "List at least one preferred city."
          : "List at least one town you will cover.";
    }
    if (draft.availability.length === 0) {
      errors.availability = "Pick at least one weekly window.";
    }
    return errors;
  }

  if (step === "equipment") {
    for (const lane of draft.lanes) {
      for (const item of providerEquipmentCatalog[lane]) {
        if (item.required && !draft.equipment[item.id]) {
          errors[`equipment.${item.id}`] = "Choose an option.";
        }
      }
    }
    if (
      draft.lanes.includes("pressure-washing") &&
      draft.equipment.pressure_washer === "own"
    ) {
      const psi = toNumber(draft.pressure.psi);
      const gpm = toNumber(draft.pressure.gpm);
      const cleaner = toNumber(draft.pressure.surfaceCleanerInches);
      if (!psi || psi > 10_000) {
        errors["pressure.psi"] = "Enter the PSI rating, up to 10,000.";
      }
      if (!gpm || gpm > 20) {
        errors["pressure.gpm"] = "Enter the GPM rating, up to 20.";
      }
      if (cleaner !== null && cleaner > 48) {
        errors["pressure.surfaceCleanerInches"] =
          "Surface cleaners top out at 48 inches.";
      }
      if (!draft.pressure.powerSource) {
        errors["pressure.powerSource"] = "Pick gas or electric.";
      }
    }
    return errors;
  }

  if (step === "vehicle") {
    if (!draft.vehicleMake || !draft.vehicleModel || !draft.vehicleYear) {
      errors.vehicleMake = "Pick your vehicle from the lookup.";
    }
    if (!draft.cargoSize) {
      errors.cargoSize = "Pick your cargo space.";
    }
    if (!draft.screeningConsent) {
      errors.screeningConsent = "Background and MVR consent is required.";
    }
    for (const file of files.equipmentPhotos) {
      if (!file.type.startsWith("image/") || file.size > MEDIA_MAX_BYTES) {
        errors.equipmentPhotos = "Photos must be images up to 25 MB each.";
      }
    }
    if (files.equipmentPhotos.length > 6) {
      errors.equipmentPhotos = "Upload up to 6 equipment photos.";
    }
    if (
      files.hoseTestVideo &&
      (!files.hoseTestVideo.type.startsWith("video/") ||
        files.hoseTestVideo.size > MEDIA_MAX_BYTES)
    ) {
      errors.hoseTestVideo = "Video must be MP4, MOV, or WebM up to 25 MB.";
    }
    return errors;
  }

  if (step === "resume") {
    if (!files.resume) {
      errors.resume = "Upload your resume to join the holding portal.";
    } else if (
      !resumePattern.test(files.resume.name) ||
      files.resume.size > RESUME_MAX_BYTES
    ) {
      errors.resume = "Resume must be a PDF, DOC, or DOCX up to 10 MB.";
    }
    if (!draft.crewLicense) {
      errors.crewLicense = "A valid driver's license is required.";
    }
    if (!draft.crewLift) {
      errors.crewLift = "Crew seats need 50 lb lifting.";
    }
    if (!draft.crewOutdoors) {
      errors.crewOutdoors = "Crew seats are outdoor work.";
    }
    return errors;
  }

  if (!draft.standardsAccepted) {
    errors.standardsAccepted = "Accept the standards agreement to submit.";
  }
  return errors;
};

export const toApplicationPayload = (
  draft: ApplicationDraft,
  secrets: ApplicationSecrets,
  options: { signedIn: boolean }
) => {
  const track = draft.track ?? "contractor_1099";
  const isPro = track === "contractor_1099";
  return {
    address: {
      city: draft.city.trim(),
      state: draft.state.trim().toUpperCase(),
      streetAddress: draft.streetAddress.trim(),
      zip: draft.zip.trim(),
    },
    availability: draft.availability.map((entry) => {
      const [day, window] = entry.split(":");
      return { day, window };
    }),
    crew: isPro
      ? undefined
      : {
          canLift50: draft.crewLift,
          comfortableOutdoors: draft.crewOutdoors,
          familiarity: draft.crewFamiliarity,
          hasDriversLicense: draft.crewLicense,
        },
    dateOfBirth: draft.dateOfBirth,
    email: draft.email.trim().toLowerCase(),
    equipment: isPro
      ? Object.fromEntries(
          Object.entries(draft.equipment).filter(([id]) =>
            draft.lanes.some((lane) =>
              providerEquipmentCatalog[lane].some((item) => item.id === id)
            )
          )
        )
      : {},
    equipmentDetails: isPro ? draft.details : {},
    experienceYears: toExperienceYears(draft),
    firstName: draft.firstName.trim(),
    insuranceConfirmed: isPro && draft.insuranceConfirmed,
    lanes: draft.lanes,
    lastName: draft.lastName.trim(),
    password: options.signedIn ? undefined : secrets.password,
    phone: draft.phone.trim(),
    pressureWashing:
      isPro && draft.lanes.includes("pressure-washing")
        ? toPressureSpecs(draft.pressure)
        : null,
    screeningConsent: isPro && draft.screeningConsent,
    serviceArea: {
      radiusMiles: isPro ? (toNumber(draft.radiusMiles) ?? 15) : 15,
      towns: draft.towns
        .split(",")
        .map((town) => town.trim())
        .filter(Boolean)
        .slice(0, 20),
    },
    standardsAccepted: draft.standardsAccepted,
    vehicle: isPro
      ? {
          cargoSize: draft.cargoSize,
          make: draft.vehicleMake,
          model: draft.vehicleModel,
          year: draft.vehicleYear,
        }
      : null,
    workerPath: track,
  };
};

export const toApplicationFormData = (
  payload: ReturnType<typeof toApplicationPayload>,
  files: ApplicationFiles
) => {
  const form = new FormData();
  form.set("application", JSON.stringify(payload));
  if (files.resume) {
    form.set("resume", files.resume);
  }
  if (payload.workerPath === "contractor_1099") {
    for (const photo of files.equipmentPhotos) {
      form.append("equipmentPhotos", photo);
    }
    if (files.hoseTestVideo && payload.lanes.includes("pressure-washing")) {
      form.set("hoseTestVideo", files.hoseTestVideo);
    }
  }
  return form;
};
