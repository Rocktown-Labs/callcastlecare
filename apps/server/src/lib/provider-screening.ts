import type Stripe from "stripe";

import {
  getStripeClient,
  isStripeMockMode,
} from "./integrations/stripe-client";
import { STRIPE_CHECKOUT_CONFIGURATION_ERROR_CODE } from "./integrations/stripe-errors";
import { createStripeCheckoutSession } from "./integrations/stripe-payments";
import { logger } from "./logger";
import { isCrewApplicant } from "./provider-onboarding";

export const PROVIDER_SCREENING_FEE_CENTS = 5000;

const PROVIDER_SCREENING_PLAN = "express_screening";
const PROVIDER_SCREENING_KEY_PREFIX = "provider-screening/v2";

const DEFINITIVE_STRIPE_REJECTION_TYPES = new Set([
  "StripeAuthenticationError",
  "StripeCardError",
  "StripeInvalidRequestError",
  "StripePermissionError",
  "StripeSignatureVerificationError",
]);

const FAILED_ASYNC_PAYMENT_INTENT_STATUSES = new Set([
  "canceled",
  "requires_payment_method",
]);

export interface ProviderScreeningSubject {
  email: string;
  id: string;
  name?: string | null;
}

export interface ProviderScreeningWorker {
  applicationFormData?: unknown;
  id?: number;
  providerVerificationPaidAt?: Date | null;
  providerVerificationSessionId?: string | null;
}

export type ProviderScreeningResult =
  | { kind: "open"; sessionId: string; url: string }
  | { kind: "complete"; paymentReceived: boolean; sessionId: string }
  | { kind: "paid" }
  | { kind: "not_eligible" }
  | { kind: "unavailable"; mayHaveCreatedSession: boolean };

const isMissingSessionError = (error: unknown) => {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const record = error as {
    code?: unknown;
    raw?: { code?: unknown; statusCode?: unknown };
    statusCode?: unknown;
  };
  return (
    record.code === "resource_missing" ||
    record.raw?.code === "resource_missing" ||
    record.statusCode === 404 ||
    record.raw?.statusCode === 404
  );
};

const mayHaveCreatedCheckoutSession = (error: unknown) => {
  if (typeof error !== "object" || error === null) {
    return true;
  }
  const { code, type } = error as { code?: unknown; type?: unknown };
  if (code === STRIPE_CHECKOUT_CONFIGURATION_ERROR_CODE) {
    return false;
  }
  return !(
    typeof type === "string" && DEFINITIVE_STRIPE_REJECTION_TYPES.has(type)
  );
};

const getStripeObjectId = (value: unknown) => {
  if (typeof value === "string" && value.length > 0) {
    return value;
  }
  if (typeof value === "object" && value !== null && "id" in value) {
    const { id } = value as { id?: unknown };
    return typeof id === "string" && id.length > 0 ? id : null;
  }
  return null;
};

/**
 * Delayed payment methods can fail after Checkout marks the session complete
 * and unpaid. Confirm via the PaymentIntent status before allowing a fresh
 * attempt; failed lookups keep the flow blocked so a payment that might still
 * succeed can never be charged twice.
 */
const isConfirmedFailedAsyncPayment = async (input: {
  session: Stripe.Checkout.Session;
  stripe: Stripe;
}) => {
  if (
    input.session.status !== "complete" ||
    input.session.payment_status === "paid"
  ) {
    return false;
  }
  const paymentIntentId = getStripeObjectId(input.session.payment_intent);
  if (!paymentIntentId) {
    return false;
  }
  try {
    const paymentIntent =
      await input.stripe.paymentIntents.retrieve(paymentIntentId);
    return FAILED_ASYNC_PAYMENT_INTENT_STATUSES.has(paymentIntent.status);
  } catch (error) {
    logger.warn(
      { err: error, paymentIntentId },
      "provider:screening_payment_intent_lookup_failed"
    );
    return false;
  }
};

/**
 * Durable attempt identity for the $50 provider screening checkout.
 *
 * The previous session id is part of the key, so:
 * - retries and competing entry points that observed the same stored state
 *   derive one key and Stripe returns the same session;
 * - after a session is confirmed expired, the next attempt gets a new key
 *   and can mint a fresh payable session.
 */
export const getProviderScreeningIdempotencyKey = (input: {
  previousSessionId?: string | null;
  userId: string;
}) =>
  `${PROVIDER_SCREENING_KEY_PREFIX}/${input.userId}/${
    input.previousSessionId ?? "initial"
  }`;

const getCanonicalScreeningCheckoutInput = (input: {
  origin: string;
  subject: ProviderScreeningSubject;
}) => {
  const email = input.subject.email.trim().toLowerCase();
  const [firstName = "", ...rest] = (input.subject.name ?? "")
    .trim()
    .split(/\s+/u);
  const lastName = rest.join(" ");
  return {
    amountDueCents: PROVIDER_SCREENING_FEE_CENTS,
    cancelUrl: `${input.origin}/dashboard/provider?checkout=cancelled`,
    // Only used as a fallback key when no idempotencyKey is supplied; the
    // screening flow always supplies one, so keep this independent of the DB
    // row id to keep retries byte-for-byte identical.
    checkoutSessionId: 0,
    customerEmail: email,
    metadata: {
      email,
      firstName,
      lastName,
      plan: PROVIDER_SCREENING_PLAN,
      providerUserId: input.subject.id,
      type: "provider_express_onboarding",
    },
    successUrl: `${input.origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}&type=provider&plan=${PROVIDER_SCREENING_PLAN}`,
  };
};

