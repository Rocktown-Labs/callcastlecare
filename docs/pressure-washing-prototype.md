# Pressure Washing Prototype

Status: **prototype only**. Nothing in this branch charges money, writes to the database, uploads photos, or calls checkout for pressure washing. The final step ends in a labeled prototype confirmation.

## What is in the prototype

- Service catalog entry `pressure-washing` (`apps/web/src/lib/service-catalog.ts`). The card uses the placeholder image `technician-van-night.png` until real photos exist.
- Shared pricing engine in `packages/api/src/pressure-washing.ts` (integer cents everywhere), exported from `@callcastlecare/api`.
- Configurator (`apps/web/src/components/pressure-washing/pressure-washing-configurator.tsx`) lives only in the `/book` wizard Details step, inside a "Tell us about the pressure washing" question accordion like lawncare, laundry and window washing. The Hero does not host it.
- Same flow as every other service: the Hero only highlights the Pressure Washing tile, then "Get quote" opens `/book` with `step=details`.
- Draft persistence in `localStorage` key `callcastlecare.pressure-washing-draft.v1` (`apps/web/src/lib/pressure-washing/draft.ts`, Zod validated). A new visit from the Hero starts with a fresh pressure washing draft. Only "Continue where you left off" (or a saved quote link) restores it. "Clear booking" removes the key and drops the in-memory photos.
- Aerial draw map (`apps/web/src/components/pressure-washing/aerial-draw-map.tsx`), client only, guarded for SSR.
- Standard 6-step order for every service, pressure washing included: Schedule, Contact, Details, Products, Plans, Invoice. No step reordering. The Hero sends every booking to step `contact`. The address prefill (RentCast home size, map centering) runs as soon as /book has an address, so it is ready when the customer reaches Details.
- Hero service grid is locked to Variant A: all 4 services in one row (`grid-cols-4`) on desktop and mobile. Cameron picked A, so the A/B toggle and the `?heroGrid` param are removed.
- `apps/web/src/components/home/services.tsx` grid is `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`.

## Locked pricing (integer cents)

| Item | Rule | Price |
| --- | --- | --- |
| Driveway Small | up to 400 sq ft | 14900 |
| Driveway Standard | 401 to 700 sq ft | 19900 |
| Driveway Large | 701 to 1000 sq ft | 27900 |
| Driveway custom | over 1000 sq ft, quote at 30 cents per sq ft, photo verified | 5000 deposit |
| No-draw buttons | 1-car / 2-car / 3-car / Not sure | 14900 / 19900 / 27900 / 19900 (confirmed from photos) |
| House 1 story | up to 1500 / 1501 to 2200 / 2201 to 3000 | 24900 / 32900 / 42900 |
| House 2 stories | up to 2000 / 2001 to 3000 | 32900 / 42900 |
| House custom | 3+ stories or over 3000 sq ft | 5000 deposit |
| Full Castle Exterior, same size | S+S / Std+Std / L+L | 34900 / 44900 / 59900 |
| Full Castle Exterior, mixed | `Math.round((d + h) * 0.85) * 100` | S+Std 40600, S+L 49100, Std+S 38100, Std+L 53400, L+S 44900, L+Std 51700 |
| Patio add-on | `7900 + max(0, sqft - 300) * 30` | from 7900 |
| Gutter brightening | flat | 7900 |
| Heavy stain treatment | provisional, tech can remove on site | 5000 |

- Plan IDs: `curb-reset-{tier}` (driveway, labeled "Curb Reset"), `house-refresh-{tier}` (house, labeled "House Refresh"), `full-castle-exterior-${d}-${h}`, and `full-castle-exterior-custom` when either side is custom.
- Fixed tiers are called **prices**. Custom jobs are called a **quote** and are deposit only.
- Money stack: 5000 deposit, 500 tech fee, existing travel fee, optional tip. Payment options are `deposit_invoice` and `pay_full`; `deposit_cash` shows only for returning customers.
- No founding price or launch badge. Existing lawncare, laundry and window-washing prices are unchanged.

## Guardrails in the UX

- Spigot "No" blocks online booking and points to the help page (`/help`). No real phone number is shown.
- At least one photo is required. Photos stay in browser memory as `File` objects. Previews are drawn onto a `<canvas>` with `createImageBitmap`, so no object URL is made or put into an `<img src>`.
- Cars-moved confirmation and the prep checklist are required.
- Surfaces: concrete, asphalt or pavers. Gravel is not offered.
- Gutter brightening only shows (and only prices) when the house is in scope. This was a prototype call; flip it in `calculatePressureWashingQuote` and the configurator if driveway-only customers should get it.
- Changing to a different address (more than 60 m away) drops the old driveway outline and any house size that came from property records. Values the customer typed stay.
- Customer copy never promises stain removal and uses no em dashes.
- Combos and subscriptions are hidden when pressure washing is in the cart.
- The server sync to `/api/v1/checkout/quote-request` is skipped for pressure washing, and the confirm button shows a prototype confirmation instead of creating a checkout session.
- Mixed carts: when pressure washing is in the cart, the whole booking ends at the prototype confirmation. Other services in the same cart are not sent to checkout, and a recurring lawn or window product still switches the Invoice to the subscription payment option. Production checkout must split or support these carts.

## Production blockers and files to change

