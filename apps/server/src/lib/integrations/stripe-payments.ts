import { db, eq } from "@callcastlecare/db";
import { user as authUsers } from "@callcastlecare/db/schema/index";
import type Stripe from "stripe";

import { logger } from "../logger";
import {
  getStripeClient,
  getStripeMode,
  getStripeRequestOptions,
  getStripeWebhookSecret,
  isStripeMockMode,
} from "./stripe-client";
import type { StripeWebhookEndpointKind } from "./stripe-client";
import { createStripeCheckoutConfigurationError } from "./stripe-errors";

export interface StripePaymentIntent {
  clientSecret: string;
  id: string;
}

export interface CastleCareCheckoutLineItem {
  amountCents?: number;
  currency?: string;
  description?: string;
  name: string;
  priceId?: string;
  quantity?: number;
}

export interface CastleCareCheckoutSession {
  id: string;
  mode: "payment" | "subscription";
  subscriptionId?: string | null;
  url: string;
}

// Every Checkout Session may share one integration identifier. Unlike the
// previous random suffix, this keeps idempotent retries byte-for-byte equal.
const STRIPE_CHECKOUT_INTEGRATION_IDENTIFIER = "castlecare_checkout";

export interface StripeWebhookEvent {
  data: {
    object: Record<string, unknown>;
  };
  id: string;
  type: string;
}

const createMockPaymentIntent = (amountCents: number): StripePaymentIntent => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Stripe is not configured for production payments.");
  }

  const random = crypto.randomUUID();
  return {
    clientSecret: `mock_pi_client_secret_${random}`,
    id: `mock_pi_${amountCents}_${random}`,
  };
};

const getStripeLineItems = (
  input: CastleCareCheckoutLineItem[] | undefined,
  fallbackAmountCents: number,
  fallbackCurrency: string
): Stripe.Checkout.SessionCreateParams.LineItem[] => {
  const items = input ?? [
    {
      amountCents: fallbackAmountCents,
      currency: fallbackCurrency,
      description: "Secure payment for your CastleCare booking.",
      name: "CastleCare reservation",
    },
  ];

  return items.map((item) => ({
    ...(item.priceId
      ? { price: item.priceId }
      : {
          price_data: {
            currency: item.currency ?? fallbackCurrency,
            product_data: {
              description: item.description,
              name: item.name,
            },
            unit_amount: item.amountCents ?? 0,
          },
        }),
    quantity: item.quantity ?? 1,
  }));
};

export const getOrCreateStripeCustomer = async (input: {
  email: string;
  name: string;
  userId: string;
}) => {
  if (isStripeMockMode()) {
    return null;
  }

  const stripeClient = getStripeClient();
  if (!stripeClient) {
    throw new Error("Stripe client is unavailable.");
  }

  const existingUser = await db.query.user.findFirst({
    columns: { stripeCustomerId: true },
    where: eq(authUsers.id, input.userId),
  });
  if (existingUser?.stripeCustomerId) {
    const stripeCustomer = await stripeClient.customers
      .retrieve(existingUser.stripeCustomerId)
      .catch(() => null);
    if (
      stripeCustomer &&
      !("deleted" in stripeCustomer) &&
      stripeCustomer.livemode === (getStripeMode() === "live")
    ) {
      return existingUser.stripeCustomerId;
    }
  }

  const customer = await stripeClient.customers.create(
    {
      email: input.email,
      metadata: {
        castlecareUserId: input.userId,
      },
      name: input.name,
    },
    getStripeRequestOptions("customer", input.userId)
  );

  await db
    .update(authUsers)
    .set({
      stripeCustomerId: customer.id,
      updatedAt: new Date(),
    })
    .where(eq(authUsers.id, input.userId));

  return customer.id;
};

export const retrieveStripeCheckoutSession = (checkoutSessionId: string) => {
  const stripeClient = getStripeClient();
  if (!stripeClient) {
    return null;
  }
  return stripeClient.checkout.sessions.retrieve(checkoutSessionId);
};

export const retrieveStripeSubscription = (subscriptionId: string) => {
  const stripeClient = getStripeClient();
  if (!stripeClient) {
    return null;
  }
  return stripeClient.subscriptions.retrieve(subscriptionId);
};

