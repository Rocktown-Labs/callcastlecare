/**
 * Provider readiness scoring for the /earn onboarding wizard, the provider
 * holding portal, and the admin staff review screens.
 *
 * Pure and deterministic so the web wizard can show live feedback and the
 * server can store the same answer it would compute on its own.
 */

export const providerLanes = [
  "lawncare",
  "laundry",
  "window-washing",
  "pressure-washing",
] as const;

export type ProviderLane = (typeof providerLanes)[number];

export const providerLaneLabels: Record<ProviderLane, string> = {
  laundry: "Laundry",
  lawncare: "Lawn Care",
  "pressure-washing": "Pressure Washing",
  "window-washing": "Window Washing",
};

export const providerWorkerPaths = ["contractor_1099", "w2_applicant"] as const;

export type ProviderWorkerPath = (typeof providerWorkerPaths)[number];

export const providerWorkerPathLabels: Record<ProviderWorkerPath, string> = {
  contractor_1099: "Independent Pro (1099)",
  w2_applicant: "Field Crew (W-2)",
};

export const equipmentOwnershipOptions = [
  "own",
  "need_provided",
  "can_buy",
] as const;

export type EquipmentOwnership = (typeof equipmentOwnershipOptions)[number];

export const equipmentOwnershipLabels: Record<EquipmentOwnership, string> = {
  can_buy: "Can buy",
  need_provided: "Need provided",
  own: "Own",
};

export interface ProviderEquipmentItem {
  id: string;
  label: string;
  required: boolean;
}

export const providerEquipmentCatalog: Record<
  ProviderLane,
  readonly ProviderEquipmentItem[]
> = {
  laundry: [
    {
      id: "washer_dryer_access",
      label: "Washer and dryer access",
      required: true,
    },
    {
      id: "large_capacity_machines",
      label: "Large capacity machines",
      required: false,
    },
    { id: "folding_space", label: "Clean folding space", required: true },
    {
      id: "laundry_totes",
      label: "Sealed totes or garment bags",
      required: true,
    },
  ],
  lawncare: [
    { id: "mower", label: "Mower", required: true },
    { id: "string_trimmer", label: "String trimmer", required: true },
    { id: "leaf_blower", label: "Leaf blower", required: true },
    { id: "edger", label: "Edger", required: false },
    { id: "lawn_bags_fuel", label: "Lawn bags and fuel cans", required: true },
    {
      id: "trailer_or_truck_bed",
      label: "Trailer or truck bed",
      required: false,
    },
  ],
  "pressure-washing": [
    { id: "pressure_washer", label: "Pressure washer", required: true },
    { id: "surface_cleaner", label: "Surface cleaner", required: true },
    { id: "garden_hose", label: "Garden supply hose", required: true },
    { id: "pressure_hose", label: "High pressure hose", required: true },
    {
      id: "nozzle_tips",
      label: "Nozzle tips (25, 40, black soap)",
      required: true,
    },
    { id: "ball_valve", label: "Ball valve shutoff", required: false },
    {
      id: "chemical_sprayer",
      label: "Pump sprayer or downstream injector",
      required: true,
    },
    { id: "ppe", label: "Eye protection, gloves, and boots", required: true },
    {
      id: "cargo_mat_buckets",
      label: "Cargo mat and buckets",
      required: false,
    },
  ],
  "window-washing": [
    { id: "extension_pole", label: "Extension pole", required: true },
    {
      id: "squeegees_scrubbers",
      label: "Squeegees and scrubbers",
      required: true,
    },
    { id: "ladder", label: "Ladder", required: true },
    { id: "screen_tools", label: "Screen cleaning tools", required: false },
    { id: "di_water_system", label: "DI water system", required: false },
  ],
};

export type PressureWasherPowerSource =
  | "gas"
  | "electric_120v"
  | "electric_230v";

export interface PressureWashingSpecs {
  psi?: number | null;
  gpm?: number | null;
  powerSource?: PressureWasherPowerSource | null;
  pumpType?: string | null;
  surfaceCleanerInches?: number | null;
  gardenHoseFeet?: number | null;
  pressureHoseFeet?: number | null;
  tips?: string[] | null;
  hasBallValve?: boolean | null;
  chemicalDelivery?: "downstream_injector" | "sprayer" | "none" | null;
  hasSodiumHypochlorite?: boolean | null;
  hasSurfactant?: boolean | null;
}