1. **Database enums** (`packages/db/src/schema/enums.ts`, needs a migration):
   - `serviceTypeEnum` is `lawncare | laundry | window_washing`. Add `pressure_washing`.
   - `checkoutItemKindEnum` is `lawncare | laundry | window_washing | home_preorder`. Add `pressure_washing`.
   - `pricingTierEnum` is `small | medium | large`. The prototype uses `small | standard | large | custom`. Map `standard` to `medium` or extend the enum, and add a way to store custom quotes.
2. **Checkout** (`apps/server/src/routes/checkout.ts`): accept pressure washing items in `/api/v1/checkout/quote-request` and the checkout session route, recompute every price server side from `@callcastlecare/api` (never trust client cents), and store the polygon, sq ft, surface, add-ons and photo keys.
3. **Photo upload (R2)**: photos are local previews only. Production needs signed R2 uploads, size and type limits, and keys stored on the order. This is a hard blocker.
4. **Admin pages** (the spec says `dashboard.orders*`; this repo uses `admin_.orders*`):
   - `apps/web/src/routes/admin_.orders.tsx` and `apps/web/src/routes/admin_.orders.$orderId.tsx`: show the polygon, sq ft, tier, add-ons, photos and provisional stain fee.
   - `apps/web/src/routes/admin_.catalog.tsx`: list pressure washing plans and add-ons.
   - `apps/web/src/routes/admin_.staff.tsx`: pressure washing skill and equipment assignment.
5. **Dispatch duration**: Full Castle Exterior jobs need a longer slot than a single surface. Add per-plan durations so scheduling does not double book a crew.
6. **Imagery key and billing** (see below).

## Imagery

- **Primary (used now):** Arkansas GIS Office ADOP 2023 9-inch orthoimagery, keyless, CORS enabled, 256 px tiles to z19, leaf-off 2022 to 2023, Arkansas only.
  - Tiles: `https://gis.arkansas.gov/arcgis/rest/services/ImageServices/IMAGERY_9IN_2023/ImageServer/tile/{z}/{y}/{x}`
  - Attribution: `Imagery: Arkansas GIS Office (ADOP 2023 9-inch)`
  - Coverage box used by the app: lat 33.0 to 36.5, lng -94.62 to -89.64. Outside it, the map shows a notice and the no-draw size buttons stay available.
  - Sample center: Searcy, AR (35.2506, -91.7363).
- **Keyed fallback (production, outside Arkansas):** ArcGIS Location Platform `arcgis/imagery` with `VITE_ARCGIS_API_KEY` (2,000,000 free tiles per month). Never use the unauthenticated `services.arcgisonline.com` endpoint in production.
- Do not use Google or Mapbox satellite imagery for tracing (their terms forbid deriving data from it).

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

The prototype uses a small custom SVG + `<img>` tile renderer with zero new dependencies (Web Mercator math in `apps/web/src/lib/pressure-washing/geo.ts`). For production, migrate to `maplibre-gl` + `terra-draw` + `terra-draw-maplibre-gl-adapter` + `@turf/area`, loaded client only with a dynamic import. This is an intentional deviation from the research recommendation to keep the prototype PR small.

## Phase 2: AI auto-trace (research only, not built)

- Options: SAM 2 / Grounded-SAM (about $0.017 to $0.06 per image), fine-tuned SegFormer or YOLO-seg (under $0.005 to $0.01 per property after labeling), VLMs for QA only (car on driveway, gravel vs concrete).
- Known failure modes: parked cars, tree canopy, shadows, gravel vs weathered concrete, sidewalk and street apron bleed.
- Competitors: QuoteIQ, SurfaceMeasure ($29.99/mo), SquareRate ($49 / $129 per month).
- Pattern to follow: AI proposes the polygon, the customer adjusts corners before the tier locks.

## Verified vs mocked

| Area | Status |
| --- | --- |
| Pricing math and every tier boundary | Verified by unit tests (`apps/web/src/lib/pressure-washing/pricing.test.ts`) |
| Polygon area (geodesic), pixel round trip, coverage box | Verified by unit tests (`draft.test.ts`) |
| Validation (cars moved, spigot, gravel, photos, prep, stain) | Verified by unit tests |
| Draft persistence in localStorage | Verified by unit and component tests |
| Standard step order (Schedule, Contact, Details, Products, Plans, Invoice) | Verified by component tests and local browser run |
| Hero grid (selection only) and /book Details accordion | Verified by component tests and local browser run |
| AR GIS tiles | Loaded live from gis.arkansas.gov in a local browser run |
| RentCast house prefill | Uses the existing address validation endpoint; fallback notice when data is missing. Real values depend on the server's RentCast key |
| Photo upload | **Mocked**: in-memory `File` drawn to a canvas preview, no R2 |
| Checkout, deposit, payment | **Mocked**: prototype confirmation, no checkout or quote-request call |
| Database writes, admin views, dispatch | **Not built** (see blockers) |
| Phone fallback | **Placeholder**: links to `/help`, no real number |

## Run it locally

There is no automatic PR preview for this repo (only the Pullfrog review workflow).

```bash
bun install
cd apps/web && VITE_SERVER_URL=/api bunx vite dev --port 3011
# Home: http://localhost:3011/
# Booking: http://localhost:3011/book
bun run test
bun run build
```
