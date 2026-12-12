# CastleCare Homes

The home page renders the configurator immediately before the footer. `/homes` redirects to `/#homes`. Homes availability is read from the server and refreshed every 15 seconds; errors hide the storefront. The default is enabled when the database has no settings row.

Administrators use **Admin → Settings → CastleCare Homes**. The existing sign-in redirect and server admin authorization protect this setting. Disabling it hides the storefront/navigation and rejects new Homes payment sessions. Previously created Stripe sessions and paid preorder records remain valid.

Apply `packages/db/src/migrations/0024_homes_feature.sql` through the normal database migration process before deploying the server. It adds a default-on `homes_enabled` setting. Do not deploy the server without this column.

The configurator stores a single home preorder cart in the browser. Model, exterior color, and the empty-container add-on are validated on the server. A preorder charges $5,000 through the existing Stripe-hosted checkout; the configured full price is retained in the quote and item metadata. Service appointment/travel/technology fees do not apply. Contact details and delivery address use existing checkout validation. Stripe webhook fulfillment creates/updates the existing home preorder records.

Production verification: sign in as an administrator; open `/homes`; choose a model/color/add-on; review the cart; verify a Stripe test payment in a nonproduction environment and its saved preorder; disable Homes in admin settings and verify the section/link disappear and a new checkout request is rejected.