export interface ProviderReadinessInput {
  workerPath: ProviderWorkerPath;
  lanes: readonly string[];
  experienceYears?: Partial<Record<string, number | null>>;
  equipment?: Partial<Record<string, EquipmentOwnership | null>>;
  pressureWashing?: PressureWashingSpecs | null;
  availabilityWindowCount?: number;
  hasVehicle?: boolean;
  hasInsurance?: boolean;
  resumeUploaded?: boolean;
}

export type ProviderReadinessStatus =
  | "ready_now"
  | "ready_with_provided_kit"
  | "needs_training"
  | "not_yet";

export const providerReadinessLabels: Record<ProviderReadinessStatus, string> =
  {
    needs_training: "Needs Training",
    not_yet: "Not Yet",
    ready_now: "Ready Now",
    ready_with_provided_kit: "Ready With Provided Kit",
  };

/** "ok" is a confirmed strength; "action" is something to fix or expect. */
export interface ProviderReadinessReason {
  text: string;
  tone: "action" | "ok";
}

const okReason = (text: string): ProviderReadinessReason => ({
  text,
  tone: "ok",
});
const actionReason = (text: string): ProviderReadinessReason => ({
  text,
  tone: "action",
});

export interface ProviderReadinessResult {
  status: ProviderReadinessStatus;
  reasons: ProviderReadinessReason[];
  equipmentWarnings: string[];
  providedKitItems: string[];
}

const isProviderLane = (value: string): value is ProviderLane =>
  (providerLanes as readonly string[]).includes(value);

/** Accepts both the web slug and the admin underscore spelling. */
export const normalizeProviderLane = (value: string): ProviderLane | null => {
  const slug = value.trim().toLowerCase().replaceAll("_", "-");
  return isProviderLane(slug) ? slug : null;
};

const positiveNumber = (value: number | null | undefined) =>
  typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : null;

/** A surface cleaner needs roughly 1 GPM for every 4 inches of width. */
const SURFACE_CLEANER_INCHES_PER_GPM = 4;
const INFLATED_ELECTRIC_PSI = 3500;

export const getPressureWashingWarnings = (
  specs: PressureWashingSpecs | null | undefined,
  surfaceCleanerOwnership?: EquipmentOwnership | null
): string[] => {
  const warnings: string[] = [];
  const psi = positiveNumber(specs?.psi);
  const gpm = positiveNumber(specs?.gpm);
  const width = positiveNumber(specs?.surfaceCleanerInches);

  if (width && gpm && width > gpm * SURFACE_CLEANER_INCHES_PER_GPM) {
    const neededGpm =
      Math.ceil((width / SURFACE_CLEANER_INCHES_PER_GPM) * 10) / 10;
    warnings.push(
      `A ${width} inch surface cleaner needs about ${neededGpm} GPM. At ${gpm} GPM it will stripe and run slow. Use a smaller cleaner or a higher flow machine.`
    );
  }

  if (
    specs?.powerSource === "electric_120v" &&
    psi &&
    psi >= INFLATED_ELECTRIC_PSI
  ) {
    warnings.push(
      `A 120V electric unit rated at ${psi} PSI is almost always a peak number, not working pressure. Expect much less at the wand and a tripped 15 amp breaker on long runs.`
    );
  }

  // A cleaner CastleCare supplies is listed in the provided kit instead.
  if (
    !width &&
    surfaceCleanerOwnership !== "own" &&
    surfaceCleanerOwnership !== "need_provided"
  ) {
    warnings.push(
      "No surface cleaner listed. Driveway and patio jobs need one for even, stripe free results."
    );
  }

  return warnings;
};

