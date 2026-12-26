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
  homeQuoteValues: [] as Record<string, unknown>[],
  homesEnabled: false,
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

vi.mock("../lib/feature-settings", () => ({
  getFeatureSettings: vi.fn(() =>
    Promise.resolve({ homesEnabled: mocks.homesEnabled })
  ),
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
  mocks.homeQuoteValues.length = 0;
  mocks.homesEnabled = false;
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
      if (values.quotePayloadJson) {
        mocks.homeQuoteValues.push(values);
        return {
          returning: vi.fn().mockResolvedValue([{ id: 501 }]),
        };
      }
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

const homeItem = {
  homeConfiguration: {
    color: "blue",
    emptyContainer: true,
    model: "residential",
  },
  itemKind: "home_preorder",
};

const contact = {
  email: "taylor@example.com",
  name: "Taylor Customer",
  phone: "5015550101",
};

const postJson = (path: string, body: unknown) =>
  buildGuestApp().request(path, {
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });

describe("CastleCare Homes flag off (default)", () => {
  it("reports Homes as disabled without caching", async () => {
    const response = await buildGuestApp().request("/checkout/features");

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({ homesEnabled: false });
  });

  it("answers a Homes preview as not found before any address lookup", async () => {
    const response = await postJson("/checkout/preview", {
      address: "123 Main St, Little Rock, AR 72201",
      items: [homeItem],
    });

    expect(response.status).toBe(404);
    expect(mocks.verifyAddressWithRadar).not.toHaveBeenCalled();
  });

  it("answers a Homes checkout as not found without creating a session", async () => {
    const response = await postJson("/checkout/confirm", {
      address: "123 Main St, Little Rock, AR 72201",
      contact,
      items: [homeItem],
      paymentOption: "pay_full",
    });

    expect(response.status).toBe(404);
    expect(mocks.dbTransaction).not.toHaveBeenCalled();
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
  });

  it("hides Homes validation rules too, answering not found", async () => {
    const response = await postJson("/checkout/preview", {
      address: "123 Main St, Little Rock, AR 72201",
      items: [{ itemKind: "home_preorder" }],
    });

    expect(response.status).toBe(404);
  });

  it("keeps normal service previews working", async () => {
    const response = await postJson("/checkout/preview", {
      address: "123 Main St, Little Rock, AR 72201",
      items: [customQuoteItem],
    });

    expect(response.status).toBe(200);
  });
});

describe("CastleCare Homes flag on", () => {
  beforeEach(() => {
    mocks.homesEnabled = true;
  });

  it("previews only the fixed deposit, due in full, with no service fees", async () => {
    const response = await postJson("/checkout/preview", {
      address: "123 Main St, Little Rock, AR 72201",
      items: [homeItem],
    });

    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      lineItems: { label: string }[];
    };
    expect(payload).toMatchObject({
      amountDueCents: 500_000,
      depositCents: 500_000,
      remainingBalanceCents: 0,
      requiresFullPayment: true,
      totalCents: 500_000,
      travelFeeCents: 0,
    });
    expect(payload.lineItems).toHaveLength(1);
    expect(payload.lineItems[0]?.label).toContain("Residential");
  });

  it("rejects a Homes deposit that is not paid in full", async () => {
    const response = await postJson("/checkout/confirm", {
      address: "123 Main St, Little Rock, AR 72201",
      contact,
      items: [homeItem],
      paymentOption: "deposit_invoice",
    });

    expect(response.status).toBe(409);
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
  });

  it("rejects a tip on a Homes deposit", async () => {
    const response = await postJson("/checkout/preview", {
      address: "123 Main St, Little Rock, AR 72201",
      items: [homeItem],
      tipAmountCents: 2000,
    });

    expect(response.status).toBe(400);
  });

  it("rejects mixing a Homes deposit with service items", async () => {
    const response = await postJson("/checkout/confirm", {
      address: "123 Main St, Little Rock, AR 72201",
      contact,
      items: [homeItem, customQuoteItem],
      paymentOption: "pay_full",
    });

    expect(response.status).toBe(409);
    expect(mocks.createStripeCheckoutSession).not.toHaveBeenCalled();
  });

  it("saves the configuration server-side and charges the deposit, out of state too", async () => {
    mocks.verifyAddressWithRadar.mockResolvedValue({
      ...verifiedAddress,
      city: "Dallas",
      formattedAddress: "1 Elm St, Dallas, TX 75201, USA",
      state: "TX",
      street: "1 Elm St",
      zip: "75201",
    });
    mocks.createAddressRecord.mockResolvedValue({
      ...verifiedAddress,
      city: "Dallas",
      id: 11,
      state: "TX",
    });

    const response = await postJson("/checkout/confirm", {
      address: "1 Elm St, Dallas, TX 75201",
      contact,
      items: [{ ...homeItem, homeQuoteId: 999 }],
      paymentOption: "pay_full",
    });

    expect(response.status).toBe(200);
    expect(mocks.homeQuoteValues).toEqual([
      expect.objectContaining({
        quotePayloadJson: homeItem.homeConfiguration,
        totalPriceCents: 4_870_000,
      }),
    ]);
    const [stripeInput] = mocks.createStripeCheckoutSession.mock.calls[0] as [
      { amountDueCents: number; cancelUrl: string; successUrl: string },
    ];
    expect(stripeInput.amountDueCents).toBe(500_000);
    expect(stripeInput.cancelUrl).toMatch(/\/homes$/u);
    const [sessionValues] = mocks.checkoutSessionValues;
    expect(JSON.stringify(sessionValues)).not.toContain("999");
  });
});
