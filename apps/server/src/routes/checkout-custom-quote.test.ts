import type * as AuthEmailModule from "@callcastlecare/auth/email";
import { Hono } from "hono";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { hashQuoteAccessToken } from "../lib/quote-access";
import type { AppEnv } from "../types";
import { checkoutRoutes } from "./checkout";

const mocks = vi.hoisted(() => ({
  checkoutItemsFindMany: vi.fn(),
  checkoutSessionFindFirst: vi.fn(),
  checkoutSessionValues: [] as Record<string, unknown>[],
  createAddressRecord: vi.fn(),
  createStripeCheckoutSession: vi.fn(),
  customerFindFirst: vi.fn(),
  dbAddressFindFirst: vi.fn(),
  dbInsert: vi.fn(),
  dbInsertReturning: vi.fn(),
  dbInsertValues: vi.fn(),
  dbTransaction: vi.fn(),
  dbUpdate: vi.fn(),
  dbUpdateReturning: vi.fn(),
  dbUpdateSet: vi.fn(),
  dbUpdateWhere: vi.fn(),
  env: {
    ADMIN_EMAIL: "admin@callcastlecare.com",
    BETTER_AUTH_SECRET: "test-secret-for-checkout-custom-quote-1234",
    RESEND_API_KEY: undefined as string | undefined,
  },
  getOrCreateCustomerForCheckoutContact: vi.fn(),
  getOrCreateStripeCustomer: vi.fn(),
  getStripeClient: vi.fn(),
  logger: {
    error: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
  },
  ordersFindMany: vi.fn(),
  quoteRequestsFindFirst: vi.fn(),
  retrieveStripeSession: vi.fn(),
  sendEmail: vi.fn(),
  stripeCatalogFindMany: vi.fn(),
  txInsert: vi.fn(),
  txUpdate: vi.fn(),
  txUpdateSet: vi.fn(),
  txUpdateWhere: vi.fn(),
  userFindFirst: vi.fn(),
  verifyAddressWithRadar: vi.fn(),
  workersFindFirst: vi.fn(),
}));

vi.mock("@callcastlecare/db", () => ({
  and: vi.fn(),
  db: {
    execute: vi.fn(),
    insert: mocks.dbInsert,
    query: {
      addresses: { findFirst: mocks.dbAddressFindFirst },
      checkoutItems: { findMany: mocks.checkoutItemsFindMany },
      checkoutSessions: { findFirst: mocks.checkoutSessionFindFirst },
      customers: { findFirst: mocks.customerFindFirst },
      orders: { findMany: mocks.ordersFindMany },
      quoteRequests: { findFirst: mocks.quoteRequestsFindFirst },
      stripeCatalogItems: { findMany: mocks.stripeCatalogFindMany },
      user: { findFirst: mocks.userFindFirst },
      workers: { findFirst: mocks.workersFindFirst },
    },
    transaction: mocks.dbTransaction,
    update: mocks.dbUpdate,
  },
  eq: vi.fn(),
  gt: vi.fn(),
  inArray: vi.fn(),
  lt: vi.fn(),
  sql: vi.fn(() => "advisory-lock"),
}));

vi.mock("@callcastlecare/db/schema/index", () => ({
  addresses: { id: "id" },
  checkoutDrafts: { id: "id" },
  checkoutItems: { checkoutSessionId: "checkoutSessionId" },
  checkoutSessions: { id: "id", stripeCheckoutSessionId: "stripeId" },
  customers: { id: "id" },
  homePreorders: { id: "id" },
  homeQuotes: { id: "id" },
  orderDisputes: { stripeDisputeId: "stripeDisputeId" },
  orders: { checkoutSessionId: "checkoutSessionId" },
  payouts: { id: "id" },
  quoteRequests: { id: "id", trackingId: "trackingId" },
  stripeCatalogItems: { id: "id" },
  stripeRefunds: { stripeRefundId: "stripeRefundId" },
  stripeWebhookEvents: { id: "id" },
  user: { email: "email" },
  workers: { id: "id", userId: "userId" },
}));

vi.mock("@callcastlecare/auth", () => ({
  auth: {
    api: {
      createVerificationOTP: vi.fn(),
      signUpEmail: vi.fn(),
    },
  },
}));

vi.mock("@callcastlecare/auth/email", async (importOriginal) => {
  const original = await importOriginal<typeof AuthEmailModule>();
  return {
    ...original,
    sendAuthOtpEmail: vi.fn(),
  };
});

