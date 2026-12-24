import type * as DbModule from "@callcastlecare/db";
import { Hono } from "hono";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AppEnv } from "../types";
import { adminRoutes } from "./admin";

const mocks = vi.hoisted(() => ({
  createAndSendOrderBalanceInvoice: vi.fn(),
  customerFindFirst: vi.fn(),
  insertValues: vi.fn(),
  orderFindFirst: vi.fn(),
  releasePendingWorkerPayouts: vi.fn(),
  resendStripeBalanceInvoice: vi.fn(),
  retrieveStripeBalanceInvoice: vi.fn(),
  updateReturning: vi.fn(),
  updateSet: vi.fn(),
  updateWhere: vi.fn(),
  userFindFirst: vi.fn(),
  voidStripeBalanceInvoice: vi.fn(),
}));

vi.mock("@callcastlecare/db", async (importOriginal) => {
  const original = await importOriginal<typeof DbModule>();

  return {
    ...original,
    db: {
      insert: vi.fn(() => ({
        onConflictDoUpdate: vi.fn(),
        values: mocks.insertValues,
      })),
      query: {
        customers: {
          findFirst: mocks.customerFindFirst,
        },
        orders: {
          findFirst: mocks.orderFindFirst,
        },
        user: {
          findFirst: mocks.userFindFirst,
        },
      },
      update: vi.fn(() => ({
        set: mocks.updateSet,
      })),
    },
  };
});

vi.mock("@callcastlecare/env/server", () => ({
  env: {
    ADMIN_EMAIL: "cg@rocktownlabs.com",
    BETTER_AUTH_URL: "http://localhost:3000",
    NODE_ENV: "test",
  },
}));

vi.mock("../lib/integrations/stripe-client", () => ({
  getStripeMode: vi.fn(() => "test"),
  isStripeMockMode: vi.fn(() => true),
}));

vi.mock("../lib/integrations/stripe-payments", () => ({
  createAndSendOrderBalanceInvoice: mocks.createAndSendOrderBalanceInvoice,
  getOrCreateStripeCustomer: vi.fn(),
  resendStripeBalanceInvoice: mocks.resendStripeBalanceInvoice,
  retrieveStripeBalanceInvoice: mocks.retrieveStripeBalanceInvoice,
  voidStripeBalanceInvoice: mocks.voidStripeBalanceInvoice,
}));

vi.mock("../lib/logger", () => ({
  logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
}));

vi.mock("../lib/payouts", () => ({
  createCompletionPayoutRecords: vi.fn(),
  releasePendingWorkerPayouts: mocks.releasePendingWorkerPayouts,
}));

vi.mock("../lib/orders", () => ({
  setOrderStatus: vi.fn(),
}));

const app = new Hono<AppEnv>()
  .use("*", async (c, next) => {
    c.set("user", {
      email: "cg@rocktownlabs.com",
      id: "admin_user",
      name: "Castle Admin",
      role: null,
    });
    c.set("session", { id: "session" });
    return await next();
  })
  .route("/admin", adminRoutes);

const baseOrder = {
  assignedWorkerId: 9 as number | null,
  balancePaidAt: null as Date | null,
  balanceStatus: "due",
  basePriceCents: 12_500,
  checkoutSessionId: 77,
  customerId: 5,
  depositPaidCents: 7500,
  id: 12,
  paymentOption: "deposit_cash",
  remainingBalanceCents: 12_500,
  serviceDetailsJson: null as Record<string, unknown> | null,
  status: "completed",
  stripeBalanceInvoiceId: null as string | null,
  stripeBalanceInvoiceUrl: null as string | null,
  totalPriceCents: 12_500,
};

const heavyStainOrder = {
  ...baseOrder,
  basePriceCents: 24_900,
  remainingBalanceCents: 17_900,
  serviceDetailsJson: {
    drivewayPreset: "two-car",
    heavyStainTreatment: true,
    scope: "driveway",
    subtotalCents: 24_900,
  },
  totalPriceCents: 25_400,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.updateSet.mockReturnValue({
    where: mocks.updateWhere,
  });
  mocks.updateWhere.mockReturnValue({
    returning: mocks.updateReturning,
  });
  mocks.updateReturning.mockResolvedValue([]);
  mocks.insertValues.mockResolvedValue([]);
  mocks.customerFindFirst.mockResolvedValue({
    email: "cust@example.com",
    firstName: "Casey",
    id: 5,
    lastName: "Customer",
    userId: "user_5",
  });
  mocks.userFindFirst.mockResolvedValue({
    id: "user_5",
    stripeCustomerId: "cus_5",
  });
  mocks.releasePendingWorkerPayouts.mockResolvedValue([]);
  mocks.resendStripeBalanceInvoice.mockResolvedValue({
    hostedInvoiceUrl: "https://invoice.stripe.test/in_open",
    id: "in_open",
  });
  mocks.createAndSendOrderBalanceInvoice.mockResolvedValue({
    hostedInvoiceUrl: "https://invoice.stripe.test/in_new",
    id: "in_new",
  });
  mocks.voidStripeBalanceInvoice.mockImplementation(() => Promise.resolve());
});

