import { beforeEach, describe, expect, it, vi } from "vitest";

import { STRIPE_CHECKOUT_CONFIGURATION_ERROR_CODE } from "./stripe-errors";

const mocks = vi.hoisted(() => ({
  checkoutCreate: vi.fn(),
  constructEvent: vi.fn(),
  env: {
    NODE_ENV: "test",
    STRIPE_PUBLISHABLE_KEY: undefined as string | undefined,
    STRIPE_SECRET_KEY: undefined as string | undefined,
    STRIPE_WEBHOOK_SECRET: "whsec_test",
  },
  invoiceCreate: vi.fn(),
  invoiceFinalize: vi.fn(),
  invoiceItemCreate: vi.fn(),
  invoiceRetrieve: vi.fn(),
  invoiceSend: vi.fn(),
  invoiceVoid: vi.fn(),
}));

vi.mock("@callcastlecare/env/server", () => ({
  env: mocks.env,
}));

vi.mock("stripe", () => ({
  default: vi.fn(
    class Stripe {
      checkout = {
        sessions: {
          create: mocks.checkoutCreate,
        },
      };
      invoiceItems = {
        create: mocks.invoiceItemCreate,
      };
      invoices = {
        create: mocks.invoiceCreate,
        finalizeInvoice: mocks.invoiceFinalize,
        retrieve: mocks.invoiceRetrieve,
        sendInvoice: mocks.invoiceSend,
        voidInvoice: mocks.invoiceVoid,
      };
      webhooks = {
        constructEvent: mocks.constructEvent,
      };
    }
  ),
}));