vi.mock("@callcastlecare/email", () => ({
  renderProviderApplicationReceivedEmail: vi.fn(),
}));

vi.mock("@callcastlecare/env/server", () => ({
  env: mocks.env,
}));

vi.mock("../lib/auth", () => ({
  getOrCreateCustomerForCheckoutContact:
    mocks.getOrCreateCustomerForCheckoutContact,
  getOrCreateCustomerForUser: vi.fn(),
  requireUser: (c: {
    get: (key: string) => unknown;
    json: (body: unknown, status: 401) => Response;
  }) => {
    const user = c.get("user");
    return user
      ? { error: null, user }
      : { error: c.json({ error: "unauthorized" }, 401), user: null };
  },
}));

vi.mock("../lib/checkout-settings", () => ({
  getCheckoutSettings: vi.fn(() =>
    Promise.resolve({ allowCashCheckout: true })
  ),
  updateCheckoutSettings: vi.fn(),
}));

vi.mock("../lib/dispatch", () => ({
  dispatchOrder: vi.fn(),
}));

vi.mock("../lib/integrations/email", () => ({
  sendEmail: mocks.sendEmail,
}));

vi.mock("../lib/integrations/radar", () => ({
  verifyAddressWithRadar: mocks.verifyAddressWithRadar,
}));

vi.mock("../lib/integrations/rentcast", () => ({
  lookupPropertyWithRentCast: vi.fn(),
}));

vi.mock("../lib/integrations/stripe-client", () => ({
  getStripeClient: mocks.getStripeClient,
  getStripeMode: vi.fn(() => "test"),
  isStripeMockMode: vi.fn(() => true),
}));

vi.mock("../lib/integrations/stripe-connect", () => ({
  reverseWorkerTransfer: vi.fn(),
}));

vi.mock("../lib/integrations/stripe-payments", () => ({
  createStripeCheckoutSession: mocks.createStripeCheckoutSession,
  getOrCreateStripeCustomer: mocks.getOrCreateStripeCustomer,
  parseStripeWebhookEvent: vi.fn(),
  retrieveStripeCheckoutSession: mocks.retrieveStripeSession,
  retrieveStripeSubscription: vi.fn(),
}));

vi.mock("../lib/logger", () => ({
  logger: mocks.logger,
}));

vi.mock("../lib/orders", () => ({
  buildFormattedAddress: (input: {
    city: string;
    country: string;
    state: string;
    street: string;
    zip: string;
  }) =>
    `${input.street}, ${input.city}, ${input.state} ${input.zip}, ${input.country}`,
  createAddressRecord: mocks.createAddressRecord,
  finalizeCheckoutPayment: vi.fn(),
  formatAppointmentWindow: vi.fn(() => "Mon, Sep 1, 2:00 PM – 4:00 PM"),
}));

vi.mock("../lib/payouts", () => ({
  releasePendingWorkerPayouts: vi.fn(),
}));

vi.mock("../lib/subscriptions", () => ({
  materializeSubscriptionPeriodOrders: vi.fn(),
  updateServiceSubscriptionStatus: vi.fn(),
  upsertServiceSubscription: vi.fn(),
}));

const buildGuestApp = () => {
  const app = new Hono<AppEnv>().use("*", async (c, next) => {
    c.set("requestId", "test-request");
    c.set("user", null);
    c.set("session", null);
    return await next();
  });
  return app.route("/checkout", checkoutRoutes);
};

const verifiedAddress = {
  city: "Little Rock",
  country: "USA",
  formattedAddress: "123 Main St, Little Rock, AR 72201, USA",
  latitude: 34.7465,
  longitude: -92.2896,
  raw: {},
  state: "AR",
  street: "123 Main St",
  zip: "72201",
};

