import type { VenueCandidate } from '../types/venue';

// Shared with the Places function. Keep this module independent of Expo.
export const NEARBY_RADIUS_METERS = 100;
export const NEARBY_MAX_VENUES = 5;
export const CHECK_IN_RADIUS_METERS = NEARBY_RADIUS_METERS;
const CLUSTER_METERS = 22;

// Rounding to 0.001° can shift the center by up to ~79 m at the equator.
// Only the candidate search widens. The actual check-in radius never changes.
export const SEARCH_RADIUS_METERS = NEARBY_RADIUS_METERS + 80;

function coordinate(value: unknown) {
  if (typeof value === 'number') return value;
  // Older clients send query-string values. Never treat missing values as 0,0.
  return typeof value === 'string' && value.trim() ? Number(value) : NaN;
}

/** Use on both sides of the API so even older clients get rounding before Serper. */
export function venueSearchRequest(input: unknown) {
  if (!input || typeof input !== 'object') return null;
  const { lat, lng, q = '', lang = 'en-US' } = input as Record<string, unknown>;
  const latitude = coordinate(lat);
  const longitude = coordinate(lng);
  if (
    !Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
    !Number.isFinite(longitude) || Math.abs(longitude) > 180 ||
    typeof q !== 'string' || typeof lang !== 'string'
  ) return null;
  return {
    lat: Number(latitude.toFixed(3)),
    lng: Number(longitude.toFixed(3)),
    lang: lang.trim() || 'en-US',
    q: q.trim(),
  };
}

export function distanceBetween(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371000 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isWithinCheckInRadius(
  userLat: number,
  userLon: number,
  venueLat: number,
  venueLon: number,
  radius = CHECK_IN_RADIUS_METERS
): boolean {
  return distanceBetween(userLat, userLon, venueLat, venueLon) <= radius;
}

export function pickClosest<T extends { distanceMeters: number }>(
  items: T[],
  radiusMeters = NEARBY_RADIUS_METERS,
  limit = NEARBY_MAX_VENUES
): T[] {
  return items
    .filter((item) => Number.isFinite(item.distanceMeters) && item.distanceMeters <= radiusMeters)
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, limit);
}

/** Always rank against the current fix, including when using a cached grid cell. */
export function nearbyForPosition(
  candidates: VenueCandidate[],
  latitude: number,
  longitude: number,
  limit = NEARBY_MAX_VENUES
): VenueCandidate[] {
  const measured = candidates.map((venue) => ({
    ...venue,
    distanceMeters: distanceBetween(latitude, longitude, venue.latitude, venue.longitude),
  }));
  const nearest: VenueCandidate[] = [];
  for (const venue of pickClosest(measured, NEARBY_RADIUS_METERS, measured.length)) {
    if (nearest.some((other) =>
      distanceBetween(other.latitude, other.longitude, venue.latitude, venue.longitude) <= CLUSTER_METERS
    )) continue;
    nearest.push(venue);
    if (nearest.length >= limit) break;
  }
  return nearest;
}
