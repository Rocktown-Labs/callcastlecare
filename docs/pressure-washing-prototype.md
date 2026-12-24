# Pressure Washing Production Wiring

Status: **production wired**. Pressure washing books through the standard `/book` wizard, syncs to `/api/v1/checkout/quote-request`, uploads intake photos to R2, and creates a real Stripe Checkout session through `/api/v1/checkout/confirm`.

## What is in the booking flow

- Service catalog entry `pressure-washing` (`apps/web/src/lib/service-catalog.ts`). The card uses the placeholder image `technician-van-night.png` until real photos exist.
- Shared pricing engine in `packages/api/src/pressure-washing.ts` (integer cents everywhere), exported from `@callcastlecare/api`.
- Configurator (`apps/web/src/components/pressure-washing/pressure-washing-configurator.tsx`) lives only in the `/book` wizard Details step, inside a "Tell us about the pressure washing" question accordion like lawncare, laundry, and window washing. The Hero does not host it.
- Same flow as every other service: the Hero only highlights the Pressure Washing tile, then "Get quote" opens `/book` with `step=details`.
- Draft persistence in `localStorage` key `callcastlecare.pressure-washing-draft.v1` (`apps/web/src/lib/pressure-washing/draft.ts`, Zod validated). Uploaded photo metadata (`mediaAssetId`, `storagePath`) is stored on the draft photo entry. A new visit from the Hero starts with a fresh pressure washing draft. "Clear booking" removes the key and drops in-memory photos.
- Aerial draw map (`apps/web/src/components/pressure-washing/aerial-draw-map.tsx`), client only, guarded for SSR.
- Standard 6-step order for every service, pressure washing included: Schedule, Contact, Details, Products, Plans, Invoice. No step reordering. The Hero sends every booking to step `contact`. The address prefill (RentCast home size, map centering) runs as soon as `/book` has an address, so it is ready when the customer reaches Details.
- Hero service grid is locked to Variant A: all 4 services in one row (`grid-cols-4`) on desktop and mobile.
- `apps/web/src/components/home/services.tsx` grid is `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`.

## Locked pricing (integer cents)

| Item | Rule | Price |
| --- | --- | --- |
| Driveway Small | up to 400 sq ft | 14900 |
| Driveway Standard | 401 to 700 sq ft | 19900 |
| Driveway Large | 701 to 1000 sq ft | 27900 |
| Driveway custom | over 1000 sq ft, quote at 30 cents per sq ft, photo verified | 7500 deposit |
| No-draw buttons | 1-car / 2-car / 3-car / Not sure | 14900 / 19900 / 27900 / 19900 (confirmed from photos) |
| House 1 story | up to 1500 / 1501 to 2200 / 2201 to 3000 | 24900 / 32900 / 42900 |
| House 2 stories | up to 2000 / 2001 to 3000 | 32900 / 42900 |
| House custom | 3+ stories or over 3000 sq ft | 7500 deposit |
| Full Castle Exterior, same size | S+S / Std+Std / L+L | 34900 / 44900 / 59900 |
| Full Castle Exterior, mixed | `Math.round((d + h) * 0.85) * 100` | S+Std 40600, S+L 49100, Std+S 38100, Std+L 53400, L+S 44900, L+Std 51700 |
| Patio add-on | `7900 + max(0, sqft - 300) * 30` | from 7900 |
| Gutter brightening | flat | 7900 |
| Heavy stain treatment | provisional, removed before final invoice if photos show light staining | 5000 |
| Member seasonal tier | `pressure-member-seasonal-standard` | 37900 |

