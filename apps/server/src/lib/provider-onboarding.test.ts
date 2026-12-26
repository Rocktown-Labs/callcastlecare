import { describe, expect, it } from "vitest";

import { providerApplicationSchema } from "../routes/schemas";
import {
  buildProviderProfileSummary,
  isCrewApplicant,
  validateProviderDocument,
} from "./provider-onboarding";

const baseApplication = {
  address: {
    city: "Little Rock",
    state: "AR",
    streetAddress: "1 Main St",
    zip: "72201",
  },
  availability: [{ day: "mon", window: "morning" }],
  dateOfBirth: "1990-04-02",
  email: "casey@example.test",
  equipment: {},
  experienceYears: { lawncare: 1 },
  firstName: "Casey",
  lanes: ["lawncare"],
  lastName: "Rivera",
  phone: "(501) 555-0134",
  serviceArea: { radiusMiles: 15, towns: ["Little Rock"] },
  standardsAccepted: true,
};

describe("providerApplicationSchema", () => {
  it("requires crew checks for Field Crew applicants", () => {
    const result = providerApplicationSchema.safeParse({
      ...baseApplication,
      workerPath: "w2_applicant",
    });
    expect(result.success).toBe(false);
  });

  it("accepts a Field Crew applicant without vehicle or screening consent", () => {
    const result = providerApplicationSchema.safeParse({
      ...baseApplication,
      crew: {
        canLift50: true,
        comfortableOutdoors: true,
        familiarity: [],
        hasDriversLicense: true,
      },
      workerPath: "w2_applicant",
    });
    expect(result.success).toBe(true);
  });

  it("requires vehicle and screening consent for Independent Pros", () => {
    const missing = providerApplicationSchema.safeParse({
      ...baseApplication,
      workerPath: "contractor_1099",
    });
    expect(missing.success).toBe(false);
    const complete = providerApplicationSchema.safeParse({
      ...baseApplication,
      screeningConsent: true,
      vehicle: { cargoSize: "suv", make: "Ford", model: "F-150", year: "2020" },
      workerPath: "contractor_1099",
    });
    expect(complete.success).toBe(true);
  });

  it("rejects applicants under 18", () => {
    const year = new Date().getFullYear() - 17;
    const result = providerApplicationSchema.safeParse({
      ...baseApplication,
      dateOfBirth: `${year}-06-01`,
      screeningConsent: true,
      vehicle: { cargoSize: "suv", make: "Ford", model: "F-150", year: "2020" },
      workerPath: "contractor_1099",
    });
    expect(result.success).toBe(false);
  });

  it("rejects impossible birth dates", () => {
    const result = providerApplicationSchema.safeParse({
      ...baseApplication,
      dateOfBirth: "1990-02-31",
      screeningConsent: true,
      vehicle: { cargoSize: "suv", make: "Ford", model: "F-150", year: "2020" },
      workerPath: "contractor_1099",
    });
    expect(result.success).toBe(false);
  });
});

describe("validateProviderDocument", () => {
  it("accepts PDF resumes and rejects images as resumes", () => {
    expect(
      validateProviderDocument(
        "resume",
        new File(["%PDF"], "resume.pdf", { type: "application/pdf" })
      )
    ).toEqual({ contentType: "application/pdf" });
    expect(
      validateProviderDocument(
        "resume",
        new File(["x"], "resume.png", { type: "image/png" })
      )
    ).toMatchObject({ status: 415 });
  });

  it("rejects resumes over 10 MB", () => {
    const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "big.pdf", {
      type: "application/pdf",
    });
    expect(validateProviderDocument("resume", big)).toMatchObject({
      status: 413,
    });
  });
});

describe("buildProviderProfileSummary", () => {
  const worker = {
    applicationFormData: {
      availability: [{ day: "mon", window: "morning" }],
      city: "Little Rock",
      documents: {
        equipmentPhotos: [],
        hoseTestVideo: null,
        resume: {
          contentType: "application/pdf",
          id: "doc-1",
          kind: "resume",
          name: "resume.pdf",
          size: 1000,
          storagePath: "callcastlecare-media/provider-docs/u/resume/doc-1.pdf",
          uploadedAt: "2026-12-01T00:00:00.000Z",
        },
      },
      experienceYears: { lawncare: 2 },
      workerPath: "w2_applicant",
    },
    equipmentJson: {},
    servicesOffered: ["lawncare", "window_washing"],
  } as unknown as Parameters<typeof buildProviderProfileSummary>[0];

  it("marks Field Crew applicants and never exposes storage paths", () => {
    expect(isCrewApplicant(worker)).toBe(true);
    const summary = buildProviderProfileSummary(worker);
    expect(summary.workerPath).toBe("w2_applicant");
    expect(summary.lanes).toEqual(["lawncare", "window-washing"]);
    expect(summary.documents.resume).toMatchObject({ id: "doc-1" });
    expect(JSON.stringify(summary)).not.toContain("storagePath");
    expect(summary.readiness?.status).toBe("ready_with_provided_kit");
  });
});