export const createStripePaymentIntent = async (input: {
  amountCents: number;
  currency?: string;
  metadata?: Record<string, string>;
}): Promise<StripePaymentIntent> => {
  if (isStripeMockMode()) {
    return createMockPaymentIntent(input.amountCents);
  }

  const stripeClient = getStripeClient();
  if (!stripeClient) {
    throw new Error("Stripe client is unavailable.");
  }

  try {
    const paymentIntent = await stripeClient.paymentIntents.create(
      {
        amount: input.amountCents,
        automatic_payment_methods: {
          enabled: true,
        },
        currency: input.currency ?? "usd",
        metadata: input.metadata,
      },
      getStripeRequestOptions(
        "payment-intent",
        input.metadata?.checkoutSessionId ?? "unknown"
      )
    );

    if (!paymentIntent.client_secret) {
      throw new Error("Stripe did not return a client secret.");
    }

    return {
      clientSecret: paymentIntent.client_secret,
      id: paymentIntent.id,
    };
  } catch (error) {
    logger.error(
      {
        amountCents: input.amountCents,
        error,
      },
      "stripe_payment_intent:create_failed"
    );
    throw error;
  }
};

export const createStripeCheckoutSession = async (input: {
  amountDueCents: number;
  cancelUrl: string;
  checkoutSessionId: number;
  currency?: string;
  customerEmail: string;
  expiresAt?: Date;
  idempotencyKey?: string;
  lineItems?: CastleCareCheckoutLineItem[];
  metadata: Record<string, string>;
  mode?: "payment" | "subscription";
  setupFutureUsage?: "off_session";
  stripeCustomerId?: string | null;
  subscriptionMetadata?: Record<string, string>;
  successUrl: string;
}): Promise<CastleCareCheckoutSession> => {
  const mode = input.mode ?? "payment";

  if (isStripeMockMode()) {
    const random = crypto.randomUUID();
    return {
      id: `cs_mock_${input.checkoutSessionId}_${random}`,
      mode,
      subscriptionId: mode === "subscription" ? `sub_mock_${random}` : null,
      url: `${input.successUrl.replace("{CHECKOUT_SESSION_ID}", `cs_mock_${random}`)}`,
    };
  }

  let stripeClient: ReturnType<typeof getStripeClient>;
  try {
    stripeClient = getStripeClient();
  } catch (error) {
    throw createStripeCheckoutConfigurationError(
      error instanceof Error ? error.message : "Stripe client is unavailable."
    );
  }
  if (!stripeClient) {
    throw createStripeCheckoutConfigurationError(
      "Stripe client is unavailable."
    );
  }

  const currency = input.currency ?? "usd";
  const checkoutParams: Stripe.Checkout.SessionCreateParams = {
    cancel_url: input.cancelUrl,
    ...(input.expiresAt
      ? { expires_at: Math.floor(input.expiresAt.getTime() / 1000) }
      : {}),
    ...(input.stripeCustomerId
      ? { customer: input.stripeCustomerId }
      : { customer_email: input.customerEmail }),
    // Stripe rejects an idempotency-key replay when any request parameter
    // changes. Keep this value deterministic so retries with the same key
    // return the original session instead of failing with idempotency_error.
    integration_identifier: STRIPE_CHECKOUT_INTEGRATION_IDENTIFIER,
    line_items: getStripeLineItems(
      input.lineItems,
      input.amountDueCents,
      currency
    ),
    metadata: input.metadata,
    mode,
    ...(mode === "payment"
      ? {
          payment_intent_data: {
            metadata: input.metadata,
            ...(input.setupFutureUsage
              ? { setup_future_usage: input.setupFutureUsage }
              : {}),
          },
        }
      : {
          subscription_data: {
            metadata: input.subscriptionMetadata ?? input.metadata,
          },
        }),
    success_url: input.successUrl,
  };

  const session = await stripeClient.checkout.sessions.create(
    checkoutParams,
    input.idempotencyKey
      ? { idempotencyKey: input.idempotencyKey }
      : getStripeRequestOptions(
          "checkout-session",
          String(input.checkoutSessionId)
        )
  );

  if (!session.url) {
    throw new Error("Stripe did not return a Checkout URL.");
  }

  return {
    id: session.id,
    mode,
    subscriptionId:
      typeof session.subscription === "string" ? session.subscription : null,
    url: session.url,
  };
};

export interface CastleCareBalanceInvoice {
  hostedInvoiceUrl: string | null;
  id: string;
}

export type StripeBalanceInvoiceStatus =
  | "draft"
  | "open"
  | "paid"
  | "uncollectible"
  | "void"
  | "unknown";

export interface StripeBalanceInvoiceSummary {
  amountDueCents: number;
  hostedInvoiceUrl: string | null;
  id: string;
  status: StripeBalanceInvoiceStatus;
}