describe("POST /admin/orders/:orderId/send-balance-invoice", () => {
  it("syncs a paid existing invoice instead of creating another invoice", async () => {
    mocks.orderFindFirst.mockResolvedValue({
      ...baseOrder,
      balanceStatus: "invoiced",
      stripeBalanceInvoiceId: "in_paid",
      stripeBalanceInvoiceUrl: "https://invoice.stripe.test/in_paid",
    });
    mocks.retrieveStripeBalanceInvoice.mockResolvedValue({
      amountDueCents: 12_500,
      hostedInvoiceUrl: "https://invoice.stripe.test/in_paid",
      id: "in_paid",
      status: "paid",
    });
    const syncedOrder = {
      ...baseOrder,
      balancePaidAt: new Date("2026-12-24T10:00:00.000Z"),
      balanceStatus: "paid",
    };
    mocks.updateReturning.mockResolvedValue([syncedOrder]);
    mocks.releasePendingWorkerPayouts.mockResolvedValue([31]);

    const response = await app.request(
      "/admin/orders/12/send-balance-invoice",
      {
        body: JSON.stringify({}),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      invoice: {
        hostedInvoiceUrl: "https://invoice.stripe.test/in_paid",
        id: "in_paid",
      },
      ok: true,
      order: { balanceStatus: "paid" },
    });
    expect(mocks.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        balancePaidAt: expect.any(Date),
        balanceStatus: "paid",
      })
    );
    expect(mocks.createAndSendOrderBalanceInvoice).not.toHaveBeenCalled();
    expect(mocks.resendStripeBalanceInvoice).not.toHaveBeenCalled();
    expect(mocks.voidStripeBalanceInvoice).not.toHaveBeenCalled();
    expect(mocks.releasePendingWorkerPayouts).toHaveBeenCalledWith(9);
  });

  it("reuses and resends an open invoice with the same amount", async () => {
    mocks.orderFindFirst.mockResolvedValue({
      ...baseOrder,
      balanceStatus: "invoiced",
      stripeBalanceInvoiceId: "in_open",
      stripeBalanceInvoiceUrl: "https://invoice.stripe.test/in_open",
    });
    mocks.retrieveStripeBalanceInvoice.mockResolvedValue({
      amountDueCents: 12_500,
      hostedInvoiceUrl: "https://invoice.stripe.test/in_open",
      id: "in_open",
      status: "open",
    });
    mocks.updateReturning.mockResolvedValue([
      {
        ...baseOrder,
        balanceStatus: "invoiced",
        stripeBalanceInvoiceId: "in_open",
        stripeBalanceInvoiceUrl: "https://invoice.stripe.test/in_open",
      },
    ]);

    const response = await app.request(
      "/admin/orders/12/send-balance-invoice",
      {
        body: JSON.stringify({}),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }
    );

    expect(response.status).toBe(200);
    expect(mocks.resendStripeBalanceInvoice).toHaveBeenCalledWith(
      expect.objectContaining({ id: "in_open", status: "open" })
    );
    expect(mocks.voidStripeBalanceInvoice).not.toHaveBeenCalled();
    expect(mocks.createAndSendOrderBalanceInvoice).not.toHaveBeenCalled();
    expect(mocks.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        balanceStatus: "invoiced",
        stripeBalanceInvoiceId: "in_open",
      })
    );
  });

  it("voids an open invoice before creating a replacement when the amount changed", async () => {
    mocks.orderFindFirst.mockResolvedValue({
      ...heavyStainOrder,
      balanceStatus: "invoiced",
      stripeBalanceInvoiceId: "in_old",
      stripeBalanceInvoiceUrl: "https://invoice.stripe.test/in_old",
    });
    mocks.retrieveStripeBalanceInvoice.mockResolvedValue({
      amountDueCents: 17_900,
      hostedInvoiceUrl: "https://invoice.stripe.test/in_old",
      id: "in_old",
      status: "open",
    });
    mocks.updateReturning.mockResolvedValue([
      {
        ...heavyStainOrder,
        balanceStatus: "invoiced",
        remainingBalanceCents: 12_900,
        stripeBalanceInvoiceId: "in_new",
        totalPriceCents: 20_400,
      },
    ]);

    const response = await app.request(
      "/admin/orders/12/send-balance-invoice",
      {
        body: JSON.stringify({ removeProvisionalStainFee: true }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }
    );

    expect(response.status).toBe(200);
    expect(mocks.voidStripeBalanceInvoice).toHaveBeenCalledWith("in_old");
    expect(mocks.createAndSendOrderBalanceInvoice).toHaveBeenCalledWith(
      expect.objectContaining({
        amountCents: 12_900,
        idempotencyScope: "in_old",
        orderId: 12,
      })
    );
    expect(
      mocks.voidStripeBalanceInvoice.mock.invocationCallOrder[0]
    ).toBeLessThan(
      mocks.createAndSendOrderBalanceInvoice.mock.invocationCallOrder[0] ?? 0
    );
    expect(mocks.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        remainingBalanceCents: 12_900,
        stripeBalanceInvoiceId: "in_new",
        totalPriceCents: 20_400,
      })
    );
  });

  it("fails closed without creating a replacement when voiding the prior invoice fails", async () => {
    mocks.orderFindFirst.mockResolvedValue({
      ...heavyStainOrder,
      balanceStatus: "invoiced",
      stripeBalanceInvoiceId: "in_old",
      stripeBalanceInvoiceUrl: "https://invoice.stripe.test/in_old",
    });
    mocks.retrieveStripeBalanceInvoice.mockResolvedValue({
      amountDueCents: 17_900,
      hostedInvoiceUrl: "https://invoice.stripe.test/in_old",
      id: "in_old",
      status: "open",
    });
    mocks.voidStripeBalanceInvoice.mockRejectedValue(new Error("void failed"));

    const response = await app.request(
      "/admin/orders/12/send-balance-invoice",
      {
        body: JSON.stringify({ removeProvisionalStainFee: true }),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }
    );

    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({
      error: expect.stringContaining("could not be voided"),
    });
    expect(mocks.createAndSendOrderBalanceInvoice).not.toHaveBeenCalled();
    expect(mocks.updateSet).not.toHaveBeenCalled();
  });
});