- Plan IDs: `curb-reset-{tier}` (driveway, labeled "Curb Reset"), `house-refresh-{tier}` (house, labeled "House Refresh"), `full-castle-exterior-${d}-${h}`, and `full-castle-exterior-custom` when either side is custom.
- Fixed tiers are called **prices**. Custom jobs are called a **quote** and are deposit only.
- Money stack: 7500 deposit, 500 tech fee, existing travel fee, optional tip. `requiresUpfrontPayFull(totalCents)` requires Pay in full today on $75 entry services so the remaining balance never drops to only the $5 tech fee. Larger one-time jobs show both `pay_full` and `deposit_invoice` (a $75 deposit today with the remaining balance invoiced after completion). `deposit_cash` shows only for returning customers. Custom pressure washing quotes are deposit only.
- Laundry pricing: Royal Wash 7500, Royal Wash + Bedding 12500, Royal Wash Supreme 39900/mo (family of 3 to 4, weekly bedding included, +5000 extra load or bag, +2500 extra comforter, pause or skip for a credit, no rollover, no unlimited loads).
- Combo subscription prices: Bi-Weekly Royal Duo small/medium/large 24900 / 35900 / 57900, Royal Linen & Panes Duo 44900, Monthly CastleCare 17900 / 24900 / 37900, Crown Estate Trio 33900 / 44900 / 65900, Crown Estate Trio Deluxe 42900 / 52900 / 74900.
- No launch price or launch badge in customer-facing copy.

## Production wiring completed

1. **Database** (`packages/db/src/schema/enums.ts`, `order.ts`, migration `0024_left_mentallo.sql`):
   - `pressure_washing` added to `serviceTypeEnum` and `checkoutItemKindEnum`.
   - `pressure_washing_intake`, `pressure_washing_before`, and `pressure_washing_after` added to `mediaTypeEnum`.
   - `custom` added to `pricingTierEnum`.
   - Orders store `paymentOption`, `depositPaidCents`, `remainingBalanceCents`, `balanceStatus`, `stripeBalanceInvoiceId`, `stripeBalanceInvoiceUrl`, `balancePaidAt`, and `serviceDetailsJson`.
   - The migration is generated but not applied to production.
2. **Checkout** (`apps/server/src/routes/checkout.ts`, `apps/server/src/lib/domain/checkout.ts`):
   - `/quote-request`, `/preview`, and `/confirm` accept `itemKind: "pressure_washing"` and structured `pressureWashing` input, including mixed carts.
   - Every price is recomputed server side with `calculatePressureWashingQuote` from `@callcastlecare/api`.
   - `/preview` returns exact `depositCents`, `remainingBalanceCents`, `amountDueCents`, and `requiresFullPayment`.
   - `/confirm` enforces upfront `pay_full` on $75 entry services and creates a Stripe Checkout deposit session for `deposit_invoice` with `setup_future_usage: "off_session"`.
3. **Stripe balance invoicing** (`apps/server/src/lib/integrations/stripe-payments.ts`, `apps/server/src/routes/admin.ts`):
   - `createAndSendOrderBalanceInvoice` creates, finalizes, and sends a Stripe Invoice for the remaining balance, with mock-mode support outside production.
   - `POST /api/v1/admin/orders/:orderId/send-balance-invoice` accepts an optional `removeProvisionalStainFee` flag, recalculates the balance, sends the invoice, and stores the invoice id and URL.
   - `invoice.paid` and `invoice.payment_failed` webhooks update `balanceStatus`, set `balancePaidAt` on paid, and release pending worker payouts.
4. **Photo upload (R2)** (`apps/server/src/lib/integrations/blob.ts`, `apps/server/src/routes/media.ts`):
   - `POST /api/v1/media/booking-upload` validates JPEG, PNG, WebP, and HEIC images up to 15 MB and requires an active quote tracking id or an authenticated session.
   - Objects are stored under `callcastlecare-media/quote-<trackingId>/pressure_washing_intake/...`.
   - A `media_assets` row is inserted with `mediaType: "pressure_washing_intake"` and the route returns `{ mediaAssetId, storagePath }`.
   - The wizard uploads photos when leaving Details and attaches `photoMediaIds` and `photoPaths` to quote and checkout requests. Order media links connect the assets to the order.
   - Admins and assigned workers can read intake photos through the existing media read route.
