import { describe, expect, it } from "vitest";

import {
  draftStorageKey,
  getAge,
  initialDraft,
  loadDraft,
  toApplicationFormData,
  toApplicationPayload,
  validateStep,
} from "./draft";
import type { ApplicationDraft, ApplicationFiles } from "./draft";

const noFiles: ApplicationFiles = {
  equipmentPhotos: [],
  hoseTestVideo: null,
  resume: null,
};
const secrets = { confirmPassword: "testpass123", password: "testpass123" };

const crewDraft: ApplicationDraft = {
  ...initialDraft,
  availability: ["mon:morning"],
  city: "Little Rock",
  crewLicense: true,
  crewLift: true,
  crewOutdoors: true,
  dateOfBirth: "1990-04-02",
  email: "Crew@Example.test",
  equipment: { mower: "own" },
  firstName: "Casey",
  insuranceConfirmed: true,
  lanes: ["lawncare"],
  lastName: "Crew",
  phone: "(501) 555-0134",
  screeningConsent: true,
  standardsAccepted: true,
  state: "AR",
  streetAddress: "1 Main St",
  towns: "Little Rock, Conway",
  track: "w2_applicant",
  vehicleMake: "Ford",
  vehicleModel: "F-150",
  vehicleYear: "2020",
  zip: "72201",
};

const resumeFile = new File(["%PDF"], "resume.pdf", {
  type: "application/pdf",
});

describe("Field Crew draft", () => {
  it("requires a resume before the review step", () => {
    const errors = validateStep("resume", crewDraft, secrets, noFiles, {
      signedIn: false,
    });
    expect(errors.resume).toMatch(/resume/iu);
  });

  it("rejects resumes that are not PDF or Word documents", () => {
    const errors = validateStep(
      "resume",
      crewDraft,
      secrets,
      {
        ...noFiles,
        resume: new File(["x"], "resume.png", { type: "image/png" }),
      },
      { signedIn: false }
    );
    expect(errors.resume).toMatch(/PDF, DOC, or DOCX/u);
  });

  it("passes the resume step once a resume and crew checks are present", () => {
    expect(
      validateStep(
        "resume",
        crewDraft,
        secrets,
        { ...noFiles, resume: resumeFile },
        {
          signedIn: false,
        }
      )
    ).toEqual({});
  });

  it("never sends Pro screening, vehicle, or equipment data", () => {
    const payload = toApplicationPayload(crewDraft, secrets, {
      signedIn: false,
    });
    expect(payload.workerPath).toBe("w2_applicant");
    expect(payload.vehicle).toBeNull();
    expect(payload.screeningConsent).toBe(false);
    expect(payload.insuranceConfirmed).toBe(false);
    expect(payload.equipment).toEqual({});
    expect(payload.email).toBe("crew@example.test");
    expect(payload.crew).toMatchObject({
      canLift50: true,
      hasDriversLicense: true,
    });
  });

  it("uploads only the resume for crew applicants", () => {
    const payload = toApplicationPayload(crewDraft, secrets, {
      signedIn: false,
    });
    const form = toApplicationFormData(payload, {
      equipmentPhotos: [new File(["x"], "gear.jpg", { type: "image/jpeg" })],
      hoseTestVideo: new File(["x"], "hose.mp4", { type: "video/mp4" }),
      resume: resumeFile,
    });
    expect(form.get("resume")).toBeInstanceOf(File);
    expect(form.getAll("equipmentPhotos")).toHaveLength(0);
    expect(form.get("hoseTestVideo")).toBeNull();
  });
});

