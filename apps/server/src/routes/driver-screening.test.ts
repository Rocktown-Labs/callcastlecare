import { Hono } from "hono";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AppEnv } from "../types";
import { driverRoutes } from "./driver";

const mocks = vi.hoisted(() => ({
  createStripeCheckoutSession: vi.fn(),
  dbDelete: vi.fn(),
  dbInsert: vi.fn(),
  dbOnConflictDoUpdate: vi.fn(),
  dbValues: vi.fn(),
  env: { CORS_ORIGIN: undefined as string | undefined },
  getStripeClient: vi.fn(),
  getStripeMode: vi.fn(() => "test"),
  logger: {
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  },
  publishOutboxEvent: vi.fn(),
  renderEmail: vi.fn(),
  sendEmail: vi.fn(),
  signUpEmail: vi.fn(),
  userFindFirst: vi.fn(),
  workersFindFirst: vi.fn(),
}));

vi.mock("@callcastlecare/auth", () => ({
  auth: {
    api: {
      signUpEmail: mocks.signUpEmail,
    },
  },
}));

vi.mock("@callcastlecare/db", () => ({
  and: vi.fn(),
  db: {
    delete: mocks.dbDelete,
    execute: vi.fn(),
    insert: mocks.dbInsert,
    query: {
      user: { findFirst: mocks.userFindFirst },
      workers: { findFirst: mocks.workersFindFirst },
    },
    select: vi.fn(),
    transaction: vi.fn(),
    update: vi.fn(),
  },
  eq: vi.fn(),
  gte: vi.fn(),
  inArray: vi.fn(),
  isNull: vi.fn(),
  or: vi.fn(),
  sql: vi.fn(),
}));

vi.mock("@callcastlecare/db/schema/index", () => ({
  assignments: {},
  dispatchOffers: {},
  legMediaLinks: {},
  legStatusHistory: {},
  mediaAssets: {},
  orderMediaLinks: {},
  orders: {},
  serviceLegs: {},
  user: { email: "email", id: "id" },
  workers: { id: "id", userId: "userId" },
}));

vi.mock("@callcastlecare/email", () => ({
  renderProviderApplicationReceivedEmail: mocks.renderEmail,
}));

vi.mock("@callcastlecare/env/server", () => ({
  env: mocks.env,
}));

vi.mock("../lib/admin", () => ({
  isAdminUser: vi.fn(),
}));

vi.mock("../lib/auth", () => ({
  requireUser: vi.fn(),
  requireWorkerForUser: vi.fn(),
}));

vi.mock("../lib/integrations/email", () => ({
  sendEmail: mocks.sendEmail,
}));

vi.mock("../lib/integrations/stripe-client", () => ({
  getStripeClient: mocks.getStripeClient,
  getStripeMode: mocks.getStripeMode,
  isStripeMockMode: vi.fn(() => false),
}));

vi.mock("../lib/integrations/stripe-payments", () => ({
  createStripeCheckoutSession: mocks.createStripeCheckoutSession,
}));

vi.mock("../lib/integrations/stripe-connect", () => ({
  createConnectAccount: vi.fn(),
  createConnectAccountLink: vi.fn(),
  retrieveConnectAccountState: vi.fn(),
}));

vi.mock("../lib/logger", () => ({
  logger: mocks.logger,
}));

vi.mock("../lib/orders", () => ({
  setOrderStatus: vi.fn(),
}));

vi.mock("../lib/origin", () => ({
  resolveRequestOrigin: () => "https://callcastlecare.com",
}));

vi.mock("../lib/outbox", () => ({
  publishOutboxEvent: mocks.publishOutboxEvent,
}));

vi.mock("../lib/payouts", () => ({
  createCompletionPayoutRecords: vi.fn(),
  releasePendingWorkerPayouts: vi.fn(),
}));

const baseApplication = {
  address: {
    city: "Little Rock",
    state: "AR",
    streetAddress: "1 Main St",
    zip: "72201",
  },
  availability: [{ day: "mon", window: "morning" }],
  dateOfBirth: "1990-04-02",
  email: "Casey@Example.test",
  equipment: {},
  experienceYears: { lawncare: 1 },
  firstName: "Casey",
  lanes: ["lawncare"],
  lastName: "Rivera",
  phone: "(501) 555-0134",
  serviceArea: { radiusMiles: 15, towns: ["Little Rock"] },
  standardsAccepted: true,
};