5. **Payout safeguard** (`apps/server/src/lib/payouts.ts`):
   - Before releasing a worker payout on completion, CastleCare checks `remainingBalanceCents` and `balanceStatus`. When the remaining balance is unpaid and the payout would exceed the deposit collected, the payout stays `pending` with `failureReason: "awaiting_remaining_balance"` until the balance invoice clears.
6. **Admin pages**:
   - `apps/web/src/routes/admin_.orders.tsx`: pressure washing badge, balance status badge, deposit paid, and remaining balance.
   - `apps/web/src/routes/admin_.orders.$orderId.tsx`: pressure washing details (scope, square footage, polygon, surface, add-ons), private intake photo grid, payment and balance section, Send Remaining Balance Invoice action, provisional $50 stain waiver checkbox, and Stripe invoice link.
   - `apps/web/src/routes/admin_.catalog.tsx`: pressure washing service type and updated Laundry, combo, and member seasonal prices.
   - Admin staff skills and equipment assignment live in routes owned by another workstream and are not changed here.
7. **Web copy, SEO, and contact config**:
   - `apps/web/src/lib/business-contact.ts` provides `supportEmail`, `helpPath`, optional `VITE_BUSINESS_PHONE`, `getTelHref`, and shared LocalBusiness contact fields.
   - Homepage service cards, `/services/laundry`, `/services/pressure-washing`, FAQ, Terms, sitemap.xml, and robots.txt are updated.
   - Customer-facing copy avoids em dashes and does not promise stain removal.

## Guardrails in the UX

- Spigot "No" blocks online booking and points to the Help Center (`/help`). No real phone number is shown unless `VITE_BUSINESS_PHONE` is configured.
- At least one photo is required. Photos are uploaded to R2 through the booking upload endpoint. Local previews are drawn onto a `<canvas>` with `createImageBitmap`, so no object URL is made or put into an `<img src>`.
- Cars-moved confirmation and the prep checklist are required.
- Surfaces: concrete, asphalt, or pavers. Loose-stone driveways are not offered. House soft wash uses low pressure and roofs are not washed.
- Gutter brightening only shows and only prices when the house is in scope.
- Changing to a different address (more than 60 m away) drops the old driveway outline and any house size that came from property records. Values the customer typed stay.
- Combos and subscriptions are hidden when pressure washing is in the cart.
- The server sync to `/api/v1/checkout/quote-request` and `/api/v1/checkout/confirm` works for pressure washing. The old prototype confirmation wall is removed.
- Mixed carts with pressure washing are sent to checkout as multiple items.

## Imagery

- **Primary (used now):** Arkansas GIS Office ADOP 2023 9-inch orthoimagery, keyless, CORS enabled, 256 px tiles to z19, leaf-off 2022 to 2023, Arkansas only.
  - Tiles: `https://gis.arkansas.gov/arcgis/rest/services/ImageServices/IMAGERY_9IN_2023/ImageServer/tile/{z}/{y}/{x}`
  - Attribution: `Imagery: Arkansas GIS Office (ADOP 2023 9-inch)`
  - Coverage box used by the app: lat 33.0 to 36.5, lng -94.62 to -89.64. Outside it, the map shows a notice and the no-draw size buttons stay available.
  - Sample center: Searcy, AR (35.2506, -91.7363).
- **Keyed fallback (production, outside Arkansas):** ArcGIS Location Platform `arcgis/imagery` with `VITE_ARCGIS_API_KEY` (2,000,000 free tiles per month). Never use the unauthenticated `services.arcgisonline.com` endpoint in production.
- Do not use Google or Mapbox satellite imagery for tracing because their terms forbid deriving data from it.

### ArcGIS key steps for Cameron

1. Create or sign in to an ArcGIS Location Platform account at location.arcgis.com. The free tier covers 2M basemap tiles a month; billing is only needed for overages.
2. Dashboard, API Keys, New API key: name it `callcastlecare-web-prod` (optionally `callcastlecare-web-dev`). Enable **Basemaps** only.
3. Referrers: `https://callcastlecare.com/*` and `https://*.callcastlecare.com/*` (dev key: `http://localhost:*`).
4. Set the token as `VITE_ARCGIS_API_KEY` in the web environment. Keep Arkansas GIS as primary for Arkansas addresses.

