import { describe, expect, it } from "vitest";

import {
  evaluateProviderReadiness,
  getPressureWashingWarnings,
  normalizeProviderLane,
} from "./provider-readiness";

const reasonText = (result: ReturnType<typeof evaluateProviderReadiness>) =>
  result.reasons.map((reason) => reason.text).join(" ");

const allOwned = {
  ball_valve: "own",
  cargo_mat_buckets: "own",
  chemical_sprayer: "own",
  garden_hose: "own",
  nozzle_tips: "own",
  ppe: "own",
  pressure_hose: "own",
  pressure_washer: "own",
  surface_cleaner: "own",
} as const;

const solidPressureSpecs = {
  gpm: 4,
  powerSource: "gas",
  psi: 3200,
  surfaceCleanerInches: 16,
} as const;

describe("getPressureWashingWarnings", () => {
  it("flags a surface cleaner wider than the machine can feed", () => {
    const warnings = getPressureWashingWarnings(
      { gpm: 2.5, surfaceCleanerInches: 20 },
      "own"
    );
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("20 inch surface cleaner");
    expect(warnings[0]).toContain("stripe");
  });

  it("accepts a cleaner that matches the flow", () => {
    expect(getPressureWashingWarnings(solidPressureSpecs, "own")).toEqual([]);
  });

  it("flags inflated 120V electric pressure ratings", () => {
    const warnings = getPressureWashingWarnings(
      {
        gpm: 1.8,
        powerSource: "electric_120v",
        psi: 4000,
        surfaceCleanerInches: 7,
      },
      "own"
    );
    expect(warnings.some((warning) => warning.includes("120V"))).toBe(true);
    expect(warnings.some((warning) => warning.includes("breaker"))).toBe(true);
  });

  it("does not flag 230V electric or gas at high PSI", () => {
    expect(
      getPressureWashingWarnings(
        { ...solidPressureSpecs, powerSource: "electric_230v", psi: 4000 },
        "own"
      )
    ).toEqual([]);
  });

  it("flags missing surface cleaner for driveway work", () => {
    const warnings = getPressureWashingWarnings(
      { gpm: 4, psi: 3000 },
      "can_buy"
    );
    expect(
      warnings.some((warning) => warning.includes("No surface cleaner"))
    ).toBe(true);
  });
});

describe("evaluateProviderReadiness", () => {
  it("is not_yet with no lanes", () => {
    expect(
      evaluateProviderReadiness({ lanes: [], workerPath: "contractor_1099" })
        .status
    ).toBe("not_yet");
  });

  it("is ready_now for an experienced, fully equipped independent pro", () => {
    const result = evaluateProviderReadiness({
      availabilityWindowCount: 3,
      equipment: allOwned,
      experienceYears: { "pressure-washing": 3 },
      hasInsurance: true,
      hasVehicle: true,
      lanes: ["pressure-washing"],
      pressureWashing: solidPressureSpecs,
      workerPath: "contractor_1099",
    });
    expect(result.status).toBe("ready_now");
    expect(result.equipmentWarnings).toEqual([]);
    expect(result.providedKitItems).toEqual([]);
  });

  it("is ready_with_provided_kit when gear is requested from CastleCare", () => {
    const result = evaluateProviderReadiness({
      availabilityWindowCount: 2,
      equipment: {
        lawn_bags_fuel: "own",
        leaf_blower: "need_provided",
        mower: "own",
        string_trimmer: "own",
      },
      experienceYears: { lawncare: 2 },
      hasInsurance: true,
      hasVehicle: true,
      lanes: ["lawncare"],
      workerPath: "contractor_1099",
    });
    expect(result.status).toBe("ready_with_provided_kit");
    expect(result.providedKitItems).toEqual(["Lawn Care: Leaf blower"]);
  });

  it("needs_training when pressure equipment is mismatched", () => {
    const result = evaluateProviderReadiness({
      availabilityWindowCount: 2,
      equipment: allOwned,
      experienceYears: { "pressure-washing": 4 },
      hasInsurance: true,
      hasVehicle: true,
      lanes: ["pressure_washing"],
      pressureWashing: {
        gpm: 2,
        powerSource: "electric_120v",
        psi: 4000,
        surfaceCleanerInches: 15,
      },
      workerPath: "contractor_1099",
    });
    expect(result.status).toBe("needs_training");
    expect(result.equipmentWarnings).toHaveLength(2);
  });

  it("does not treat an unknown ownership value as owned gear", () => {
    const result = evaluateProviderReadiness({
      availabilityWindowCount: 2,
      equipment: {
        lawn_bags_fuel: "own",
        leaf_blower: "own",
        mower: "yes",
        string_trimmer: "own",
      } as unknown as Record<string, "own">,
      experienceYears: { lawncare: 3 },
      hasInsurance: true,
      hasVehicle: true,
      lanes: ["lawncare"],
      workerPath: "contractor_1099",
    });
    expect(result.status).toBe("not_yet");
    expect(reasonText(result)).toContain("required equipment");
  });

  it("is not_yet when required equipment is unanswered or no vehicle", () => {
    const result = evaluateProviderReadiness({
      availabilityWindowCount: 2,
      experienceYears: { laundry: 5 },
      lanes: ["laundry"],
      workerPath: "contractor_1099",
    });
    expect(result.status).toBe("not_yet");
    expect(reasonText(result)).toContain("vehicle");
    expect(reasonText(result)).toContain("required equipment");
  });

  it("requires a resume for the field crew track", () => {
    const result = evaluateProviderReadiness({
      availabilityWindowCount: 2,
      lanes: ["window-washing"],
      workerPath: "w2_applicant",
    });
    expect(result.status).toBe("not_yet");
    expect(reasonText(result)).toContain("resume");
  });

  it("lists the company kit for crew applicants and never needs their own gear", () => {
    const result = evaluateProviderReadiness({
      availabilityWindowCount: 2,
      experienceYears: { "window-washing": 2 },
      lanes: ["window-washing"],
      resumeUploaded: true,
      workerPath: "w2_applicant",
    });
    expect(result.status).toBe("ready_with_provided_kit");
    expect(result.providedKitItems).toContain("Window Washing: Ladder");
    expect(result.reasons.every((reason) => reason.tone === "ok")).toBe(true);
  });

  it("flags action reasons even when the overall status is ready", () => {
    const result = evaluateProviderReadiness({
      availabilityWindowCount: 2,
      equipment: allOwned,
      experienceYears: { "pressure-washing": 4 },
      hasInsurance: false,
      hasVehicle: true,
      lanes: ["pressure-washing"],
      pressureWashing: solidPressureSpecs,
      workerPath: "contractor_1099",
    });
    expect(result.status).toBe("ready_now");
    expect(result.reasons).toContainEqual({
      text: "Confirm auto insurance before your first route block.",
      tone: "action",
    });
  });

  it("marks crew applicants with no experience as needs_training", () => {
    const result = evaluateProviderReadiness({
      availabilityWindowCount: 1,
      lanes: ["lawncare"],
      resumeUploaded: true,
      workerPath: "w2_applicant",
    });
    expect(result.status).toBe("needs_training");
  });
});

describe("normalizeProviderLane", () => {
  it("accepts slug and underscore spellings", () => {
    expect(normalizeProviderLane("pressure_washing")).toBe("pressure-washing");
    expect(normalizeProviderLane("window-washing")).toBe("window-washing");
    expect(normalizeProviderLane("plumbing")).toBeNull();
  });
});
