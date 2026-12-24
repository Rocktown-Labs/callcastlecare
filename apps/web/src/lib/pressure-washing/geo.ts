import { AERIAL_TILE_SIZE } from "./aerial-config";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Point {
  x: number;
  y: number;
}

/** WGS84 mean radius, the same value `@turf/area` v7 uses. */
const EARTH_RADIUS_METERS = 6_371_008.8;
const SQFT_PER_SQ_METER = 10.763910416709722;
const MAX_MERCATOR_LAT = 85.05112878;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** World pixel coordinates in Web Mercator at a zoom level. */
export const latLngToWorldPixel = ({ lat, lng }: LatLng, zoom: number) => {
  const scale = AERIAL_TILE_SIZE * 2 ** zoom;
  const clampedLat = Math.max(
    -MAX_MERCATOR_LAT,
    Math.min(MAX_MERCATOR_LAT, lat)
  );
  const sinLat = Math.sin(toRadians(clampedLat));
  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale,
  };
};

export const worldPixelToLatLng = ({ x, y }: Point, zoom: number): LatLng => {
  const scale = AERIAL_TILE_SIZE * 2 ** zoom;
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  const lat = (180 / Math.PI) * Math.atan(Math.sinh(n));
  return { lat, lng };
};

/**
 * Geodesic polygon area on a spherical earth (same formula and radius as `@turf/area` v7).
 * Returns square meters. Needs at least 3 vertices.
 */
export const polygonAreaSqMeters = (ring: readonly LatLng[]) => {
  if (ring.length < 3) {
    return 0;
  }
  let total = 0;
  for (let index = 0; index < ring.length; index += 1) {
    const lower = ring[index] as LatLng;
    const middle = ring[(index + 1) % ring.length] as LatLng;
    const upper = ring[(index + 2) % ring.length] as LatLng;
    total +=
      (toRadians(upper.lng) - toRadians(lower.lng)) *
      Math.sin(toRadians(middle.lat));
  }
  return Math.abs((total * EARTH_RADIUS_METERS * EARTH_RADIUS_METERS) / 2);
};

export const polygonAreaSqft = (ring: readonly LatLng[]) =>
  polygonAreaSqMeters(ring) * SQFT_PER_SQ_METER;

/** Great-circle distance in meters (haversine). */
export const distanceMeters = (from: LatLng, to: LatLng) => {
  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) *
      Math.cos(toRadians(to.lat)) *
      Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(a)));
};