### Researcher comparison (summary)

| Source | Notes | Verdict |
| --- | --- | --- |
| AR GIS `IMAGERY_9IN_2023` | 0.2 m, leaf-off 2022 to 2023, keyless, $0 | Primary |
| AR `High_Resolution_Composite` | 2017 imagery | Avoid |
| NAIP | 0.3 m, leaf-on 2023 | Phase 2 fallback |
| ArcGIS Location Platform | about 0.5 m, 2021, keyed, 2M free tiles/mo | Keyed fallback |
| Azure Maps Gen2 | keyed | Viable fallback |
| Mapbox satellite | tracing terms | Skip |
| Google satellite | TOS 3.2.3 / 3.2.4 forbid tracing | No |
| HERE |  | Skip |
| Bing | retired | Dead |

Full report: `OpenBot/Shared/callcastlecare/pressure-washing-aerial-research-2026-12-23.md` (outside this repo).

### Map library migration note

The current map uses a small custom SVG + `<img>` tile renderer with zero new dependencies (Web Mercator math in `apps/web/src/lib/pressure-washing/geo.ts`). A future migration to `maplibre-gl` + `terra-draw` + `terra-draw-maplibre-gl-adapter` + `@turf/area` can load client only with a dynamic import.

## Follow-ups and Phase 2

- **Dispatch duration**: Full Castle Exterior jobs need a longer slot than a single surface. Add per-plan durations so scheduling does not double book a crew.
- **AI auto-trace (research only, not built)**: options include SAM 2 / Grounded-SAM (about $0.017 to $0.06 per image), fine-tuned SegFormer or YOLO-seg (under $0.005 to $0.01 per property after labeling), and VLMs for QA only. Known failure modes include parked cars, tree canopy, shadows, loose stone versus weathered concrete, and sidewalk and street apron bleed.
- Competitors: QuoteIQ, SurfaceMeasure ($29.99/mo), SquareRate ($49 / $129 per month).
- Pattern to follow: AI proposes the polygon, the customer adjusts corners before the tier locks.

## Verified vs mocked

| Area | Status |
| --- | --- |
| Pricing math and every tier boundary | Verified by unit tests (`apps/web/src/lib/pressure-washing/pricing.test.ts`) |
| Polygon area (geodesic), pixel round trip, coverage box | Verified by unit tests (`draft.test.ts`) |
| Validation (cars moved, spigot, surfaces, photos, prep, stain) | Verified by unit tests |
| Draft persistence in localStorage | Verified by unit and component tests |
| Standard step order (Schedule, Contact, Details, Products, Plans, Invoice) | Verified by component tests and local browser run |
| Hero grid (selection only) and /book Details accordion | Verified by component tests and local browser run |
| AR GIS tiles | Loaded live from gis.arkansas.gov in a local browser run |
| RentCast house prefill | Uses the existing address validation endpoint; fallback notice when data is missing. Real values depend on the server's RentCast key |
| Photo upload | **Wired**: `/api/v1/media/booking-upload` to R2 with media_assets row; local browser runs exercise the mock upload path |
| Checkout, deposit, payment | **Wired**: `/api/v1/checkout/quote-request` and `/api/v1/checkout/confirm`; Stripe runs in mock mode outside production |
| Database writes, admin views | **Wired** through Drizzle schema and admin order routes; migration `0024_left_mentallo.sql` is not applied to production |
| Balance invoice and payout safeguard | **Wired** with mock-mode invoice support; webhook handling in server routes |
| Phone fallback | **Configurable**: links to `/help` and `help@callcastlecare.com`; set `VITE_BUSINESS_PHONE` to enable tap-to-call |

## Run it locally

There is no automatic PR preview for this repo (only the Pullfrog review workflow).

```bash
bun install
bun run dev:server
cd apps/web && VITE_SERVER_URL=/api bunx vite dev --port 3012
# Home: http://localhost:3012/
# Booking: http://localhost:3012/book
bun run test
bun run build
```