interface MockBalanceInvoice extends StripeBalanceInvoiceSummary {
  status: "draft" | "open" | "paid" | "uncollectible" | "void";
}

// Mock mode only (development/tests). Keeps enough state for the admin balance
// invoice endpoint to inspect and reuse a previously created mock invoice.
const mockBalanceInvoices = new Map<string, MockBalanceInvoice>();

const normalizeStripeInvoiceStatus = (
  status: string | null | undefined
): StripeBalanceInvoiceStatus => {
  if (
    status === "draft" ||
    status === "open" ||
    status === "paid" ||
    status === "uncollectible" ||
    status === "void"
  ) {
    return status;
  }
  return "unknown";
};

const isStripeMissingResourceError = (error: unknown) => {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const record = error as {
    code?: unknown;
    raw?: { code?: unknown };
    statusCode?: unknown;
  };
  return (
    record.code === "resource_missing" ||
    record.raw?.code === "resource_missing" ||
    record.statusCode === 404
  );
};

const getStripeInvoiceAmountCents = (invoice: {
  amount_due?: number | null;
  amount_remaining?: number | null;
  total?: number | null;
}) => {
  // Prefer the unpaid amount so a partially paid invoice is reused instead of
  // looking like its amount changed; fall back to the invoice total for a paid
  // or zero-remaining invoice.
  for (const value of [
    invoice.amount_remaining,
    invoice.amount_due,
    invoice.total,
  ]) {
    if (typeof value === "number" && Number.isFinite(value) && value > 0) {
      return value;
    }
  }
  return 0;
};

export const retrieveStripeBalanceInvoice = async (
  invoiceId: string
): Promise<StripeBalanceInvoiceSummary | null> => {
  if (isStripeMockMode()) {
    return mockBalanceInvoices.get(invoiceId) ?? null;
  }

  const stripeClient = getStripeClient();
  if (!stripeClient) {
    throw new Error("Stripe client is unavailable.");
  }

  try {
    const invoice = await stripeClient.invoices.retrieve(invoiceId);
    return {
      amountDueCents: getStripeInvoiceAmountCents(invoice),
      hostedInvoiceUrl: invoice.hosted_invoice_url ?? null,
      id: invoice.id,
      status: normalizeStripeInvoiceStatus(invoice.status),
    };
  } catch (error) {
    if (isStripeMissingResourceError(error)) {
      return null;
    }
    throw error;
  }
};

export const resendStripeBalanceInvoice = async (
  invoice: StripeBalanceInvoiceSummary
): Promise<CastleCareBalanceInvoice> => {
  if (isStripeMockMode()) {
    const existing = mockBalanceInvoices.get(invoice.id);
    if (existing) {
      existing.status = "open";
    }
    return {
      hostedInvoiceUrl: existing?.hostedInvoiceUrl ?? invoice.hostedInvoiceUrl,
      id: invoice.id,
    };
  }

  const stripeClient = getStripeClient();
  if (!stripeClient) {
    throw new Error("Stripe client is unavailable.");
  }

  let { hostedInvoiceUrl } = invoice;
  let { status } = invoice;
  if (status === "draft") {
    const finalized = await stripeClient.invoices.finalizeInvoice(
      invoice.id,
      {},
      getStripeRequestOptions("balance-invoice-finalize", invoice.id)
    );
    hostedInvoiceUrl = finalized.hosted_invoice_url ?? hostedInvoiceUrl;
    status = normalizeStripeInvoiceStatus(finalized.status);
  }
  if (status === "open") {
    // Re-sending the same open invoice never creates a new charge; do not pass
    // an idempotency key so Stripe actually resends the hosted invoice email.
    const sent = await stripeClient.invoices.sendInvoice(invoice.id, {});
    return {
      hostedInvoiceUrl: sent.hosted_invoice_url ?? hostedInvoiceUrl,
      id: sent.id,
    };
  }
  return { hostedInvoiceUrl, id: invoice.id };
};

export const voidStripeBalanceInvoice = async (
  invoiceId: string
): Promise<void> => {
  if (isStripeMockMode()) {
    const existing = mockBalanceInvoices.get(invoiceId);
    if (existing) {
      existing.status = "void";
    }
    return;
  }

  const stripeClient = getStripeClient();
  if (!stripeClient) {
    throw new Error("Stripe client is unavailable.");
  }
  await stripeClient.invoices.voidInvoice(invoiceId);
};