/**
 * Returns a terminal/lookup result for the stored session, or null when Stripe
 * has confirmed the attempt is dead (expired, gone, or async payment failed)
 * and a fresh attempt keyed on the previous session id is safe.
 */
const resolveStoredScreeningSession = async (input: {
  previousSessionId: string;
  stripe: ReturnType<typeof getStripeClient>;
  userId: string;
}): Promise<ProviderScreeningResult | null> => {
  const { previousSessionId, stripe, userId } = input;
  if (!stripe) {
    logger.warn(
      { sessionId: previousSessionId, userId },
      "provider:screening_session_lookup_failed"
    );
    return { kind: "unavailable", mayHaveCreatedSession: true };
  }
  try {
    const session = await stripe.checkout.sessions.retrieve(previousSessionId);
    const sessionId =
      typeof session.id === "string" ? session.id : previousSessionId;
    if (session.status === "open" && session.url) {
      return { kind: "open", sessionId, url: session.url };
    }
    if (session.status === "complete") {
      if (session.payment_status === "paid") {
        return { kind: "complete", paymentReceived: true, sessionId };
      }
      if (
        !(await isConfirmedFailedAsyncPayment({
          session,
          stripe,
        }))
      ) {
        return { kind: "complete", paymentReceived: false, sessionId };
      }
      logger.info(
        { sessionId, userId },
        "provider:screening_payment_failed_retry"
      );
      return null;
    }
    if (session.status === "expired") {
      return null;
    }
    logger.warn(
      {
        sessionId: previousSessionId,
        status: session.status,
        userId,
      },
      "provider:screening_session_not_reusable"
    );
    return { kind: "unavailable", mayHaveCreatedSession: true };
  } catch (error) {
    if (isMissingSessionError(error)) {
      // The session is gone (deleted or from another Stripe mode), so it can
      // never be paid. Create a replacement keyed on the previous id.
      return null;
    }
    logger.warn(
      {
        err: error,
        sessionId: previousSessionId,
        userId,
      },
      "provider:screening_session_lookup_failed"
    );
    // Never mint a second payable session when the stored one cannot be
    // checked. The caller keeps the stored id so a retry re-checks it.
    return { kind: "unavailable", mayHaveCreatedSession: true };
  }
};

/**
 * Shared by initial provider applications, legacy provider checkout, and the
 * dashboard "Resume $50 Checkout" button. Never creates a second payable
 * session while an existing one is open, complete, paid, or unknown.
 */
export const resolveProviderScreeningSession = async (input: {
  origin: string;
  subject: ProviderScreeningSubject;
  worker?: ProviderScreeningWorker | null;
}): Promise<ProviderScreeningResult> => {
  const worker = input.worker ?? null;
  if (worker && isCrewApplicant(worker as { applicationFormData: unknown })) {
    return { kind: "not_eligible" };
  }
  if (worker?.providerVerificationPaidAt) {
    return { kind: "paid" };
  }

  const previousSessionId = worker?.providerVerificationSessionId || null;
  // In mock/dev mode there is no Stripe client to look up stored ids, and
  // createStripeCheckoutSession mints a fresh mock session, so skip retrieve.
  if (previousSessionId && !isStripeMockMode()) {
    let stripe: ReturnType<typeof getStripeClient>;
    try {
      stripe = getStripeClient();
    } catch (error) {
      logger.warn(
        {
          err: error,
          sessionId: previousSessionId,
          userId: input.subject.id,
        },
        "provider:screening_session_lookup_failed"
      );
      return { kind: "unavailable", mayHaveCreatedSession: true };
    }
    // Confirm expiry/failure before rotating the attempt key; webhooks keep
    // the stored id persisted so this never falls back to "initial" and
    // replays a stale session from Stripe's idempotency cache.
    const existingResult = await resolveStoredScreeningSession({
      previousSessionId,
      stripe,
      userId: input.subject.id,
    });
    if (existingResult) {
      return existingResult;
    }
  }

  const checkoutInput = getCanonicalScreeningCheckoutInput(input);
  try {
    const session = await createStripeCheckoutSession({
      ...checkoutInput,
      idempotencyKey: getProviderScreeningIdempotencyKey({
        previousSessionId,
        userId: input.subject.id,
      }),
    });
    return { kind: "open", sessionId: session.id, url: session.url };
  } catch (error) {
    logger.error(
      {
        err: error,
        userId: input.subject.id,
      },
      "provider:screening_checkout_failed"
    );
    return {
      kind: "unavailable",
      mayHaveCreatedSession: mayHaveCreatedCheckoutSession(error),
    };
  }
};