describe("POST /admin/orders/:orderId/mark-balance-paid", () => {
  it("marks a cash balance paid, records an audit entry, and releases held payouts", async () => {
    mocks.orderFindFirst.mockResolvedValue(baseOrder);
    const paidAt = new Date("2026-12-24T10:05:00.000Z");
    mocks.updateReturning.mockResolvedValue([
      {
        ...baseOrder,
        balancePaidAt: paidAt,
        balanceStatus: "paid",
      },
    ]);
    mocks.releasePendingWorkerPayouts.mockResolvedValue([44]);

    const response = await app.request("/admin/orders/12/mark-balance-paid", {
      body: JSON.stringify({ note: "Collected $125 cash on site" }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true,
      order: { balanceStatus: "paid" },
      releasedPayoutIds: [44],
    });
    expect(mocks.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        balancePaidAt: expect.any(Date),
        balanceStatus: "paid",
        remainingBalanceCents: 12_500,
      })
    );
    expect(mocks.insertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        fromStatus: "completed",
        note: expect.stringContaining("Collected $125 cash on site"),
        orderId: 12,
        toStatus: "completed",
        triggeredByUserId: "admin_user",
      })
    );
    expect(mocks.releasePendingWorkerPayouts).toHaveBeenCalledWith(9);
  });

  it("applies the stain fee waiver before marking the balance paid", async () => {
    mocks.orderFindFirst.mockResolvedValue(heavyStainOrder);
    mocks.updateReturning.mockResolvedValue([
      {
        ...heavyStainOrder,
        balanceStatus: "paid",
        remainingBalanceCents: 12_900,
        totalPriceCents: 20_400,
      },
    ]);

    const response = await app.request("/admin/orders/12/mark-balance-paid", {
      body: JSON.stringify({ removeProvisionalStainFee: true }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });

    expect(response.status).toBe(200);
    expect(mocks.updateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        balanceStatus: "paid",
        basePriceCents: 19_900,
        remainingBalanceCents: 12_900,
        totalPriceCents: 20_400,
      })
    );
    expect(mocks.insertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        note: expect.stringContaining("$50.00"),
      })
    );
    expect(mocks.releasePendingWorkerPayouts).toHaveBeenCalledWith(9);
  });

  it("returns 409 when the balance is already paid or has no remaining balance", async () => {
    mocks.orderFindFirst.mockResolvedValue({
      ...baseOrder,
      balanceStatus: "paid",
    });

    const alreadyPaid = await app.request(
      "/admin/orders/12/mark-balance-paid",
      {
        body: JSON.stringify({}),
        headers: { "Content-Type": "application/json" },
        method: "POST",
      }
    );
    expect(alreadyPaid.status).toBe(409);

    mocks.orderFindFirst.mockResolvedValue({
      ...baseOrder,
      remainingBalanceCents: 0,
    });
    const noBalance = await app.request("/admin/orders/12/mark-balance-paid", {
      body: JSON.stringify({}),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    });
    expect(noBalance.status).toBe(409);
    expect(mocks.updateSet).not.toHaveBeenCalled();
    expect(mocks.releasePendingWorkerPayouts).not.toHaveBeenCalled();
  });
});