export const createAndSendOrderBalanceInvoice = async (input: {
  amountCents: number;
  description: string;
  idempotencyScope?: string;
  metadata: Record<string, string>;
  orderId: number;
  stripeCustomerId: string;
}): Promise<CastleCareBalanceInvoice> => {
  if (input.amountCents <= 0) {
    throw new Error("Balance invoice amount must be positive.");
  }

  if (isStripeMockMode()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Stripe is not configured for production payments.");
    }
    const random = crypto.randomUUID().replaceAll("-", "").slice(0, 12);
    const id = `in_mock_${input.orderId}_${random}`;
    const hostedInvoiceUrl = `https://invoice.mock.stripe.test/order-${input.orderId}/${random}`;
    mockBalanceInvoices.set(id, {
      amountDueCents: input.amountCents,
      hostedInvoiceUrl,
      id,
      status: "open",
    });
    return { hostedInvoiceUrl, id };
  }

  const stripeClient = getStripeClient();
  if (!stripeClient) {
    throw new Error("Stripe client is unavailable.");
  }

  const metadata = {
    ...input.metadata,
    orderId: String(input.orderId),
    type: "order_remaining_balance",
  };
  const attemptScope = input.idempotencyScope ?? "initial";

  // Create the draft first with pending items excluded so a retried request
  // can never sweep a previously created top-level invoice item onto a second
  // invoice. Attach the invoice item explicitly to this draft instead.
  const draftInvoice = await stripeClient.invoices.create(
    {
      auto_advance: false,
      collection_method: "send_invoice",
      customer: input.stripeCustomerId,
      days_until_due: 7,
      description: input.description,
      metadata,
      pending_invoice_items_behavior: "exclude",
    },
    getStripeRequestOptions(
      "balance-invoice-draft",
      String(input.orderId),
      attemptScope
    )
  );

  await stripeClient.invoiceItems.create(
    {
      amount: input.amountCents,
      currency: "usd",
      customer: input.stripeCustomerId,
      description: input.description,
      invoice: draftInvoice.id,
      metadata,
    },
    getStripeRequestOptions(
      "balance-invoice-item",
      String(input.orderId),
      attemptScope
    )
  );

  // A replay of the idempotent create above may return the original draft
  // snapshot after the invoice has already been finalized. Re-read the
  // invoice so a retry never tries to finalize an open invoice.
  const currentInvoice = await stripeClient.invoices.retrieve(draftInvoice.id);
  const currentStatus = normalizeStripeInvoiceStatus(currentInvoice.status);
  if (currentStatus === "paid") {
    return {
      hostedInvoiceUrl: currentInvoice.hosted_invoice_url ?? null,
      id: currentInvoice.id,
    };
  }
  if (currentStatus !== "draft" && currentStatus !== "open") {
    throw new Error(
      `Unexpected Stripe balance invoice status: ${String(currentInvoice.status)}`
    );
  }

  const finalizedInvoice =
    currentStatus === "draft"
      ? await stripeClient.invoices.finalizeInvoice(
          draftInvoice.id,
          {},
          getStripeRequestOptions("balance-invoice-finalize", draftInvoice.id)
        )
      : currentInvoice;

  const sentInvoice = await stripeClient.invoices.sendInvoice(
    finalizedInvoice.id,
    {},
    getStripeRequestOptions("balance-invoice-send", draftInvoice.id)
  );

  return {
    hostedInvoiceUrl:
      sentInvoice.hosted_invoice_url ??
      finalizedInvoice.hosted_invoice_url ??
      null,
    id: sentInvoice.id,
  };
};

export const parseStripeWebhookEvent = (input: {
  endpointKind?: StripeWebhookEndpointKind;
  rawBody: string;
  signatureHeader: string | undefined;
}): StripeWebhookEvent | null => {
  const endpointKind = input.endpointKind ?? "commerce";
  const webhookSecret = getStripeWebhookSecret(endpointKind);

  if (isStripeMockMode()) {
    try {
      return JSON.parse(input.rawBody) as StripeWebhookEvent;
    } catch {
      return null;
    }
  }

  if (!(input.signatureHeader && webhookSecret)) {
    return null;
  }

  const stripeClient = getStripeClient();
  if (!stripeClient) {
    return null;
  }

  try {
    const event = stripeClient.webhooks.constructEvent(
      input.rawBody,
      input.signatureHeader,
      webhookSecret
    );

    return event as unknown as StripeWebhookEvent;
  } catch (error) {
    logger.error(
      { endpointKind, error },
      "stripe_webhook:signature_verification_failed"
    );
    return null;
  }
};