describe("createStripeCheckoutSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.env.NODE_ENV = "test";
    mocks.env.STRIPE_PUBLISHABLE_KEY = undefined;
    mocks.env.STRIPE_SECRET_KEY = undefined;
    mocks.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
    mocks.checkoutCreate.mockResolvedValue({
      id: "cs_test_123",
      url: "https://checkout.stripe.com/c/pay/cs_test_123",
    });
    mocks.constructEvent.mockReturnValue({
      data: {
        object: {
          id: "cs_test_123",
        },
      },
      id: "evt_test_123",
      type: "checkout.session.completed",
    });
    mocks.invoiceCreate.mockResolvedValue({
      hosted_invoice_url: null,
      id: "in_draft_42",
      status: "draft",
    });
    mocks.invoiceItemCreate.mockResolvedValue({ id: "ii_42" });
    mocks.invoiceFinalize.mockResolvedValue({
      hosted_invoice_url: "https://invoice.stripe.test/in_draft_42",
      id: "in_draft_42",
      status: "open",
    });
    mocks.invoiceSend.mockResolvedValue({
      hosted_invoice_url: "https://invoice.stripe.test/in_draft_42",
      id: "in_draft_42",
      status: "open",
    });
    mocks.invoiceRetrieve.mockResolvedValue({
      amount_due: 12_500,
      hosted_invoice_url: "https://invoice.stripe.test/in_draft_42",
      id: "in_draft_42",
      status: "draft",
      total: 12_500,
    });
    mocks.invoiceVoid.mockResolvedValue({
      id: "in_draft_42",
      status: "void",
    });
  });

  it("returns a mock checkout session when Stripe is intentionally unconfigured", async () => {
    const { createStripeCheckoutSession } = await import("./stripe-payments");

    const session = await createStripeCheckoutSession({
      amountDueCents: 5000,
      cancelUrl: "https://callcastlecare.com/book?checkout=cancelled",
      checkoutSessionId: 42,
      customerEmail: "customer@example.com",
      metadata: {
        checkoutSessionId: "42",
      },
      successUrl:
        "https://callcastlecare.com/checkout/success?session_id={CHECKOUT_SESSION_ID}",
    });

    expect(session.id).toMatch(/^cs_mock_42_/u);
    expect(session.url).toContain("/checkout/success?session_id=cs_mock_");
    expect(mocks.checkoutCreate).not.toHaveBeenCalled();
  });

  it("tags missing Stripe configuration as a definitive local failure", async () => {
    mocks.env.NODE_ENV = "production";
    const { createStripeCheckoutSession } = await import("./stripe-payments");
    await expect(
      createStripeCheckoutSession({
        amountDueCents: 5000,
        cancelUrl:
          "https://callcastlecare.com/dashboard/provider?checkout=cancelled",
        checkoutSessionId: 42,
        customerEmail: "provider@example.com",
        idempotencyKey: "provider-screening/v2/user_1/initial",
        metadata: { providerUserId: "user_1" },
        successUrl:
          "https://callcastlecare.com/checkout/success?session_id={CHECKOUT_SESSION_ID}",
      })
    ).rejects.toMatchObject({
      code: STRIPE_CHECKOUT_CONFIGURATION_ERROR_CODE,
      message: "Stripe client is unavailable.",
    });
    expect(mocks.checkoutCreate).not.toHaveBeenCalled();
  });

  it("tags mismatched Stripe key modes as a definitive local failure", async () => {
    mocks.env.STRIPE_SECRET_KEY = "sk_test_real_key";
    mocks.env.STRIPE_PUBLISHABLE_KEY = "pk_live_mismatched";
    const { createStripeCheckoutSession } = await import("./stripe-payments");
    await expect(
      createStripeCheckoutSession({
        amountDueCents: 5000,
        cancelUrl:
          "https://callcastlecare.com/dashboard/provider?checkout=cancelled",
        checkoutSessionId: 42,
        customerEmail: "provider@example.com",
        idempotencyKey: "provider-screening/v2/user_1/initial",
        metadata: { providerUserId: "user_1" },
        successUrl:
          "https://callcastlecare.com/checkout/success?session_id={CHECKOUT_SESSION_ID}",
      })
    ).rejects.toMatchObject({
      code: STRIPE_CHECKOUT_CONFIGURATION_ERROR_CODE,
    });
    expect(mocks.checkoutCreate).not.toHaveBeenCalled();
  });

  it("passes Stripe Checkout params with metadata", async () => {
    mocks.env.STRIPE_SECRET_KEY = "sk_test_real_key";
    const { createStripeCheckoutSession } = await import("./stripe-payments");

    const session = await createStripeCheckoutSession({
      amountDueCents: 5000,
      cancelUrl: "https://callcastlecare.com/book?checkout=cancelled",
      checkoutSessionId: 42,
      customerEmail: "customer@example.com",
      metadata: {
        checkoutSessionId: "42",
        paymentOption: "deposit_invoice",
      },
      successUrl:
        "https://callcastlecare.com/checkout/success?session_id={CHECKOUT_SESSION_ID}",
    });

    expect(session).toEqual({
      id: "cs_test_123",
      mode: "payment",
      subscriptionId: null,
      url: "https://checkout.stripe.com/c/pay/cs_test_123",
    });
    expect(mocks.checkoutCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        customer_email: "customer@example.com",
        metadata: {
          checkoutSessionId: "42",
          paymentOption: "deposit_invoice",
        },
        mode: "payment",
        payment_intent_data: {
          metadata: {
            checkoutSessionId: "42",
            paymentOption: "deposit_invoice",
          },
        },
        success_url:
          "https://callcastlecare.com/checkout/success?session_id={CHECKOUT_SESSION_ID}",
      }),
      expect.objectContaining({ idempotencyKey: expect.any(String) })
    );
  });

  it("keeps Checkout request parameters stable for idempotent retries", async () => {
    mocks.env.STRIPE_SECRET_KEY = "sk_test_real_key";
    const { createStripeCheckoutSession } = await import("./stripe-payments");
    const input = {
      amountDueCents: 5000,
      cancelUrl:
        "https://callcastlecare.com/dashboard/provider?checkout=cancelled",
      checkoutSessionId: 42,
      customerEmail: "provider@example.com",
      idempotencyKey: "provider-screening/v2/user_1/initial",
      metadata: {
        providerUserId: "user_1",
        type: "provider_express_onboarding",
      },
      successUrl:
        "https://callcastlecare.com/checkout/success?session_id={CHECKOUT_SESSION_ID}&type=provider&plan=express_screening",
    };

    await createStripeCheckoutSession(input);
    await createStripeCheckoutSession({ ...input, checkoutSessionId: 99 });

    const firstCall = mocks.checkoutCreate.mock.calls[0] as [
      Record<string, unknown>,
      { idempotencyKey?: string },
    ];
    const secondCall = mocks.checkoutCreate.mock.calls[1] as [
      Record<string, unknown>,
      { idempotencyKey?: string },
    ];
    expect(firstCall[0].integration_identifier).toBe("castlecare_checkout");
    expect(secondCall[0]).toEqual(firstCall[0]);
    expect(secondCall[1]).toEqual(firstCall[1]);
    expect(secondCall[1].idempotencyKey).toBe(
      "provider-screening/v2/user_1/initial"
    );
  });

  it("creates subscription-mode Checkout with synced recurring prices", async () => {
    mocks.env.STRIPE_SECRET_KEY = "sk_test_real_key";
    mocks.checkoutCreate.mockResolvedValue({
      id: "cs_subscription_123",
      subscription: "sub_123",
      url: "https://checkout.stripe.com/c/pay/cs_subscription_123",
    });
    const { createStripeCheckoutSession } = await import("./stripe-payments");

    const session = await createStripeCheckoutSession({
      amountDueCents: 25_000,
      cancelUrl: "https://callcastlecare.com/book?checkout=cancelled",
      checkoutSessionId: 43,
      customerEmail: "customer@example.com",
      lineItems: [
        {
          name: "Bi-Weekly Royal Duo",
          priceId: "price_duo_monthly",
        },
      ],
      metadata: {
        checkoutMode: "subscription",
        checkoutSessionId: "43",
      },
      mode: "subscription",
      stripeCustomerId: "cus_123",
      subscriptionMetadata: {
        checkoutSessionId: "43",
        planIds: "bi-weekly-royal-duo-small",
      },
      successUrl:
        "https://callcastlecare.com/checkout/success?session_id={CHECKOUT_SESSION_ID}",
    });

    expect(session).toEqual({
      id: "cs_subscription_123",
      mode: "subscription",
      subscriptionId: "sub_123",
      url: "https://checkout.stripe.com/c/pay/cs_subscription_123",
    });
    expect(mocks.checkoutCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        customer: "cus_123",
        line_items: [{ price: "price_duo_monthly", quantity: 1 }],
        mode: "subscription",
        subscription_data: {
          metadata: {
            checkoutSessionId: "43",
            planIds: "bi-weekly-royal-duo-small",
          },
        },
      }),
      expect.objectContaining({ idempotencyKey: expect.any(String) })
    );
  });

  it("uses the configured Stripe webhook secret when parsing checkout webhooks", async () => {
    mocks.env.STRIPE_SECRET_KEY = "sk_test_real_key";
    const { parseStripeWebhookEvent } = await import("./stripe-payments");

    const event = parseStripeWebhookEvent({
      rawBody: '{"id":"evt_test_123"}',
      signatureHeader: "t=1,v1=test",
    });

    expect(event?.id).toBe("evt_test_123");
    expect(mocks.constructEvent).toHaveBeenCalledWith(
      '{"id":"evt_test_123"}',
      "t=1,v1=test",
      "whsec_test"
    );
  });
});

