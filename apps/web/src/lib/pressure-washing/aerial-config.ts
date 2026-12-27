/**
 * Aerial imagery config for the pressure washing draw-over map.
 *
 * Source: Arkansas GIS Office ADOP 2023 9-inch leaf-off orthoimagery
 * (`IMAGERY_9IN_2023`). Keyless, public state data, CORS enabled, cached
 * 256px Web Mercator tiles up to zoom 19. Verified by the aerial research
 * report (OpenBot shared `pressure-washing-aerial-research-2026-12-23.md`).
 *
 * Coverage: Central Arkansas uses this Arkansas GIS layer. Out-of-state
 * addresses currently fall back to preset selection (no draw-over) until an
 * optional keyed layer (ArcGIS Location Platform `arcgis/imagery` via
 * `VITE_ARCGIS_API_KEY`) is added for out-of-state addresses and outages.
 * Never use the unauthenticated `services.arcgisonline.com` endpoint in
 * production. See docs/pressure-washing-prototype.md.
 */
export const AERIAL_TILE_URL_TEMPLATE =
  "https://gis.arkansas.gov/arcgis/rest/services/ImageServices/IMAGERY_9IN_2023/ImageServer/tile/{z}/{y}/{x}";

export const AERIAL_ATTRIBUTION =
  "Imagery: Arkansas GIS Office (ADOP 2023 9-inch)";

/** Deepest zoom the tile source serves natively. Deeper zooms upscale these tiles. */
export const AERIAL_MAX_NATIVE_ZOOM = 19;
export const AERIAL_MIN_ZOOM = 17;
// Stop at the deepest native tile zoom. Past this the map only upscales and
// blurs the 2023 imagery, so the default view also opens at full sharpness.
export const AERIAL_MAX_ZOOM = AERIAL_MAX_NATIVE_ZOOM;
export const AERIAL_DEFAULT_ZOOM = AERIAL_MAX_NATIVE_ZOOM;
export const AERIAL_TILE_SIZE = 256;

/** Rough Arkansas bounds. Outside them the imagery is blank, so we show the no-draw buttons. */
export const AERIAL_COVERAGE_BOUNDS = {
  maxLat: 36.5,
  maxLng: -89.64,
  minLat: 33,
  minLng: -94.62,
} as const;

export const isInsideAerialCoverage = ({
  lat,
  lng,
}: {
  lat: number;
  lng: number;
}) =>
  lat >= AERIAL_COVERAGE_BOUNDS.minLat &&
  lat <= AERIAL_COVERAGE_BOUNDS.maxLat &&
  lng >= AERIAL_COVERAGE_BOUNDS.minLng &&
  lng <= AERIAL_COVERAGE_BOUNDS.maxLng;

/** Shown before an address is chosen. Clearly labeled as a sample in the UI. */
export const AERIAL_SAMPLE_CENTER = {
  label: "Sample view: Searcy, AR",
  lat: 35.2506,
  lng: -91.7363,
} as const;

export const getAerialTileUrl = (z: number, x: number, y: number) =>
  AERIAL_TILE_URL_TEMPLATE.replace("{z}", String(z))
    .replace("{x}", String(x))
    .replace("{y}", String(y));