const proApplication = {
  ...baseApplication,
  screeningConsent: true,
  vehicle: { cargoSize: "suv", make: "Ford", model: "F-150", year: "2020" },
  workerPath: "contractor_1099",
};

const crewApplication = {
  ...baseApplication,
  crew: {
    canLift50: true,
    comfortableOutdoors: true,
    familiarity: [],
    hasDriversLicense: true,
  },
  workerPath: "w2_applicant",
};

const screeningSession = {
  id: "cs_screening_1",
  mode: "payment",
  subscriptionId: null,
  url: "https://stripe.test/screening",
};

const defaultUser = {
  email: "casey@example.test",
  id: "user_casey",
  name: "Casey Rivera",
};

const buildApp = (user = defaultUser) => {
  const app = new Hono<AppEnv>().use("*", async (c, next) => {
    c.set("requestId", "test-request");
    c.set("user", user);
    c.set("session", { id: "session" });
    return await next();
  });
  return app.route("/driver", driverRoutes);
};

const postApplication = (
  path: string,
  body: unknown,
  env?: AppEnv["Bindings"]
) =>
  buildApp().request(
    path,
    {
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    },
    env
  );

beforeEach(() => {
  vi.clearAllMocks();
  mocks.createStripeCheckoutSession.mockResolvedValue(screeningSession);
  mocks.dbOnConflictDoUpdate.mockReturnValue({
    returning: () => [{ id: 42 }],
  });
  mocks.dbValues.mockReturnValue({
    onConflictDoUpdate: mocks.dbOnConflictDoUpdate,
  });
  mocks.dbInsert.mockReturnValue({
    values: mocks.dbValues,
  });
  mocks.renderEmail.mockResolvedValue({
    html: "<p>Application received</p>",
    text: "Application received",
  });
  mocks.sendEmail.mockResolvedValue(true);
  mocks.workersFindFirst.mockResolvedValue(null);
});

