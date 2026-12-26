# CastleCare Homes

CastleCare Homes (modular home preorders) is **off by default** and must stay off until launch. While it is off:

- The home page does not render the Homes configurator and the navbar has no Homes link.
- `/homes` returns the site's not-found page.
- `POST /api/v1/checkout/preview` and `POST /api/v1/checkout/confirm` answer `404 Not found` for any request that contains a `home_preorder` item.
- `GET /api/v1/checkout/features` returns `{ "homesEnabled": false }`.

## The flag

The flag is `checkout_settings.homes_enabled` (boolean, default `false`), added by `packages/db/src/migrations/0026_homes_feature.sql`. The server reads only that column and fails closed: no settings row, a missing column (server deployed before the migration), or any database error all mean Homes is off.

## Turning it on

1. Apply migrations through the normal process (0024, 0025, then 0026).
2. Sign in as an administrator and open **Admin → Settings → CastleCare Homes**.
3. Switch it on. The change is saved through `PUT /api/v1/admin/checkout/settings` with `{ "homesEnabled": true }` (the cash setting is left unchanged) and is logged as `admin:checkout_settings_updated`.

Switching it off again hides the storefront and rejects new Homes checkouts. Stripe sessions already created and paid preorder records stay valid.

## How a preorder works

The configurator keeps one home preorder in the browser. Model, exterior color, and the empty-container add-on are validated on the server. A preorder charges the fixed `HOME_PREORDER_DEPOSIT_CENTS` ($5,000) in full through the existing Stripe-hosted checkout. Service technology and travel fees do not apply, and Homes can't be mixed with service items. The server saves the configuration and its full price as a `home_quotes` row, so a client-supplied quote id is never trusted. The webhook marks the `home_preorders` record paid.

## Verification before launch

On a non-production environment: enable Homes, open `/homes`, choose a model, color, and add-on, pay with a Stripe test card, and confirm the paid preorder. Then disable Homes and confirm the section and link disappear, `/homes` is not found, and a new checkout request returns 404.
