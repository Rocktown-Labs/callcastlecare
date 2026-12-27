import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  addresses: {},
  and: vi.fn(),
  checkoutItems: {},
  checkoutSessions: {},
  customers: {},
  dbQueryAddress: vi.fn(),
  dbQueryCheckoutItems: vi.fn(),
  dbQueryCheckoutSession: vi.fn(),
  dbQueryCustomer: vi.fn(),
  dbQueryQuoteRequest: vi.fn(),
  dbTransaction: vi.fn(),
  dispatchOrder: vi.fn(),
  eq: vi.fn(),
  execute: vi.fn(),
  inArray: vi.fn(),
  logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
  mediaAssets: {},
  or: vi.fn(),
  orderInsertReturning: vi.fn(),
  orderInsertValues: [] as Record<string, unknown>[],
  orderItemInsertValues: [] as Record<string, unknown>[],
  orderItems: {},
  orderMediaInsert: vi.fn(),
  orderMediaLinks: {},
  orders: {},
  publishOutboxEvent: vi.fn(),
  quoteRequests: {},
  renderAdminBookingAlertEmail: vi.fn(() =>
    Promise.resolve({
      html: "<p>admin alert</p>",
      text: "admin alert",
    })
  ),
  renderBookingReceivedEmail: vi.fn(() =>
    Promise.resolve({
      html: "<p>booking received</p>",
      text: "booking received",
    })
  ),
  sendEmail: vi.fn(),
  serviceLegs: {},
  txInsert: vi.fn(),
  txOrdersFindMany: vi.fn(),
  txQueryCheckoutItems: vi.fn(),
  txSelectMediaAssets: vi.fn(),
  txSelectOrderMediaLinks: vi.fn(),
  txUpdate: vi.fn(),
}));

vi.mock("@callcastlecare/db", () => ({
  and: mocks.and,
  db: {
    query: {
      addresses: {
        findFirst: mocks.dbQueryAddress,
      },
      checkoutItems: {
        findMany: mocks.dbQueryCheckoutItems,
      },
      checkoutSessions: {
        findFirst: mocks.dbQueryCheckoutSession,
      },
      customers: {
        findFirst: mocks.dbQueryCustomer,
      },
      quoteRequests: {
        findFirst: mocks.dbQueryQuoteRequest,
      },
    },
    transaction: mocks.dbTransaction,
  },
  eq: mocks.eq,
  inArray: mocks.inArray,
  or: mocks.or,
  sql: vi.fn(() => "advisory-lock"),
}));

vi.mock("@callcastlecare/db/schema/index", () => ({
  addresses: mocks.addresses,
  checkoutItems: mocks.checkoutItems,
  checkoutSessions: mocks.checkoutSessions,
  customers: mocks.customers,
  homePreorders: {},
  mediaAssets: mocks.mediaAssets,
  orderItems: mocks.orderItems,
  orderMediaLinks: mocks.orderMediaLinks,
  orderStatusHistory: {},
  orders: mocks.orders,
  quoteRequests: mocks.quoteRequests,
  serviceLegs: mocks.serviceLegs,
  serviceSubscriptions: {},
}));

vi.mock("./dispatch", () => ({
  dispatchOrder: mocks.dispatchOrder,
}));

vi.mock("./domain/checkout", () => ({
  getComboServiceTypes: vi.fn(),
}));

vi.mock("./integrations/email", () => ({
  sendEmail: mocks.sendEmail,
}));

vi.mock("@callcastlecare/email", () => ({
  castleCareUrl: vi.fn((path: string) => `https://callcastlecare.com${path}`),
  renderAdminBookingAlertEmail: mocks.renderAdminBookingAlertEmail,
  renderBookingReceivedEmail: mocks.renderBookingReceivedEmail,
}));

vi.mock("@callcastlecare/env/server", () => ({
  env: {
    ADMIN_EMAIL: "admin@callcastlecare.com",
    BETTER_AUTH_URL: "https://callcastlecare.com",
  },
}));

vi.mock("./logger", () => ({
  logger: mocks.logger,
}));