describe("provider application screening checkout", () => {
  it("starts one canonical screening attempt for an Independent Pro application", async () => {
    const response = await postApplication("/driver/apply-pro", proApplication);

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      checkoutUrl: "https://stripe.test/screening",
      workerId: 42,
      workerPath: "contractor_1099",
    });
    expect(mocks.createStripeCheckoutSession).toHaveBeenCalledTimes(1);
    expect(mocks.createStripeCheckoutSession).toHaveBeenCalledWith({
      amountDueCents: 5000,
      cancelUrl:
        "https://callcastlecare.com/dashboard/provider?checkout=cancelled",
      checkoutSessionId: 0,
      customerEmail: "casey@example.test",
      idempotencyKey: "provider-screening/v2/user_casey/initial",
      metadata: {
        email: "casey@example.test",
        firstName: "Casey",
        lastName: "Rivera",
        plan: "express_screening",
        providerUserId: "user_casey",
        type: "provider_express_onboarding",
      },
      successUrl:
        "https://callcastlecare.com/checkout/success?session_id={CHECKOUT_SESSION_ID}&type=provider&plan=express_screening",
    });
    expect(mocks.dbValues).toHaveBeenCalledWith(
      expect.objectContaining({
        providerVerificationSessionId: "cs_screening_1",
        userId: "user_casey",
      })
    );
  });

  it("never starts or charges screening for a Field Crew application", async () => {
    const bucketPut = vi.fn();
    const form = new FormData();
    form.set("application", JSON.stringify(crewApplication));
    form.set(
      "resume",
      new File(["%PDF-1.4"], "resume.pdf", { type: "application/pdf" })
    );

    const response = await buildApp().request(
      "/driver/apply-crew",
      { body: form, method: "POST" },
      {
        MEDIA_BUCKET: { put: bucketPut } as unknown as NonNullable<
          AppEnv["Bindings"]["MEDIA_BUCKET"]
        >,
      }
    );

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      checkoutUrl: null,
      workerId: 42,
      workerPath: "w2_applicant",
    });
    expect(bucketPut).toHaveBeenCalledTimes(1);
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
    expect(mocks.dbValues).toHaveBeenCalledWith(
      expect.objectContaining({
        providerVerificationSessionId: null,
        userId: "user_casey",
      })
    );
  });

  it("keeps the application after an ambiguous create failure and retries the identical attempt", async () => {
    mocks.createStripeCheckoutSession.mockRejectedValueOnce(
      Object.assign(new Error("socket hang up"), {
        type: "StripeConnectionError",
      })
    );
    const app = buildApp();

    const failed = await app.request("/driver/apply-pro", {
      body: JSON.stringify(proApplication),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });
    expect(failed.status).toBe(201);
    expect(await failed.json()).toMatchObject({ checkoutUrl: null });
    expect(mocks.createStripeCheckoutSession).toHaveBeenCalledTimes(1);
    const failedAttempt = mocks.createStripeCheckoutSession.mock.calls[0]?.[0];
    expect(failedAttempt).toEqual(
      expect.objectContaining({
        idempotencyKey: "provider-screening/v2/user_casey/initial",
      })
    );
    expect(mocks.dbValues).toHaveBeenCalledWith(
      expect.objectContaining({ providerVerificationSessionId: null })
    );

    mocks.workersFindFirst.mockResolvedValue({
      applicationFormData: { workerPath: "contractor_1099" },
      id: 42,
      onboardingStatus: null,
      providerVerificationPaidAt: null,
      providerVerificationSessionId: null,
      userId: "user_casey",
    });
    const retried = await app.request("/driver/apply-pro", {
      body: JSON.stringify(proApplication),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    expect(retried.status).toBe(201);
    expect(await retried.json()).toMatchObject({
      checkoutUrl: "https://stripe.test/screening",
    });
    expect(mocks.createStripeCheckoutSession).toHaveBeenCalledTimes(2);
    expect(mocks.createStripeCheckoutSession.mock.calls[1]?.[0]).toEqual(
      failedAttempt
    );
    expect(mocks.dbOnConflictDoUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({
        set: expect.objectContaining({
          providerVerificationSessionId: "cs_screening_1",
        }),
      })
    );
  });

  it("uses one idempotency key when concurrent submissions race", async () => {
    const app = buildApp();

    const [first, second] = await Promise.all([
      app.request("/driver/apply-pro", {
        body: JSON.stringify(proApplication),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }),
      app.request("/driver/apply-pro", {
        body: JSON.stringify(proApplication),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }),
    ]);

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(await first.json()).toMatchObject({
      checkoutUrl: "https://stripe.test/screening",
    });
    expect(await second.json()).toMatchObject({
      checkoutUrl: "https://stripe.test/screening",
    });
    expect(mocks.createStripeCheckoutSession).toHaveBeenCalledTimes(2);
    expect(mocks.createStripeCheckoutSession.mock.calls[1]?.[0]).toEqual(
      mocks.createStripeCheckoutSession.mock.calls[0]?.[0]
    );
  });

  it("never clobbers a stored session id when the status check is unavailable", async () => {
    mocks.workersFindFirst.mockResolvedValue({
      applicationFormData: { workerPath: "contractor_1099" },
      id: 42,
      onboardingStatus: null,
      providerVerificationPaidAt: null,
      providerVerificationSessionId: "cs_stored_1",
      userId: "user_casey",
    });
    mocks.getStripeClient.mockReturnValue({
      checkout: {
        sessions: {
          retrieve: vi.fn().mockRejectedValue(
            Object.assign(new Error("timed out"), {
              type: "StripeConnectionError",
            })
          ),
        },
      },
    });

    const response = await postApplication("/driver/apply-pro", proApplication);

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ checkoutUrl: null });
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
    expect(mocks.dbOnConflictDoUpdate).toHaveBeenCalledTimes(1);
    expect(
      mocks.dbOnConflictDoUpdate.mock.calls[0]?.[0].set
    ).not.toHaveProperty("providerVerificationSessionId");
  });

  it("uses the previous session id only after Stripe confirms it expired", async () => {
    mocks.workersFindFirst.mockResolvedValue({
      applicationFormData: { workerPath: "contractor_1099" },
      id: 42,
      onboardingStatus: null,
      providerVerificationPaidAt: null,
      providerVerificationSessionId: "cs_expired_old",
      userId: "user_casey",
    });
    mocks.getStripeClient.mockReturnValue({
      checkout: {
        sessions: {
          retrieve: vi.fn().mockResolvedValue({
            id: "cs_expired_old",
            status: "expired",
            url: null,
          }),
        },
      },
    });

    const response = await postApplication("/driver/apply-pro", proApplication);

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      checkoutUrl: "https://stripe.test/screening",
    });
    expect(mocks.createStripeCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: "provider-screening/v2/user_casey/cs_expired_old",
      })
    );
    expect(mocks.dbOnConflictDoUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        set: expect.objectContaining({
          providerVerificationSessionId: "cs_screening_1",
        }),
      })
    );
  });
});