// oxlint-disable-next-line complexity -- Each readiness rule is one flat check; covered by provider-readiness.test.ts.
export const evaluateProviderReadiness = (
  input: ProviderReadinessInput
): ProviderReadinessResult => {
  const lanes = [
    ...new Set(
      input.lanes
        .map(normalizeProviderLane)
        .filter((lane): lane is ProviderLane => lane !== null)
    ),
  ];
  const reasons: ProviderReadinessReason[] = [];
  const equipmentWarnings: string[] = [];
  const providedKitItems: string[] = [];
  const equipment = input.equipment ?? {};
  const experienceFor = (lane: ProviderLane) =>
    positiveNumber(input.experienceYears?.[lane]) ?? 0;

  if (lanes.length === 0) {
    return {
      equipmentWarnings,
      providedKitItems,
      reasons: [actionReason("Pick at least one service lane.")],
      status: "not_yet",
    };
  }

  const missingBasics: string[] = [];
  if ((input.availabilityWindowCount ?? 0) < 1) {
    missingBasics.push("Add at least one weekly availability window.");
  }

  if (input.workerPath === "w2_applicant") {
    if (!input.resumeUploaded) {
      missingBasics.push("Upload a resume to join the Crew Holding Portal.");
    }
    for (const lane of lanes) {
      for (const item of providerEquipmentCatalog[lane]) {
        if (item.required) {
          providedKitItems.push(`${providerLaneLabels[lane]}: ${item.label}`);
        }
      }
    }
    if (missingBasics.length > 0) {
      return {
        equipmentWarnings,
        providedKitItems,
        reasons: missingBasics.map(actionReason),
        status: "not_yet",
      };
    }
    const hasExperience = lanes.some((lane) => experienceFor(lane) >= 1);
    reasons.push(
      okReason(
        "CastleCare supplies the van, equipment, and training for crew seats."
      )
    );
    if (!hasExperience) {
      reasons.push(
        actionReason(
          "No paid experience listed yet. Crew training covers the basics."
        )
      );
      return {
        equipmentWarnings,
        providedKitItems,
        reasons,
        status: "needs_training",
      };
    }
    reasons.push(
      okReason(
        "Prior field experience listed. Ready for a crew seat once one opens."
      )
    );
    return {
      equipmentWarnings,
      providedKitItems,
      reasons,
      status: "ready_with_provided_kit",
    };
  }

  if (!input.hasVehicle) {
    missingBasics.push("Add a working vehicle for route blocks.");
  }

  let unansweredRequired = 0;
  const plannedPurchases: string[] = [];
  for (const lane of lanes) {
    for (const item of providerEquipmentCatalog[lane]) {
      const ownership = equipment[item.id];
      const label = `${providerLaneLabels[lane]}: ${item.label}`;
      if (ownership === "need_provided") {
        providedKitItems.push(label);
      } else if (ownership === "can_buy" && item.required) {
        plannedPurchases.push(item.label);
      } else if (ownership !== "own" && item.required) {
        unansweredRequired += 1;
      }
    }
  }

  if (unansweredRequired > 0) {
    missingBasics.push(
      `Answer ${unansweredRequired} required equipment ${unansweredRequired === 1 ? "item" : "items"}.`
    );
  }

  if (lanes.includes("pressure-washing")) {
    equipmentWarnings.push(
      ...getPressureWashingWarnings(
        input.pressureWashing,
        equipment.surface_cleaner
      )
    );
  }

  if (missingBasics.length > 0) {
    return {
      equipmentWarnings,
      providedKitItems,
      reasons: missingBasics.map(actionReason),
      status: "not_yet",
    };
  }

  if (plannedPurchases.length > 0) {
    reasons.push(
      actionReason(
        `Plans to buy before first route: ${plannedPurchases.join(", ")}.`
      )
    );
  }
  if (!input.hasInsurance) {
    reasons.push(
      actionReason("Confirm auto insurance before your first route block.")
    );
  }

  const newLanes = lanes.filter((lane) => experienceFor(lane) < 1);
  const needsPressureTraining =
    lanes.includes("pressure-washing") && experienceFor("pressure-washing") < 1;

  if (needsPressureTraining) {
    reasons.push(
      actionReason(
        "Pressure washing needs a safety and surface walkthrough before solo jobs."
      )
    );
  }
  if (equipmentWarnings.length > 0) {
    reasons.push(
      actionReason("Equipment setup needs a fix before pressure washing jobs.")
    );
  }
  if (newLanes.length === lanes.length && !needsPressureTraining) {
    reasons.push(
      actionReason(
        "Less than a year of experience in your lanes. A short ride along comes first."
      )
    );
  } else if (newLanes.length > 0) {
    reasons.push(
      actionReason(
        `New to ${newLanes.map((lane) => providerLaneLabels[lane]).join(", ")}. Your first job there includes a quality check in.`
      )
    );
  }

  if (
    needsPressureTraining ||
    equipmentWarnings.length > 0 ||
    newLanes.length === lanes.length
  ) {
    return {
      equipmentWarnings,
      providedKitItems,
      reasons,
      status: "needs_training",
    };
  }

  if (providedKitItems.length > 0) {
    reasons.push(
      okReason(
        `CastleCare can supply ${providedKitItems.length} kit ${providedKitItems.length === 1 ? "item" : "items"} so you can start sooner.`
      )
    );
    return {
      equipmentWarnings,
      providedKitItems,
      reasons,
      status: "ready_with_provided_kit",
    };
  }

  if (newLanes.length === 0) {
    reasons.push(
      okReason("Equipment, experience, and availability all check out.")
    );
  }
  return { equipmentWarnings, providedKitItems, reasons, status: "ready_now" };
};