const customQuoteItem = {
  itemKind: "pressure_washing",
  pressureWashing: {
    drivewaySqft: 1200,
    scope: "driveway",
  },
  timingType: "asap",
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.checkoutSessionValues.length = 0;
  mocks.verifyAddressWithRadar.mockResolvedValue(verifiedAddress);
  mocks.createAddressRecord.mockResolvedValue({ ...verifiedAddress, id: 11 });
  mocks.getOrCreateCustomerForCheckoutContact.mockResolvedValue({
    id: 22,
    userId: "user_customer_1",
  });
  mocks.getOrCreateStripeCustomer.mockResolvedValue("cus_guest_1");
  mocks.txUpdate.mockReturnValue({ set: mocks.txUpdateSet });
  mocks.txUpdateSet.mockReturnValue({ where: mocks.txUpdateWhere });
  mocks.txUpdateWhere.mockResolvedValue([]);
  mocks.dbUpdate.mockReturnValue({ set: mocks.dbUpdateSet });
  mocks.dbUpdateSet.mockReturnValue({ where: mocks.dbUpdateWhere });
  mocks.dbUpdateWhere.mockReturnValue({ returning: mocks.dbUpdateReturning });
  mocks.dbUpdateReturning.mockResolvedValue([]);
  mocks.dbInsert.mockReturnValue({ values: mocks.dbInsertValues });
  mocks.dbInsertValues.mockReturnValue({ returning: mocks.dbInsertReturning });
  mocks.dbInsertReturning.mockResolvedValue([]);
  mocks.quoteRequestsFindFirst.mockResolvedValue({
    accessTokenHash: hashQuoteAccessToken("test-quote-access-token-1234"),
    contactEmail: "taylor@example.com",
    id: 9,
    status: "contact_captured",
  });
  mocks.createStripeCheckoutSession.mockResolvedValue({
    id: "cs_test_pw",
    mode: "payment",
    subscriptionId: null,
    url: "https://checkout.stripe.com/c/pay/cs_test_pw",
  });
  mocks.txInsert.mockImplementation(() => ({
    values: vi.fn((values: Record<string, unknown>) => {
      if (values.metadataJson && values.status === "pending_payment") {
        mocks.checkoutSessionValues.push(values);
        return {
          returning: vi.fn().mockResolvedValue([{ id: 77, ...values }]),
        };
      }
      return Promise.resolve();
    }),
  }));
  mocks.dbTransaction.mockImplementation(async (runTransaction: unknown) => {
    const transaction = {
      execute: vi.fn(),
      insert: mocks.txInsert,
      query: {
        homeQuotes: { findFirst: vi.fn() },
      },
      update: mocks.txUpdate,
    };
    return await (
      runTransaction as (tx: typeof transaction) => Promise<unknown>
    )(transaction);
  });
});

