// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { ProviderPortal } from "./dashboard.provider";
import { ProviderPortalView } from "./dashboard.provider";

vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...((await importOriginal()) as object),
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
  createFileRoute: () => (options: unknown) => options,
}));

vi.mock("@/components/dashboard/app-shell", () => ({
  AppShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

const baseProfile: ProviderPortal["profile"] = {
  address: {
    city: "Little Rock",
    state: "AR",
    streetAddress: "1 Main St",
    zip: "72201",
  },
  availability: [{ day: "mon", window: "morning" }],
  documents: { equipmentPhotos: [], hoseTestVideo: null, resume: null },
  equipment: { ownership: {} },
  equipmentWarnings: [],
  experienceYears: { lawncare: 2 },
  lanes: ["lawncare"],
  providedKitItems: [],
  readiness: {
    equipmentWarnings: [],
    providedKitItems: [],
    reasons: [{ text: "Resume on file.", tone: "ok" }],
    status: "ready_with_provided_kit",
  },
  serviceArea: { radiusMiles: 15, towns: ["Little Rock"] },
  submittedAt: "2026-12-01T00:00:00.000Z",
  workerPath: "w2_applicant",
};

const worker: ProviderPortal["worker"] = {
  email: "casey@example.test",
  firstName: "Casey",
  id: 1,
  isActive: false,
  lastName: "Rivera",
  onboardingStatus: "pending",
  phone: "(501) 555-0134",
  serviceRadiusMiles: 15,
};

const reload = vi.fn(() => Promise.resolve());

describe("ProviderPortalView", () => {
  it("shows Field Crew the waitlist and resume, with no fee or payout cards", () => {
    render(
      <ProviderPortalView
        portal={{
          connect: null,
          profile: {
            ...baseProfile,
            documents: {
              ...baseProfile.documents,
              resume: {
                contentType: "application/pdf",
                id: "doc-1",
                name: "casey-resume.pdf",
                size: 20_480,
                uploadedAt: "2026-12-01T00:00:00.000Z",
              },
            },
          },
          screening: null,
          worker,
        }}
        reload={reload}
      />
    );
    expect(screen.getByTestId("crew-waitlist").textContent).toContain(
      "In Hiring Waitlist"
    );
    expect(screen.getByText("casey-resume.pdf")).toBeTruthy();
    expect(
      screen.getByText("Download").closest("a")?.getAttribute("href")
    ).toContain("/api/v1/driver/documents/doc-1?download=1");
    expect(screen.queryByTestId("portal-screening")).toBeNull();
    expect(screen.queryByTestId("portal-connect")).toBeNull();
    expect(document.body.textContent).not.toMatch(/\$50|Stripe Connect/u);
  });

  it("shows Independent Pros the unpaid screening and locked payouts", () => {
    render(
      <ProviderPortalView
        portal={{
          connect: {
            accountId: null,
            payoutsEnabled: false,
            status: "not_started",
            unlocked: false,
          },
          profile: {
            ...baseProfile,
            equipment: { ownership: { mower: "own" } },
            lanes: ["lawncare", "pressure_washing"],
            workerPath: "contractor_1099",
          },
          screening: { feeCents: 5000, paidAt: null, status: "unpaid" },
          worker,
        }}
        reload={reload}
      />
    );
    expect(screen.getByTestId("portal-track-badge").textContent).toContain(
      "Independent Pro Partner"
    );
    expect(screen.getByText("Resume $50 Checkout")).toBeTruthy();
    expect(screen.getByTestId("portal-connect").textContent).toContain(
      "Unlocks after screening approval"
    );
    expect(screen.getByText("Pressure washer hose test video")).toBeTruthy();
    expect(screen.queryByTestId("crew-waitlist")).toBeNull();
  });
});