vi.mock("./outbox", () => ({
  publishOutboxEvent: mocks.publishOutboxEvent,
}));

const { finalizeCheckoutPayment } = await import("./orders");

const checkoutSession = {
  addressId: 11,
  customerId: 22,
  id: 33,
  status: "pending_payment",
  stripePaymentIntentId: "pi_combo",
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.dbQueryCheckoutSession.mockResolvedValue(checkoutSession);
  mocks.dbQueryQuoteRequest.mockResolvedValue(null);
  mocks.dbQueryCustomer.mockResolvedValue({
    email: "arthur@camelot.test",
    firstName: "Arthur",
    id: 22,
    lastName: "Pendragon",
    phone: "555-0100",
  });
  mocks.dbQueryAddress.mockResolvedValue({
    city: "Avalon",
    country: "USA",
    formattedAddress: "123 Castle Way, Avalon, CA 90210, USA",
    id: 11,
    state: "CA",
    street: "123 Castle Way",
    zip: "90210",
  });
  mocks.dbQueryCheckoutItems.mockResolvedValue([
    {
      label: "Lawn Care",
      scheduledEndAt: new Date("2026-09-01T16:00:00.000Z"),
      scheduledStartAt: new Date("2026-09-01T14:00:00.000Z"),
    },
  ]);
  mocks.sendEmail.mockImplementation(() => Promise.resolve());
  mocks.txQueryCheckoutItems.mockResolvedValue([
    {
      basePriceCents: 30_000,
      itemKind: "lawncare",
      metadataJson: {
        comboServiceTypes: ["lawncare", "laundry", "window_washing"],
        pricingTier: "small",
        serviceType: "combo",
      },
      scheduledEndAt: new Date("2026-09-01T16:00:00.000Z"),
      scheduledStartAt: new Date("2026-09-01T14:00:00.000Z"),
      timingType: "scheduled",
      tipAmountCents: 0,
      totalPriceCents: 30_000,
    },
  ]);
  mocks.txOrdersFindMany.mockResolvedValue([]);
  mocks.txSelectMediaAssets.mockResolvedValue([]);
  mocks.txSelectOrderMediaLinks.mockResolvedValue([]);
  mocks.orderMediaInsert.mockImplementation(() => Promise.resolve());
  mocks.orderInsertValues.length = 0;
  mocks.orderItemInsertValues.length = 0;
  mocks.txUpdate.mockReturnValue({
    set: vi.fn(() => ({ where: vi.fn(() => Promise.resolve()) })),
  });
  let orderId = 0;
  mocks.orderInsertReturning.mockImplementation(() => {
    orderId += 1;
    return [
      {
        id: orderId,
        serviceType: ["lawncare", "laundry", "window_washing"][orderId - 1],
      },
    ];
  });
  mocks.txInsert.mockImplementation((table: unknown) => ({
    values: vi.fn((values: Record<string, unknown>) => {
      if (table === mocks.orders) {
        mocks.orderInsertValues.push(values);
        return { returning: mocks.orderInsertReturning };
      }
      if (table === mocks.orderItems) {
        mocks.orderItemInsertValues.push(values);
        return Promise.resolve();
      }
      if (table === mocks.orderMediaLinks) {
        return { onConflictDoNothing: () => mocks.orderMediaInsert(values) };
      }
      return Promise.resolve();
    }),
  }));
  const transaction = {
    execute: mocks.execute,
    insert: mocks.txInsert,
    query: {
      checkoutItems: { findMany: mocks.txQueryCheckoutItems },
      orders: { findMany: mocks.txOrdersFindMany },
    },
    select: vi.fn(() => ({
      from: (table: unknown) => ({
        where: () =>
          table === mocks.mediaAssets
            ? mocks.txSelectMediaAssets()
            : mocks.txSelectOrderMediaLinks(),
      }),
    })),
    update: mocks.txUpdate,
  };
  mocks.dbTransaction.mockImplementation((transactionCallback) =>
    Reflect.apply(transactionCallback, undefined, [transaction])
  );
});