describe("Independent Pro draft", () => {
  const proDraft: ApplicationDraft = {
    ...crewDraft,
    cargoSize: "suv",
    lanes: ["pressure-washing"],
    track: "contractor_1099",
  };

  it("reports experience errors under the experienceYears key", () => {
    const errors = validateStep(
      "services",
      { ...proDraft, experienceYears: { "pressure-washing": "" } },
      secrets,
      noFiles,
      { signedIn: false }
    );
    expect(errors["experienceYears.pressure-washing"]).toBeDefined();
    expect(errors["experience.pressure-washing"]).toBeUndefined();
  });

  it("requires vehicle and screening consent", () => {
    const errors = validateStep(
      "vehicle",
      { ...proDraft, screeningConsent: false, vehicleMake: "" },
      secrets,
      noFiles,
      { signedIn: false }
    );
    expect(errors.vehicleMake).toBeDefined();
    expect(errors.screeningConsent).toBeDefined();
  });

  it("asks for PSI, GPM, and power when the washer is owned", () => {
    const errors = validateStep(
      "equipment",
      { ...proDraft, equipment: { pressure_washer: "own" } },
      secrets,
      noFiles,
      { signedIn: false }
    );
    expect(errors["pressure.psi"]).toBeDefined();
    expect(errors["pressure.gpm"]).toBeDefined();
    expect(errors["pressure.powerSource"]).toBeDefined();
  });

  it("drops equipment answers for lanes that are not selected", () => {
    const payload = toApplicationPayload(
      { ...proDraft, equipment: { mower: "own", pressure_washer: "own" } },
      secrets,
      { signedIn: true }
    );
    expect(payload.equipment).toEqual({ pressure_washer: "own" });
    expect(payload.password).toBeUndefined();
    expect(payload.vehicle).toMatchObject({ cargoSize: "suv", make: "Ford" });
  });

  it("attaches the hose test video only for pressure washing", () => {
    const video = new File(["x"], "hose.mp4", { type: "video/mp4" });
    const withPw = toApplicationFormData(
      toApplicationPayload(proDraft, secrets, { signedIn: false }),
      { ...noFiles, hoseTestVideo: video }
    );
    expect(withPw.get("hoseTestVideo")).toBeInstanceOf(File);
    const withoutPw = toApplicationFormData(
      toApplicationPayload({ ...proDraft, lanes: ["laundry"] }, secrets, {
        signedIn: false,
      }),
      { ...noFiles, hoseTestVideo: video }
    );
    expect(withoutPw.get("hoseTestVideo")).toBeNull();
  });
});

describe("account step", () => {
  it("blocks applicants under 18", () => {
    const year = new Date().getFullYear() - 16;
    const errors = validateStep(
      "account",
      { ...crewDraft, dateOfBirth: `${year}-01-01` },
      secrets,
      noFiles,
      { signedIn: false }
    );
    expect(errors.dateOfBirth).toMatch(/18/u);
  });

  it("requires matching passwords only when signed out", () => {
    const mismatch = { confirmPassword: "nope12345", password: "testpass123" };
    expect(
      validateStep("account", crewDraft, mismatch, noFiles, { signedIn: false })
        .confirmPassword
    ).toBeDefined();
    expect(
      validateStep("account", crewDraft, mismatch, noFiles, { signedIn: true })
    ).toEqual({});
  });
});

describe("loadDraft", () => {
  it("sanitizes non-array lists in a stored draft", () => {
    window.localStorage.setItem(
      draftStorageKey,
      JSON.stringify({
        availability: { bad: true },
        crewFamiliarity: 3,
        pressure: { tips: 5 },
        track: "contractor_1099",
      })
    );
    const draft = loadDraft();
    expect(draft.availability).toEqual(initialDraft.availability);
    expect(draft.crewFamiliarity).toEqual(initialDraft.crewFamiliarity);
    expect(draft.pressure.tips).toEqual([]);
    window.localStorage.removeItem(draftStorageKey);
  });

  it("drops an unknown track and unknown lanes from a stored draft", () => {
    window.localStorage.setItem(
      draftStorageKey,
      JSON.stringify({ lanes: ["lawncare", "snow"], track: "bogus" })
    );
    const draft = loadDraft();
    expect(draft.track).toBe(initialDraft.track);
    expect(draft.lanes).toEqual(["lawncare"]);
    window.localStorage.removeItem(draftStorageKey);
  });

  it("falls back to a fresh draft when storage holds a non object", () => {
    window.localStorage.setItem(draftStorageKey, "null");
    expect(loadDraft()).toEqual(initialDraft);
    window.localStorage.removeItem(draftStorageKey);
  });
});

describe("getAge", () => {
  it("returns null for impossible calendar dates", () => {
    expect(getAge("1990-02-31")).toBeNull();
    expect(getAge("1990-13-01")).toBeNull();
  });

  it("counts whole years before the birthday", () => {
    expect(getAge("2000-06-15", new Date(2026, 5, 14))).toBe(25);
    expect(getAge("2000-06-15", new Date(2026, 5, 15))).toBe(26);
  });
});
