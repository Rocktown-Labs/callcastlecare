import { beforeEach, describe, expect, it, vi } from "vitest";

import { createStripeCheckoutConfigurationError } from "./integrations/stripe-errors";
import {
  getProviderScreeningIdempotencyKey,
  resolveProviderScreeningSession,
} from "./provider-screening";

const mocks = vi.hoisted(() => ({
  createStripeCheckoutSession: vi.fn(),
  getStripeClient: vi.fn(),
  isStripeMockMode: vi.fn(() => false),
  logger: {
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  },
  paymentIntentsRetrieve: vi.fn(),
  retrieve: vi.fn(),
}));

vi.mock("./integrations/stripe-payments", () => ({
  createStripeCheckoutSession: mocks.createStripeCheckoutSession,
}));

vi.mock("./integrations/stripe-client", () => ({
  getStripeClient: mocks.getStripeClient,
  isStripeMockMode: mocks.isStripeMockMode,
}));

vi.mock("./logger", () => ({
  logger: mocks.logger,
}));

const origin = "https://callcastlecare.com";
const subject = {
  email: "Casey@Example.test",
  id: "user_1",
  name: "Casey Rivera",
};

interface ScreeningStripeInput {
  amountDueCents: number;
  cancelUrl: string;
  checkoutSessionId: number;
  customerEmail: string;
  idempotencyKey?: string;
  metadata: Record<string, string>;
  successUrl: string;
}

interface FakeSession {
  fingerprint: string;
  id: string;
  url: string;
}

const installIdempotentStripeDouble = (options?: {
  failAfterCreate?: boolean;
  failCreate?: unknown;
}) => {
  const sessions = new Map<string, FakeSession>();
  let sequence = 0;
  let shouldFailAfterCreate = Boolean(options?.failAfterCreate);

  const create = (input: ScreeningStripeInput) => {
    if (options?.failCreate) {
      throw options.failCreate;
    }
    const { idempotencyKey, ...params } = input;
    delete (params as Partial<ScreeningStripeInput>).checkoutSessionId;
    const key = idempotencyKey ?? "";
    const fingerprint = JSON.stringify(params);
    const existing = sessions.get(key);
    if (existing) {
      if (existing.fingerprint !== fingerprint) {
        throw Object.assign(
          new Error("Idempotency key reused with changed parameters"),
          { code: "idempotency_error", type: "StripeIdempotencyError" }
        );
      }
      return Promise.resolve({
        id: existing.id,
        mode: "payment" as const,
        subscriptionId: null,
        url: existing.url,
      });
    }
    sequence += 1;
    const created: FakeSession = {
      fingerprint,
      id: `cs_test_${sequence}`,
      url: `https://checkout.stripe.test/${sequence}`,
    };
    sessions.set(key, created);
    if (shouldFailAfterCreate) {
      shouldFailAfterCreate = false;
      throw Object.assign(new Error("socket hang up"), {
        type: "StripeConnectionError",
      });
    }
    return Promise.resolve({
      id: created.id,
      mode: "payment" as const,
      subscriptionId: null,
      url: created.url,
    });
  };

  mocks.createStripeCheckoutSession.mockImplementation(create);
  return { create, sessions };
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.isStripeMockMode.mockReturnValue(false);
  mocks.getStripeClient.mockReturnValue({
    checkout: {
      sessions: {
        retrieve: mocks.retrieve,
      },
    },
    paymentIntents: {
      retrieve: mocks.paymentIntentsRetrieve,
    },
  });
});