describe("finalizeCheckoutPayment", () => {
  it("materializes combo checkout items into service orders", async () => {
    const result = await finalizeCheckoutPayment({
      checkoutSessionId: checkoutSession.id,
      stripePaymentIntentId: "pi_combo",
    });

    expect(result.createdOrderIds).toEqual([1, 2, 3]);
    expect(mocks.dispatchOrder).toHaveBeenCalledTimes(3);
    expect(mocks.dispatchOrder).toHaveBeenCalledWith({
      orderId: 1,
      sequence: 1,
    });
    expect(mocks.dispatchOrder).toHaveBeenCalledWith({
      orderId: 2,
      sequence: 1,
    });
    expect(mocks.dispatchOrder).toHaveBeenCalledWith({
      orderId: 3,
      sequence: 1,
    });
    expect(mocks.publishOutboxEvent).toHaveBeenCalledWith({
      eventName: "checkout_confirmed",
      payload: {
        checkoutSessionId: checkoutSession.id,
        customerId: checkoutSession.customerId,
        orderId: 1,
      },
    });
    expect(mocks.publishOutboxEvent).toHaveBeenCalledWith({
      eventKey: "customer-welcome:22",
      eventName: "customer_welcome",
      payload: {
        checkoutSessionId: checkoutSession.id,
        customerId: checkoutSession.customerId,
        orderId: 1,
      },
    });
    expect(mocks.sendEmail).toHaveBeenCalledTimes(2);
  });

  it("includes technology fee lines in the order total so paid plus balance reconciles", async () => {
    mocks.dbQueryCheckoutSession.mockResolvedValue({
      ...checkoutSession,
      metadataJson: { paymentOption: "deposit_invoice" },
      totalCents: 33_400,
    });
    mocks.txQueryCheckoutItems.mockResolvedValue([
      {
        basePriceCents: 32_900,
        itemKind: "pressure_washing",
        metadataJson: { serviceType: "pressure_washing" },
        scheduledEndAt: new Date("2026-09-01T16:00:00.000Z"),
        scheduledStartAt: new Date("2026-09-01T14:00:00.000Z"),
        timingType: "scheduled",
        tipAmountCents: 0,
        totalPriceCents: 32_900,
      },
      {
        basePriceCents: 500,
        itemKind: "lawncare",
        metadataJson: { serviceType: "fee" },
        scheduledEndAt: null,
        scheduledStartAt: null,
        timingType: "asap",
        tipAmountCents: 0,
        totalPriceCents: 500,
      },
    ]);
    mocks.orderInsertReturning.mockReturnValue([
      { id: 9, serviceType: "pressure_washing" },
    ]);

    const result = await finalizeCheckoutPayment({
      checkoutSessionId: checkoutSession.id,
      stripePaymentIntentId: "pi_deposit",
    });

    expect(result.createdOrderIds).toEqual([9]);
    const inserted = mocks.orderInsertValues.at(-1);
    expect(inserted).toMatchObject({
      basePriceCents: 32_900,
      depositPaidCents: 7500,
      remainingBalanceCents: 25_900,
      tipAmountCents: 0,
      totalPriceCents: 33_400,
    });
    expect(mocks.orderItemInsertValues.at(-1)).toMatchObject({
      amountCents: 33_400,
    });
  });

  it("allocates standalone tips into order tip amounts and line items", async () => {
    mocks.dbQueryCheckoutSession.mockResolvedValue({
      ...checkoutSession,
      metadataJson: { paymentOption: "deposit_invoice" },
      totalCents: 32_000,
    });
    mocks.txQueryCheckoutItems.mockResolvedValue([
      {
        basePriceCents: 30_000,
        itemKind: "lawncare",
        metadataJson: { serviceType: "lawncare" },
        scheduledEndAt: new Date("2026-09-01T16:00:00.000Z"),
        scheduledStartAt: new Date("2026-09-01T14:00:00.000Z"),
        timingType: "scheduled",
        tipAmountCents: 0,
        totalPriceCents: 30_000,
      },
      {
        basePriceCents: 500,
        itemKind: "lawncare",
        metadataJson: { serviceType: "fee" },
        scheduledEndAt: null,
        scheduledStartAt: null,
        timingType: "asap",
        tipAmountCents: 0,
        totalPriceCents: 500,
      },
      {
        basePriceCents: 0,
        itemKind: "lawncare",
        metadataJson: { serviceType: "tip" },
        scheduledEndAt: null,
        scheduledStartAt: null,
        timingType: "asap",
        tipAmountCents: 1500,
        totalPriceCents: 1500,
      },
    ]);
    mocks.orderInsertReturning.mockReturnValue([
      { id: 10, serviceType: "lawncare" },
    ]);

    const result = await finalizeCheckoutPayment({
      checkoutSessionId: checkoutSession.id,
      stripePaymentIntentId: "pi_tip",
    });

    expect(result.createdOrderIds).toEqual([10]);
    expect(mocks.orderInsertValues.at(-1)).toMatchObject({
      depositPaidCents: 7500,
      remainingBalanceCents: 24_500,
      tipAmountCents: 1500,
      totalPriceCents: 32_000,
    });
    expect(mocks.orderItemInsertValues.at(-1)).toMatchObject({
      amountCents: 32_000,
    });
  });

  it("excludes home preorder lines from service order totals and deposit split", async () => {
    mocks.dbQueryCheckoutSession.mockResolvedValue({
      ...checkoutSession,
      metadataJson: { paymentOption: "deposit_invoice" },
      totalCents: 51_900,
    });
    mocks.txQueryCheckoutItems.mockResolvedValue([
      {
        basePriceCents: 30_000,
        itemKind: "lawncare",
        metadataJson: { serviceType: "lawncare" },
        scheduledEndAt: new Date("2026-09-01T16:00:00.000Z"),
        scheduledStartAt: new Date("2026-09-01T14:00:00.000Z"),
        timingType: "scheduled",
        tipAmountCents: 0,
        totalPriceCents: 30_000,
      },
      {
        basePriceCents: 19_900,
        itemKind: "home_preorder",
        metadataJson: { serviceType: "home_preorder" },
        scheduledEndAt: null,
        scheduledStartAt: null,
        timingType: "asap",
        tipAmountCents: 0,
        totalPriceCents: 19_900,
      },
      {
        basePriceCents: 500,
        itemKind: "lawncare",
        metadataJson: { serviceType: "fee" },
        scheduledEndAt: null,
        scheduledStartAt: null,
        timingType: "asap",
        tipAmountCents: 0,
        totalPriceCents: 500,
      },
      {
        basePriceCents: 0,
        itemKind: "lawncare",
        metadataJson: { serviceType: "tip" },
        scheduledEndAt: null,
        scheduledStartAt: null,
        timingType: "asap",
        tipAmountCents: 1500,
        totalPriceCents: 1500,
      },
    ]);
    mocks.orderInsertReturning.mockReturnValue([
      { id: 12, serviceType: "lawncare" },
    ]);

    const result = await finalizeCheckoutPayment({
      checkoutSessionId: checkoutSession.id,
      stripePaymentIntentId: "pi_preorder",
    });

    expect(result.createdOrderIds).toEqual([12]);
    const inserted = mocks.orderInsertValues.at(-1);
    expect(inserted).toMatchObject({
      depositPaidCents: 7500,
      remainingBalanceCents: 24_500,
      tipAmountCents: 1500,
      totalPriceCents: 32_000,
    });
    expect(
      Number(inserted?.depositPaidCents) +
        Number(inserted?.remainingBalanceCents)
    ).toBe(inserted?.totalPriceCents);
    expect(mocks.orderItemInsertValues.at(-1)).toMatchObject({
      amountCents: 32_000,
    });
    expect(mocks.renderBookingReceivedEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        depositCents: 7500,
        remainingBalanceCents: 24_500,
        totalCents: 32_000,
      })
    );
    expect(mocks.renderAdminBookingAlertEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        amountDueCents: 7500,
        remainingBalanceCents: 24_500,
      })
    );
  });

  it("re-publishes the welcome event on retry when orders already exist", async () => {
    mocks.txOrdersFindMany.mockResolvedValue([{ id: 7 }]);

    const result = await finalizeCheckoutPayment({
      checkoutSessionId: checkoutSession.id,
      stripePaymentIntentId: "pi_combo",
    });

    expect(result.createdOrderIds).toEqual([7]);
    expect(mocks.publishOutboxEvent).toHaveBeenCalledWith({
      eventName: "checkout_confirmed",
      payload: {
        checkoutSessionId: checkoutSession.id,
        customerId: checkoutSession.customerId,
        orderId: 7,
      },
    });
    expect(mocks.publishOutboxEvent).toHaveBeenCalledWith({
      eventKey: "customer-welcome:22",
      eventName: "customer_welcome",
      payload: {
        checkoutSessionId: checkoutSession.id,
        customerId: checkoutSession.customerId,
        orderId: 7,
      },
    });
  });

  it("materializes recurring service units for the first billing period", async () => {
    mocks.txQueryCheckoutItems.mockResolvedValue([
      {
        basePriceCents: 20_000,
        itemKind: "laundry",
        metadataJson: {
          serviceType: "laundry",
          serviceUnits: [{ serviceType: "laundry", spacingDays: 7, units: 4 }],
        },
        scheduledEndAt: new Date("2026-09-01T16:00:00.000Z"),
        scheduledStartAt: new Date("2026-09-01T14:00:00.000Z"),
        timingType: "scheduled",
        tipAmountCents: 0,
        totalPriceCents: 20_000,
      },
    ]);
    let orderId = 0;
    mocks.orderInsertReturning.mockImplementation(() => {
      orderId += 1;
      return [{ id: orderId, serviceType: "laundry" }];
    });

    const result = await finalizeCheckoutPayment({
      checkoutSessionId: checkoutSession.id,
      stripePaymentIntentId: "pi_subscription",
    });

    expect(result.createdOrderIds).toEqual([1, 2, 3, 4]);
    expect(mocks.dispatchOrder).toHaveBeenCalledTimes(4);
  });

  it("links only intake media uploaded for this checkout's quote and skips foreign or already-linked assets", async () => {
    mocks.dbQueryCheckoutSession.mockResolvedValue({
      ...checkoutSession,
      metadataJson: {
        contact: { email: "Arthur@Camelot.test" },
        paymentOption: "deposit_invoice",
        quoteTrackingId: "quote-abc",
      },
      totalCents: 12_500,
    });
    mocks.dbQueryQuoteRequest.mockResolvedValue({
      accessTokenHash: "quote-token-hash",
      checkoutSessionId: 33,
      contactEmail: "arthur@camelot.test",
    });
    mocks.dbQueryCustomer.mockResolvedValue({
      email: "arthur@camelot.test",
      firstName: "Arthur",
      id: 22,
      lastName: "Pendragon",
      phone: "555-0100",
      userId: "user_customer_1",
    });
    mocks.txQueryCheckoutItems.mockResolvedValue([
      {
        basePriceCents: 12_000,
        itemKind: "pressure_washing",
        metadataJson: {
          pressureWashing: {
            drivewayPreset: "one-car",
            photoMediaIds: [101, 102, 103, 104, 105],
            photoPaths: [
              "callcastlecare-media/quote-quote-abc/pressure_washing_intake/owned-a.jpg",
              "callcastlecare-media/quote-quote-other/pressure_washing_intake/foreign-b.jpg",
              "callcastlecare-media/quote-quote-abc/pressure_washing_intake/linked-c.jpg",
              "callcastlecare-media/quote-quote-abc/pressure_washing_intake/wrong-type-d.jpg",
              "callcastlecare-media/quote-quote-abc/pressure_washing_intake/guest-owned-e.jpg",
            ],
            scope: "driveway",
          },
          serviceType: "pressure_washing",
        },
        scheduledEndAt: new Date("2026-09-01T16:00:00.000Z"),
        scheduledStartAt: new Date("2026-09-01T14:00:00.000Z"),
        timingType: "asap",
        tipAmountCents: 0,
        totalPriceCents: 12_000,
      },
    ]);
    mocks.orderInsertReturning.mockReturnValue([
      { id: 1, serviceType: "pressure_washing" },
    ]);
    mocks.txSelectMediaAssets.mockResolvedValue([
      {
        id: 101,
        mediaType: "pressure_washing_intake",
        metadataJson: {
          trackingId: "quote-abc",
          uploadedByUserId: "user_customer_1",
        },
        storagePath:
          "callcastlecare-media/quote-quote-abc/pressure_washing_intake/owned-a.jpg",
      },
      {
        id: 102,
        mediaType: "pressure_washing_intake",
        metadataJson: {
          trackingId: "quote-other",
          uploadedByUserId: "user_other",
        },
        storagePath:
          "callcastlecare-media/quote-quote-other/pressure_washing_intake/foreign-b.jpg",
      },
      {
        id: 103,
        mediaType: "pressure_washing_intake",
        metadataJson: {
          trackingId: "quote-abc",
          uploadedByUserId: "user_customer_1",
        },
        storagePath:
          "callcastlecare-media/quote-quote-abc/pressure_washing_intake/linked-c.jpg",
      },
      {
        id: 104,
        mediaType: "service_before",
        metadataJson: {
          trackingId: "quote-abc",
          uploadedByUserId: "user_customer_1",
        },
        storagePath:
          "callcastlecare-media/quote-quote-abc/pressure_washing_intake/wrong-type-d.jpg",
      },
      {
        id: 105,
        mediaType: "pressure_washing_intake",
        metadataJson: {
          trackingId: "quote-abc",
          uploadedByUserId: null,
        },
        storagePath:
          "callcastlecare-media/quote-quote-abc/pressure_washing_intake/guest-owned-e.jpg",
      },
    ]);
    mocks.txSelectOrderMediaLinks.mockResolvedValue([{ mediaAssetId: 103 }]);

    const result = await finalizeCheckoutPayment({
      checkoutSessionId: checkoutSession.id,
      stripePaymentIntentId: "pi_pw",
    });

    expect(result.createdOrderIds).toEqual([1]);
    expect(mocks.orderInsertValues[0]).toMatchObject({
      paymentOption: "deposit_invoice",
      serviceDetailsJson: expect.objectContaining({
        photoMediaIds: [101, 105],
        photoPaths: [
          "callcastlecare-media/quote-quote-abc/pressure_washing_intake/owned-a.jpg",
          "callcastlecare-media/quote-quote-abc/pressure_washing_intake/guest-owned-e.jpg",
        ],
      }),
    });
    expect(mocks.orderMediaInsert).toHaveBeenCalledTimes(1);
    expect(mocks.orderMediaInsert).toHaveBeenCalledWith([
      { mediaAssetId: 101, orderId: 1 },
      { mediaAssetId: 105, orderId: 1 },
    ]);
  });

  it("rejects cross-customer intake media and clears unverified photo references", async () => {
    mocks.dbQueryCheckoutSession.mockResolvedValue({
      ...checkoutSession,
      metadataJson: {
        contact: { email: "arthur@camelot.test" },
        paymentOption: "deposit_invoice",
        quoteTrackingId: "quote-abc",
      },
      totalCents: 12_500,
    });
    mocks.dbQueryQuoteRequest.mockResolvedValue({
      accessTokenHash: "quote-token-hash",
      checkoutSessionId: 33,
      contactEmail: "arthur@camelot.test",
    });
    mocks.dbQueryCustomer.mockResolvedValue({
      email: "arthur@camelot.test",
      firstName: "Arthur",
      id: 22,
      lastName: "Pendragon",
      phone: "555-0100",
      userId: "user_customer_1",
    });
    mocks.txQueryCheckoutItems.mockResolvedValue([
      {
        basePriceCents: 12_000,
        itemKind: "pressure_washing",
        metadataJson: {
          pressureWashing: {
            drivewayPreset: "one-car",
            photoMediaIds: [201],
            photoPaths: [
              "callcastlecare-media/quote-quote-abc/pressure_washing_intake/foreign.jpg",
            ],
            scope: "driveway",
          },
          serviceType: "pressure_washing",
        },
        scheduledEndAt: new Date("2026-09-01T16:00:00.000Z"),
        scheduledStartAt: new Date("2026-09-01T14:00:00.000Z"),
        timingType: "asap",
        tipAmountCents: 0,
        totalPriceCents: 12_000,
      },
    ]);
    mocks.orderInsertReturning.mockReturnValue([
      { id: 1, serviceType: "pressure_washing" },
    ]);
    mocks.txSelectMediaAssets.mockResolvedValue([
      {
        id: 201,
        mediaType: "pressure_washing_intake",
        metadataJson: {
          trackingId: "quote-abc",
          uploadedByUserId: "user_other",
        },
        storagePath:
          "callcastlecare-media/quote-quote-abc/pressure_washing_intake/foreign.jpg",
      },
    ]);

    const result = await finalizeCheckoutPayment({
      checkoutSessionId: checkoutSession.id,
      stripePaymentIntentId: "pi_pw",
    });

    expect(result.createdOrderIds).toEqual([1]);
    expect(mocks.orderInsertValues[0]).toMatchObject({
      serviceDetailsJson: expect.objectContaining({
        photoMediaIds: [],
        photoPaths: [],
      }),
    });
    expect(mocks.orderMediaInsert).not.toHaveBeenCalled();
  });

  it("rejects guest-uploaded intake media when the quote is not bound to this checkout contact", async () => {
    mocks.dbQueryCheckoutSession.mockResolvedValue({
      ...checkoutSession,
      metadataJson: {
        contact: { email: "arthur@camelot.test" },
        paymentOption: "deposit_invoice",
        quoteTrackingId: "quote-victim",
      },
      totalCents: 12_500,
    });
    mocks.dbQueryCustomer.mockResolvedValue({
      email: "arthur@camelot.test",
      firstName: "Arthur",
      id: 22,
      lastName: "Pendragon",
      phone: "555-0100",
      userId: null,
    });
    mocks.dbQueryQuoteRequest.mockResolvedValue({
      accessTokenHash: "quote-token-hash",
      checkoutSessionId: 999,
      contactEmail: "arthur@camelot.test",
    });
    mocks.txQueryCheckoutItems.mockResolvedValue([
      {
        basePriceCents: 12_000,
        itemKind: "pressure_washing",
        metadataJson: {
          pressureWashing: {
            drivewayPreset: "one-car",
            photoMediaIds: [301],
            photoPaths: [
              "callcastlecare-media/quote-quote-victim/pressure_washing_intake/victim.jpg",
            ],
            scope: "driveway",
          },
          serviceType: "pressure_washing",
        },
        scheduledEndAt: new Date("2026-09-01T16:00:00.000Z"),
        scheduledStartAt: new Date("2026-09-01T14:00:00.000Z"),
        timingType: "asap",
        tipAmountCents: 0,
        totalPriceCents: 12_000,
      },
    ]);
    mocks.orderInsertReturning.mockReturnValue([
      { id: 1, serviceType: "pressure_washing" },
    ]);
    mocks.txSelectMediaAssets.mockResolvedValue([
      {
        id: 301,
        mediaType: "pressure_washing_intake",
        metadataJson: {
          trackingId: "quote-victim",
          uploadedByUserId: null,
        },
        storagePath:
          "callcastlecare-media/quote-quote-victim/pressure_washing_intake/victim.jpg",
      },
    ]);

    const result = await finalizeCheckoutPayment({
      checkoutSessionId: checkoutSession.id,
      stripePaymentIntentId: "pi_pw_guest",
    });

    expect(result.createdOrderIds).toEqual([1]);
    expect(mocks.orderInsertValues[0]).toMatchObject({
      serviceDetailsJson: expect.objectContaining({
        photoMediaIds: [],
        photoPaths: [],
      }),
    });
    expect(mocks.orderMediaInsert).not.toHaveBeenCalled();
  });
});
