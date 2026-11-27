export const ALLOWED_RADIUS_METERS = [20, 50, 100] as const;
export type AllowedRadiusMeters = (typeof ALLOWED_RADIUS_METERS)[number];
export const DEFAULT_LOCATION_RADIUS_METERS: AllowedRadiusMeters = 50;

export const LOCATION_NAME_PRESETS = [
  "My Office",
  "School / Campus",
  "Classroom",
  "Home Desk",
] as const;

const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Computes great-circle distance in meters between two WGS84 coordinates
 * using the Haversine formula.
 */
export function calculateDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

export function isWithinGeofence(
  currentLat: number,
  currentLng: number,
  targetLat: number,
  targetLng: number,
  radiusMeters: number
): { inside: boolean; distanceMeters: number } {
  const distanceMeters = calculateDistanceMeters(
    currentLat,
    currentLng,
    targetLat,
    targetLng
  );
  return {
    inside: distanceMeters <= radiusMeters,
    distanceMeters,
  };
}

export function formatDistance(meters: number): string {
  const safe = Math.max(0, Math.round(meters));
  if (safe < 1000) return `${safe}m`;
  return `${(safe / 1000).toFixed(1)}km`;
}

export function getGoogleMapsDirectionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;
}