describe("order balance invoices", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.env.NODE_ENV = "test";
    mocks.env.STRIPE_SECRET_KEY = "sk_test_real_key";
    mocks.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
    mocks.invoiceCreate.mockResolvedValue({
      hosted_invoice_url: null,
      id: "in_draft_42",
      status: "draft",
    });
    mocks.invoiceItemCreate.mockResolvedValue({ id: "ii_42" });
    mocks.invoiceRetrieve.mockResolvedValue({
      amount_due: 12_500,
      hosted_invoice_url: "https://invoice.stripe.test/in_draft_42",
      id: "in_draft_42",
      status: "draft",
      total: 12_500,
    });
    mocks.invoiceFinalize.mockResolvedValue({
      hosted_invoice_url: "https://invoice.stripe.test/in_draft_42",
      id: "in_draft_42",
      status: "open",
    });
    mocks.invoiceSend.mockResolvedValue({
      hosted_invoice_url: "https://invoice.stripe.test/in_draft_42",
      id: "in_draft_42",
      status: "open",
    });
    mocks.invoiceVoid.mockResolvedValue({ id: "in_draft_42", status: "void" });
  });

  it("creates the draft first with pending items excluded and attaches the item to it", async () => {
    const { createAndSendOrderBalanceInvoice } =
      await import("./stripe-payments");

    const invoice = await createAndSendOrderBalanceInvoice({
      amountCents: 12_500,
      description: "CastleCare remaining balance for Order #42",
      metadata: { customerId: "7" },
      orderId: 42,
      stripeCustomerId: "cus_7",
    });

    expect(invoice).toEqual({
      hostedInvoiceUrl: "https://invoice.stripe.test/in_draft_42",
      id: "in_draft_42",
    });
    expect(mocks.invoiceCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        auto_advance: false,
        collection_method: "send_invoice",
        customer: "cus_7",
        metadata: {
          customerId: "7",
          orderId: "42",
          type: "order_remaining_balance",
        },
        pending_invoice_items_behavior: "exclude",
      }),
      expect.objectContaining({ idempotencyKey: expect.any(String) })
    );
    expect(mocks.invoiceItemCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        amount: 12_500,
        customer: "cus_7",
        invoice: "in_draft_42",
      }),
      expect.objectContaining({ idempotencyKey: expect.any(String) })
    );
    expect(mocks.invoiceCreate.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.invoiceItemCreate.mock.invocationCallOrder[0] ?? 0
    );
    expect(mocks.invoiceItemCreate.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.invoiceFinalize.mock.invocationCallOrder[0] ?? 0
    );
    expect(mocks.invoiceFinalize).toHaveBeenCalledWith(
      "in_draft_42",
      {},
      expect.objectContaining({ idempotencyKey: expect.any(String) })
    );
    expect(mocks.invoiceSend).toHaveBeenCalledWith(
      "in_draft_42",
      {},
      expect.objectContaining({ idempotencyKey: expect.any(String) })
    );
  });

  it("skips finalize on retry when the draft is already open, then sends the same invoice", async () => {
    mocks.invoiceRetrieve.mockResolvedValue({
      amount_due: 12_500,
      hosted_invoice_url: "https://invoice.stripe.test/in_draft_42",
      id: "in_draft_42",
      status: "open",
      total: 12_500,
    });
    const { createAndSendOrderBalanceInvoice } =
      await import("./stripe-payments");

    const invoice = await createAndSendOrderBalanceInvoice({
      amountCents: 12_500,
      description: "CastleCare remaining balance for Order #42",
      idempotencyScope: "in_previous",
      metadata: { customerId: "7" },
      orderId: 42,
      stripeCustomerId: "cus_7",
    });

    expect(invoice.id).toBe("in_draft_42");
    expect(mocks.invoiceFinalize).not.toHaveBeenCalled();
    expect(mocks.invoiceSend).toHaveBeenCalledWith(
      "in_draft_42",
      {},
      expect.anything()
    );
    expect(mocks.invoiceCreate).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        idempotencyKey: expect.stringContaining("in_previous"),
      })
    );
  });

  it("retrieves invoice status and amount, returning null when missing", async () => {
    const { retrieveStripeBalanceInvoice } = await import("./stripe-payments");

    const openInvoice = await retrieveStripeBalanceInvoice("in_42");
    expect(openInvoice).toEqual({
      amountDueCents: 12_500,
      hostedInvoiceUrl: "https://invoice.stripe.test/in_draft_42",
      id: "in_draft_42",
      status: "draft",
    });

    mocks.invoiceRetrieve.mockRejectedValue(
      Object.assign(new Error("No such invoice"), {
        code: "resource_missing",
        statusCode: 404,
      })
    );
    await expect(
      retrieveStripeBalanceInvoice("in_missing")
    ).resolves.toBeNull();
  });

  it("resends and voids an existing invoice without creating another charge", async () => {
    const { resendStripeBalanceInvoice, voidStripeBalanceInvoice } =
      await import("./stripe-payments");

    const resent = await resendStripeBalanceInvoice({
      amountDueCents: 12_500,
      hostedInvoiceUrl: "https://invoice.stripe.test/in_draft_42",
      id: "in_draft_42",
      status: "open",
    });
    expect(resent).toEqual({
      hostedInvoiceUrl: "https://invoice.stripe.test/in_draft_42",
      id: "in_draft_42",
    });
    expect(mocks.invoiceSend).toHaveBeenCalledWith("in_draft_42", {});
    expect(mocks.invoiceCreate).not.toHaveBeenCalled();
    expect(mocks.invoiceItemCreate).not.toHaveBeenCalled();

    await voidStripeBalanceInvoice("in_draft_42");
    expect(mocks.invoiceVoid).toHaveBeenCalledWith("in_draft_42");
    expect(mocks.invoiceCreate).not.toHaveBeenCalled();
  });

  it("finalizes and sends a reused draft invoice without creating a new draft", async () => {
    const { resendStripeBalanceInvoice } = await import("./stripe-payments");

    await resendStripeBalanceInvoice({
      amountDueCents: 12_500,
      hostedInvoiceUrl: null,
      id: "in_draft_42",
      status: "draft",
    });

    expect(mocks.invoiceFinalize).toHaveBeenCalledWith(
      "in_draft_42",
      {},
      expect.objectContaining({ idempotencyKey: expect.any(String) })
    );
    expect(mocks.invoiceSend).toHaveBeenCalledWith("in_draft_42", {});
    expect(mocks.invoiceCreate).not.toHaveBeenCalled();
    expect(mocks.invoiceItemCreate).not.toHaveBeenCalled();
  });
});
