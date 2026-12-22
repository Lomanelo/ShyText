import { Venue, VenueCandidate, PlacesProvider, PlacesRequestError } from '../types/venue';
import { distanceBetween, nearbyForPosition, pickClosest, venueSearchRequest } from '../utils/venue-search';
import { isDevToolsEnabled, DEFAULT_PLACES_PROXY_URL } from '../utils/config';
import { DEMO_VENUES } from './mockData';
import i18n from '../i18n';
import { languageTagOf } from '../i18n/languages';

export const PADDYS_CORNER_ID = 'demo-paddys-corner';

const CACHE_TTL_MS = 45 * 1000;

type CacheEntry = {
  key: string;
  at: number;
  venues: VenueCandidate[];
};

let cache: CacheEntry | null = null;

class DemoPlacesProvider implements PlacesProvider {
  async getNearbyVenues(latitude: number, longitude: number): Promise<VenueCandidate[]> {
    const ranked = DEMO_VENUES.map((venue) => ({
      provider: 'demo' as const,
      providerPlaceId: venue.providerPlaceId,
      name: venue.name,
      address: venue.address,
      category: venue.category,
      latitude: venue.latitude ?? latitude,
      longitude: venue.longitude ?? longitude,
      distanceMeters: distanceBetween(
        latitude,
        longitude,
        venue.latitude ?? latitude,
        venue.longitude ?? longitude
      ),
    }));
    return pickClosest(ranked);
  }

  async searchVenues(query: string, latitude: number, longitude: number) {
    const q = query.trim().toLowerCase();
    const nearby = await this.getNearbyVenues(latitude, longitude);
    return nearby.filter((venue) => venue.name.toLowerCase().includes(q));
  }
}

class PlacesProxyProvider implements PlacesProvider {
  constructor(private endpoint: string) {}

  private async request(latitude: number, longitude: number, query?: string) {
    const body = venueSearchRequest({
      lat: latitude,
      lng: longitude,
      lang: languageTagOf(i18n.language),
      q: query,
    });
    if (!body) throw new PlacesRequestError(i18n.t('location.unavailable'), 400);
    const key = body.q ? null : `${body.lat}:${body.lng}:${body.lang}`;
    if (cache && cache.key === key && Date.now() - cache.at < CACHE_TTL_MS) {
      return nearbyForPosition(cache.venues, latitude, longitude);
    }

    // Never put the device fix or search terms in a URL, including on retry.
    const { authedPostResponse } = await import('./api');
    let response: Response;
    try {
      response = await authedPostResponse(this.endpoint, body);
    } catch {
      throw new PlacesRequestError(i18n.t('errors.placesLoad'), 0, 'places_request');
    }
    if (response.status === 429) {
      throw new PlacesRequestError(i18n.t('errors.placesBusy'), 429, 'rate_limited');
    }
    if (response.status === 401 || response.status === 501) {
      throw new PlacesRequestError(i18n.t('errors.placesUnavailable'), response.status, 'places_auth');
    }
    if (!response.ok) {
      throw new PlacesRequestError(i18n.t('errors.placesLoad'), response.status, 'places_request');
    }
    const payload = (await response.json()) as VenueCandidate[] | { error?: string };
    if (!Array.isArray(payload)) {
      throw new PlacesRequestError(payload.error || i18n.t('errors.placesLoad'));
    }
    const venues = payload
      .filter(
        (item) =>
          item &&
          (item.provider === 'serper' || item.provider === 'google' || item.provider === 'apple') &&
          typeof item.providerPlaceId === 'string' &&
          typeof item.name === 'string' &&
          Number.isFinite(item.latitude) &&
          Number.isFinite(item.longitude)
      )
      .map((item) => ({
        ...item,
        imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : undefined,
      }));
    if (key) cache = { key, at: Date.now(), venues };
    return nearbyForPosition(venues, latitude, longitude);
  }

  async getNearbyVenues(latitude: number, longitude: number) {
    return this.request(latitude, longitude);
  }

  async searchVenues(query: string, latitude: number, longitude: number) {
    return this.request(latitude, longitude, query.trim());
  }
}

export function placesProxyUrl() {
  return process.env.EXPO_PUBLIC_PLACES_PROXY_URL?.trim() || DEFAULT_PLACES_PROXY_URL;
}

export function isPlacesConfigured() {
  return Boolean(placesProxyUrl());
}

export function getPlacesProvider(): PlacesProvider {
  const endpoint = placesProxyUrl();
  if (endpoint) return new PlacesProxyProvider(endpoint);
  if (isDevToolsEnabled()) return new DemoPlacesProvider();
  return {
    getNearbyVenues: async () => [],
    searchVenues: async () => [],
  };
}

export function demoCandidates(latitude: number, longitude: number) {
  return new DemoPlacesProvider().getNearbyVenues(latitude, longitude);
}

export function candidateListKey(venue: VenueCandidate | Venue) {
  if ('id' in venue && venue.id) return venue.id;
  return `${venue.provider}:${venue.providerPlaceId}`;
}