describe("resolveProviderScreeningSession", () => {
  it("creates a canonical initial attempt and reuses its key on retry", async () => {
    const { sessions } = installIdempotentStripeDouble();

    const first = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: null,
    });
    const retry = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: { id: 9, providerVerificationSessionId: null },
    });

    expect(first).toEqual({
      kind: "open",
      sessionId: "cs_test_1",
      url: "https://checkout.stripe.test/1",
    });
    expect(retry).toEqual(first);
    expect(sessions.size).toBe(1);
    const firstCall = mocks.createStripeCheckoutSession.mock.calls[0]?.[0] as
      | ScreeningStripeInput
      | undefined;
    const retryCall = mocks.createStripeCheckoutSession.mock.calls[1]?.[0] as
      | ScreeningStripeInput
      | undefined;
    expect(retryCall).toEqual(firstCall);
    expect(mocks.createStripeCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        amountDueCents: 5000,
        cancelUrl: `${origin}/dashboard/provider?checkout=cancelled`,
        customerEmail: "casey@example.test",
        idempotencyKey: getProviderScreeningIdempotencyKey({
          previousSessionId: null,
          userId: "user_1",
        }),
        metadata: {
          email: "casey@example.test",
          firstName: "Casey",
          lastName: "Rivera",
          plan: "express_screening",
          providerUserId: "user_1",
          type: "provider_express_onboarding",
        },
        successUrl: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}&type=provider&plan=express_screening`,
      })
    );
  });

  it("lets competing entry points share one payable initial session", async () => {
    const { sessions } = installIdempotentStripeDouble();

    const [initial, resume] = await Promise.all([
      resolveProviderScreeningSession({
        origin,
        subject,
        worker: null,
      }),
      resolveProviderScreeningSession({
        origin,
        subject,
        worker: { id: 9, providerVerificationSessionId: null },
      }),
    ]);

    expect(initial).toEqual(resume);
    expect(sessions.size).toBe(1);
    const firstCall = mocks.createStripeCheckoutSession.mock.calls[0]?.[0] as
      | ScreeningStripeInput
      | undefined;
    const secondCall = mocks.createStripeCheckoutSession.mock.calls[1]?.[0] as
      | ScreeningStripeInput
      | undefined;
    expect(secondCall?.idempotencyKey).toBe(firstCall?.idempotencyKey);
    expect(secondCall?.metadata).toEqual(firstCall?.metadata);
    expect(secondCall?.successUrl).toBe(firstCall?.successUrl);
    expect(secondCall?.cancelUrl).toBe(firstCall?.cancelUrl);
  });

  it("reuses an open session without creating another", async () => {
    installIdempotentStripeDouble();
    mocks.retrieve.mockResolvedValue({
      id: "cs_open_1",
      status: "open",
      url: "https://checkout.stripe.test/open",
    });

    const result = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: {
        id: 9,
        providerVerificationSessionId: "cs_open_1",
      },
    });

    expect(result).toEqual({
      kind: "open",
      sessionId: "cs_open_1",
      url: "https://checkout.stripe.test/open",
    });
    expect(mocks.retrieve).toHaveBeenCalledWith("cs_open_1");
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
  });

  it("starts one fresh attempt after confirmed expiry, even when callers race", async () => {
    const { sessions } = installIdempotentStripeDouble();
    mocks.retrieve.mockResolvedValue({
      id: "cs_expired_1",
      status: "expired",
      url: null,
    });

    const expiredWorker = {
      id: 9,
      providerVerificationSessionId: "cs_expired_1",
    };
    const [first, second] = await Promise.all([
      resolveProviderScreeningSession({
        origin,
        subject,
        worker: expiredWorker,
      }),
      resolveProviderScreeningSession({
        origin,
        subject,
        worker: expiredWorker,
      }),
    ]);

    expect(first).toEqual(second);
    expect(first).toMatchObject({
      kind: "open",
      sessionId: "cs_test_1",
    });
    expect(sessions.size).toBe(1);
    expect(sessions.has("provider-screening/v2/user_1/cs_expired_1")).toBe(
      true
    );
    expect(sessions.has("provider-screening/v2/user_1/initial")).toBe(false);

    // Once the replacement is stored, retries reuse it instead of expiring
    // into yet another session.
    mocks.retrieve.mockResolvedValue({
      id: "cs_test_1",
      status: "open",
      url: "https://checkout.stripe.test/1",
    });
    const persisted = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: {
        id: 9,
        providerVerificationSessionId: "cs_test_1",
      },
    });
    expect(persisted).toEqual(first);
    expect(sessions.size).toBe(1);
    expect(mocks.createStripeCheckoutSession).toHaveBeenCalledTimes(2);
  });

  it("starts one fresh attempt after a confirmed async payment failure", async () => {
    const { sessions } = installIdempotentStripeDouble();
    mocks.retrieve.mockResolvedValue({
      id: "cs_async_failed_1",
      payment_intent: "pi_async_failed_1",
      payment_status: "unpaid",
      status: "complete",
    });
    mocks.paymentIntentsRetrieve.mockResolvedValue({
      id: "pi_async_failed_1",
      status: "requires_payment_method",
    });

    const failedWorker = {
      id: 9,
      providerVerificationSessionId: "cs_async_failed_1",
    };
    const [first, second] = await Promise.all([
      resolveProviderScreeningSession({
        origin,
        subject,
        worker: failedWorker,
      }),
      resolveProviderScreeningSession({
        origin,
        subject,
        worker: failedWorker,
      }),
    ]);

    expect(first).toEqual(second);
    expect(first).toMatchObject({
      kind: "open",
      sessionId: "cs_test_1",
    });
    expect(sessions.size).toBe(1);
    expect(sessions.has("provider-screening/v2/user_1/cs_async_failed_1")).toBe(
      true
    );
    expect(sessions.has("provider-screening/v2/user_1/initial")).toBe(false);
    expect(mocks.paymentIntentsRetrieve).toHaveBeenCalledWith(
      "pi_async_failed_1"
    );
  });

  it("keeps checking/processing async payments blocked when status is unknown", async () => {
    installIdempotentStripeDouble();
    mocks.retrieve.mockResolvedValue({
      id: "cs_async_pending_1",
      payment_intent: "pi_async_pending_1",
      payment_status: "unpaid",
      status: "complete",
    });
    mocks.paymentIntentsRetrieve.mockResolvedValue({
      id: "pi_async_pending_1",
      status: "processing",
    });

    const pending = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: {
        id: 9,
        providerVerificationSessionId: "cs_async_pending_1",
      },
    });

    expect(pending).toEqual({
      kind: "complete",
      paymentReceived: false,
      sessionId: "cs_async_pending_1",
    });

    mocks.paymentIntentsRetrieve.mockRejectedValue(
      Object.assign(new Error("connection timeout"), {
        type: "StripeConnectionError",
      })
    );
    const unknown = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: {
        id: 9,
        providerVerificationSessionId: "cs_async_pending_1",
      },
    });

    expect(unknown).toEqual({
      kind: "complete",
      paymentReceived: false,
      sessionId: "cs_async_pending_1",
    });
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
  });

  it("reports local Stripe configuration failures as definitive", async () => {
    mocks.createStripeCheckoutSession.mockRejectedValue(
      createStripeCheckoutConfigurationError("Stripe client is unavailable.")
    );

    const result = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: null,
    });

    expect(result).toEqual({
      kind: "unavailable",
      mayHaveCreatedSession: false,
    });
  });

  it("replaces a missing stored session with a seeded fresh attempt", async () => {
    installIdempotentStripeDouble();
    mocks.retrieve.mockRejectedValue(
      Object.assign(new Error("No such checkout session"), {
        code: "resource_missing",
        statusCode: 404,
      })
    );

    const result = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: { id: 9, providerVerificationSessionId: "cs_gone_1" },
    });

    expect(result).toMatchObject({ kind: "open", sessionId: "cs_test_1" });
    expect(mocks.createStripeCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        idempotencyKey: "provider-screening/v2/user_1/cs_gone_1",
      })
    );
  });

  it("never creates while a stored session lookup is ambiguous", async () => {
    installIdempotentStripeDouble();
    mocks.retrieve.mockRejectedValue(
      Object.assign(new Error("connection timeout"), {
        type: "StripeConnectionError",
      })
    );

    const result = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: { id: 9, providerVerificationSessionId: "cs_open_1" },
    });

    expect(result).toEqual({
      kind: "unavailable",
      mayHaveCreatedSession: true,
    });
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
  });

  it("does not create while a completed session is paid or still processing", async () => {
    installIdempotentStripeDouble();
    mocks.retrieve.mockResolvedValueOnce({
      id: "cs_complete_paid",
      payment_status: "paid",
      status: "complete",
    });
    mocks.retrieve.mockResolvedValueOnce({
      id: "cs_complete_unpaid",
      payment_status: "unpaid",
      status: "complete",
    });

    const paid = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: {
        id: 9,
        providerVerificationSessionId: "cs_complete_paid",
      },
    });
    const processing = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: {
        id: 9,
        providerVerificationSessionId: "cs_complete_unpaid",
      },
    });

    expect(paid).toEqual({
      kind: "complete",
      paymentReceived: true,
      sessionId: "cs_complete_paid",
    });
    expect(processing).toEqual({
      kind: "complete",
      paymentReceived: false,
      sessionId: "cs_complete_unpaid",
    });
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
  });

  it("returns safely after an ambiguous create failure and replays the same attempt", async () => {
    const { sessions } = installIdempotentStripeDouble({
      failAfterCreate: true,
    });

    const failed = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: null,
    });
    expect(failed).toEqual({
      kind: "unavailable",
      mayHaveCreatedSession: true,
    });
    expect(sessions.size).toBe(1);

    const retried = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: null,
    });
    expect(retried).toEqual({
      kind: "open",
      sessionId: "cs_test_1",
      url: "https://checkout.stripe.test/1",
    });
    expect(sessions.size).toBe(1);
    expect(mocks.createStripeCheckoutSession).toHaveBeenCalledTimes(2);
  });

  it("reports a definitive Stripe rejection so callers can clean up a new account", async () => {
    installIdempotentStripeDouble({
      failCreate: Object.assign(new Error("Invalid parameter"), {
        type: "StripeInvalidRequestError",
      }),
    });

    const result = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: null,
    });

    expect(result).toEqual({
      kind: "unavailable",
      mayHaveCreatedSession: false,
    });
  });

  it("does not create when the Stripe client is unavailable for a stored session", async () => {
    installIdempotentStripeDouble();
    mocks.getStripeClient.mockReturnValue(null);

    const result = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: { id: 9, providerVerificationSessionId: "cs_open_1" },
    });

    expect(result).toEqual({
      kind: "unavailable",
      mayHaveCreatedSession: true,
    });
    expect(mocks.retrieve).not.toHaveBeenCalled();
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
  });

  it("returns unavailable when Stripe client construction throws", async () => {
    installIdempotentStripeDouble();
    mocks.getStripeClient.mockImplementation(() => {
      throw new Error("Stripe key modes do not match");
    });

    const result = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: { id: 9, providerVerificationSessionId: "cs_open_1" },
    });

    expect(result).toEqual({
      kind: "unavailable",
      mayHaveCreatedSession: true,
    });
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
  });

  it("skips stored session lookup in mock mode so dev retries can continue", async () => {
    installIdempotentStripeDouble();
    mocks.isStripeMockMode.mockReturnValue(true);

    const result = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: { id: 9, providerVerificationSessionId: "cs_mock_old" },
    });

    expect(result).toMatchObject({ kind: "open", sessionId: "cs_test_1" });
    expect(mocks.retrieve).not.toHaveBeenCalled();
    expect(mocks.createStripeCheckoutSession).toHaveBeenCalledTimes(1);
  });

  it("never starts screening for Field Crew or already paid applicants", async () => {
    installIdempotentStripeDouble();

    const crew = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: {
        applicationFormData: {
          workerPath: "w2_applicant",
        },
        id: 9,
        providerVerificationSessionId: null,
      },
    });
    const paid = await resolveProviderScreeningSession({
      origin,
      subject,
      worker: {
        id: 9,
        providerVerificationPaidAt: new Date("2026-12-01T00:00:00Z"),
        providerVerificationSessionId: "cs_paid_1",
      },
    });

    expect(crew).toEqual({ kind: "not_eligible" });
    expect(paid).toEqual({ kind: "paid" });
    expect(mocks.retrieve).not.toHaveBeenCalled();
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
  });
});