describe("custom pressure washing quote checkout", () => {
  it("previews a custom quote as deposit-only at the $75 deposit", async () => {
    const response = await buildGuestApp().request("/checkout/preview", {
      body: JSON.stringify({
        address: "123 Main St, Little Rock, AR 72201",
        items: [customQuoteItem],
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      amountDueCents: 7500,
      depositCents: 7500,
      remainingBalanceCents: 500,
      requiresFullPayment: false,
      totalCents: 8000,
    });
  });

  it("confirms a custom quote with deposit_invoice, stores the quote tracking id, and keeps the remaining $5 balance", async () => {
    const response = await buildGuestApp().request("/checkout/confirm", {
      body: JSON.stringify({
        address: "123 Main St, Little Rock, AR 72201",
        contact: {
          email: "taylor@example.com",
          name: "Taylor Customer",
          phone: "5015550101",
        },
        items: [customQuoteItem],
        paymentOption: "deposit_invoice",
        quoteAccessToken: "test-quote-access-token-1234",
        trackingId: "quote-tracking-1234",
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      checkoutSessionId: 77,
      checkoutUrl: "https://checkout.stripe.com/c/pay/cs_test_pw",
      status: "pending_payment",
      stripeCheckoutSessionId: "cs_test_pw",
    });
    expect(mocks.checkoutSessionValues[0]).toMatchObject({
      metadataJson: expect.objectContaining({
        paymentOption: "deposit_invoice",
        quoteTrackingId: "quote-tracking-1234",
      }),
      status: "pending_payment",
      totalCents: 8000,
    });
    expect(mocks.txUpdate).toHaveBeenCalled();
    expect(mocks.txUpdateSet).toHaveBeenCalledWith({
      checkoutSessionId: 77,
      updatedAt: expect.any(Date),
    });
    expect(mocks.createStripeCheckoutSession).toHaveBeenCalledWith(
      expect.objectContaining({
        amountDueCents: 7500,
        metadata: expect.objectContaining({
          paymentOption: "deposit_invoice",
          remainingBalanceCents: "500",
        }),
        setupFutureUsage: "off_session",
      })
    );
  });

  it("rejects a tracking id whose quote contact does not match the checkout contact", async () => {
    mocks.quoteRequestsFindFirst.mockResolvedValue({
      accessTokenHash: hashQuoteAccessToken("test-quote-access-token-1234"),
      contactEmail: "victim@example.com",
      id: 9,
      status: "contact_captured",
    });

    const response = await buildGuestApp().request("/checkout/confirm", {
      body: JSON.stringify({
        address: "123 Main St, Little Rock, AR 72201",
        contact: {
          email: "attacker@example.com",
          name: "Attacker",
          phone: "5015550199",
        },
        items: [customQuoteItem],
        paymentOption: "deposit_invoice",
        quoteAccessToken: "test-quote-access-token-1234",
        trackingId: "quote-victim-1234",
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: "Quote request does not match checkout contact",
    });
    expect(mocks.checkoutSessionValues).toHaveLength(0);
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
  });

  it("rejects a tracking id without the quote access token", async () => {
    mocks.quoteRequestsFindFirst.mockResolvedValue({
      accessTokenHash: hashQuoteAccessToken("test-quote-access-token-1234"),
      contactEmail: "taylor@example.com",
      id: 9,
      status: "contact_captured",
    });

    const response = await buildGuestApp().request("/checkout/confirm", {
      body: JSON.stringify({
        address: "123 Main St, Little Rock, AR 72201",
        contact: {
          email: "taylor@example.com",
          name: "Taylor Customer",
          phone: "5015550101",
        },
        items: [customQuoteItem],
        paymentOption: "deposit_invoice",
        trackingId: "quote-tracking-1234",
      }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: "Quote request access denied",
    });
    expect(mocks.checkoutSessionValues).toHaveLength(0);
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
  });

  it("requires the quote access token to read quote request details", async () => {
    mocks.quoteRequestsFindFirst.mockResolvedValue({
      accessTokenHash: hashQuoteAccessToken("test-quote-access-token-1234"),
      id: 9,
      lastCompletedStep: 3,
      payloadJson: { pressureWashing: { photos: [{ id: "photo-1" }] } },
      status: "contact_captured",
      trackingId: "quote-tracking-1234",
      updatedAt: new Date("2026-12-24T10:00:00.000Z"),
    });

    const denied = await buildGuestApp().request(
      "/checkout/quote-request/quote-tracking-1234"
    );
    expect(denied.status).toBe(403);
    expect(await denied.json()).toEqual({
      error: "Quote request access denied",
    });

    const allowed = await buildGuestApp().request(
      "/checkout/quote-request/quote-tracking-1234",
      {
        headers: { "X-Quote-Access-Token": "test-quote-access-token-1234" },
      }
    );
    expect(allowed.status).toBe(200);
    expect(await allowed.json()).toMatchObject({
      quoteRequest: {
        lastCompletedStep: 3,
        payload: { pressureWashing: { photos: [{ id: "photo-1" }] } },
      },
    });
  });

  it("rejects quote request overwrites without the access token", async () => {
    mocks.quoteRequestsFindFirst.mockResolvedValue({
      accessTokenHash: hashQuoteAccessToken("test-quote-access-token-1234"),
      id: 9,
      status: "contact_captured",
      trackingId: "quote-tracking-1234",
    });

    const response = await buildGuestApp().request("/checkout/quote-request", {
      body: JSON.stringify({
        contact: { email: "attacker@example.com" },
        payload: {},
        status: "contact_captured",
        trackingId: "quote-tracking-1234",
      }),
      headers: { "Content-Type": "application/json" },
      method: "PUT",
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: "Quote request access denied",
    });
    expect(mocks.dbUpdate).not.toHaveBeenCalled();
  });

  it("issues a quote access token when creating a quote request and binds its hash", async () => {
    mocks.quoteRequestsFindFirst.mockResolvedValue(null);
    mocks.dbInsertReturning.mockResolvedValue([
      {
        id: 9,
        lastCompletedStep: 0,
        payloadJson: {},
        status: "draft",
        trackingId: "quote-tracking-1234",
        updatedAt: new Date("2026-12-24T10:00:00.000Z"),
      },
    ]);

    const response = await buildGuestApp().request("/checkout/quote-request", {
      body: JSON.stringify({ payload: {}, trackingId: "quote-tracking-1234" }),
      headers: { "Content-Type": "application/json" },
      method: "PUT",
    });

    expect(response.status).toBe(201);
    const payload = (await response.json()) as {
      quoteAccessToken?: string;
      saved?: boolean;
    };
    expect(payload.saved).toBe(true);
    expect(payload.quoteAccessToken).toEqual(expect.any(String));
    expect(mocks.dbInsertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        accessTokenHash: hashQuoteAccessToken(payload.quoteAccessToken ?? ""),
        trackingId: "quote-tracking-1234",
      })
    );
  });
});
