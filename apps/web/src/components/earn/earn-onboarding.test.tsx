// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import EarnOnboarding from "./earn-onboarding";
import { draftStorageKey, initialDraft } from "./onboarding/draft";
import type { ApplicationDraft } from "./onboarding/draft";

const navigate = vi.hoisted(() => vi.fn());
const sessionState = vi.hoisted(() => ({ pending: false }));

vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...((await importOriginal()) as object),
  useNavigate: () => navigate,
}));

vi.mock("@/lib/auth-client", () => ({
  authClient: {
    useSession: () => ({
      data: sessionState.pending
        ? null
        : { user: { email: "casey@example.test", id: "user-1" } },
      isPending: sessionState.pending,
    }),
  },
}));

const baseDraft: ApplicationDraft = {
  ...initialDraft,
  availability: ["mon:morning", "sat:midday"],
  city: "Little Rock",
  crewLicense: true,
  crewLift: true,
  crewOutdoors: true,
  dateOfBirth: "1990-04-02",
  email: "casey@example.test",
  experienceYears: { lawncare: "0" },
  firstName: "Casey",
  lanes: ["lawncare"],
  lastName: "Rivera",
  phone: "(501) 555-0134",
  state: "AR",
  streetAddress: "1 Main St",
  towns: "Little Rock",
  zip: "72201",
};

const getUrl = (request: RequestInfo | URL) => {
  if (typeof request === "string") {
    return request;
  }
  return request instanceof URL ? request.href : request.url;
};

const mockFetch = (applyResponse: Record<string, unknown>) =>
  vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
    const url = getUrl(input);
    if (url.includes("/api/v1/driver/apply-")) {
      return Promise.resolve(Response.json(applyResponse, { status: 201 }));
    }
    return Promise.resolve(Response.json({ suggestions: [] }));
  });

const clickNext = () => fireEvent.click(screen.getByTestId("wizard-next"));

const seed = (draft: ApplicationDraft) =>
  window.localStorage.setItem(draftStorageKey, JSON.stringify(draft));

describe("EarnOnboarding", () => {
  const assign = vi.fn();
  const originalLocation = window.location;

  beforeEach(() => {
    navigate.mockReset();
    sessionState.pending = false;
    assign.mockReset();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, assign },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
  });

  it("waits for the auth session before showing password fields", () => {
    seed({ ...baseDraft, track: "w2_applicant" });
    sessionState.pending = true;
    render(<EarnOnboarding />);
    clickNext();
    expect(screen.getByText("Checking your sign-in status...")).toBeTruthy();
    expect(screen.queryByLabelText("Create password")).toBeNull();
    clickNext();
    expect(screen.getByText("Checking your sign-in status...")).toBeTruthy();
  });

  it("leads with both tracks and recommends Independent Pro", () => {
    render(<EarnOnboarding />);
    expect(screen.getByText("Independent Pro Partner")).toBeTruthy();
    expect(screen.getByText("CastleCare Field Crew")).toBeTruthy();
    expect(screen.getByText("Now Onboarding • Fastest Start")).toBeTruthy();
    expect(screen.getByText("Free Application • Hiring Waitlist")).toBeTruthy();
    expect(document.body.textContent).not.toContain("\u2014");
  });

  it("submits Field Crew with a resume, no checkout, and lands in the portal", async () => {
    seed({ ...baseDraft, track: "w2_applicant" });
    const fetchMock = mockFetch({
      checkoutUrl: null,
      needsEmailVerification: false,
      redirectTo: "/dashboard/provider",
    });
    render(<EarnOnboarding />);
    await waitFor(() =>
      expect(screen.getByText("CastleCare Field Crew")).toBeTruthy()
    );

    // Track, account, then services.
    clickNext();
    clickNext();
    clickNext();
    expect(screen.getByText("Resume and crew profile")).toBeTruthy();
    expect(screen.queryByText("Pro equipment")).toBeNull();

    clickNext();
    expect(await screen.findByText(/Upload your resume/u)).toBeTruthy();

    const input = document.querySelector<HTMLInputElement>("#earn-resume");
    if (!input) {
      throw new Error("resume input missing");
    }
    fireEvent.change(input, {
      target: {
        files: [new File(["%PDF"], "resume.pdf", { type: "application/pdf" })],
      },
    });
    clickNext();
    expect(screen.getByText("Review and join the holding pool")).toBeTruthy();
    expect(screen.queryByText(/\$50/u)).toBeNull();

    clickNext();
    expect(await screen.findByText(/Accept the standards/u)).toBeTruthy();
    fireEvent.click(
      screen.getByRole("checkbox", {
        name: /I agree to the CastleCare Crew Standards/u,
      })
    );
    clickNext();

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith(
        expect.objectContaining({ to: "/dashboard/provider" })
      )
    );
    const applyCall = fetchMock.mock.calls.find(([request]) =>
      getUrl(request).includes("/apply-")
    );
    expect(getUrl(applyCall?.[0] as URL)).toContain(
      "/api/v1/driver/apply-crew"
    );
    const body = applyCall?.[1]?.body as FormData;
    expect(body.get("resume")).toBeInstanceOf(File);
    const application = JSON.parse(String(body.get("application")));
    expect(application.workerPath).toBe("w2_applicant");
    expect(application.vehicle).toBeNull();
    expect(assign).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(draftStorageKey)).toBeNull();
  });

  it("submits Independent Pro and opens the $50 screening checkout", async () => {
    seed({
      ...baseDraft,
      cargoSize: "suv",
      equipment: {
        edger: "own",
        lawn_bags_fuel: "own",
        leaf_blower: "need_provided",
        mower: "own",
        string_trimmer: "own",
        trailer_or_truck_bed: "can_buy",
      },
      experienceYears: { lawncare: "3" },
      screeningConsent: true,
      standardsAccepted: true,
      track: "contractor_1099",
      vehicleLabel: "2020 Ford F-150",
      vehicleMake: "Ford",
      vehicleModel: "F-150",
      vehicleYear: "2020",
    });
    const fetchMock = mockFetch({
      checkoutUrl: "https://checkout.example.test/session",
      needsEmailVerification: false,
      redirectTo: "/dashboard/provider",
    });
    render(<EarnOnboarding />);
    await waitFor(() =>
      expect(screen.getByText("Independent Pro Partner")).toBeTruthy()
    );

    for (let step = 0; step < 5; step += 1) {
      clickNext();
    }
    expect(screen.getByText("Readiness and $50 screening")).toBeTruthy();
    expect(screen.getByTestId("readiness-badge").textContent).toMatch(
      /provided kit/iu
    );
    clickNext();

    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith(
        "https://checkout.example.test/session"
      )
    );
    const applyCall = fetchMock.mock.calls.find(([request]) =>
      getUrl(request).includes("/apply-")
    );
    expect(getUrl(applyCall?.[0] as URL)).toContain("/api/v1/driver/apply-pro");
  });
});
