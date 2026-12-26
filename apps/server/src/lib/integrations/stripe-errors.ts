// Local Stripe configuration failures happen before any API request, so they
// can never leave a Checkout Session behind. Tag them explicitly so callers
// can safely clean up instead of assuming an ambiguous network failure.
export const STRIPE_CHECKOUT_CONFIGURATION_ERROR_CODE =
  "stripe_checkout_configuration_error";

export const createStripeCheckoutConfigurationError = (message: string) =>
  Object.assign(new Error(message), {
    code: STRIPE_CHECKOUT_CONFIGURATION_ERROR_CODE,
  });
