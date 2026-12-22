import type { Config, Context } from '@netlify/functions';
import { nearbyForPosition, venueSearchRequest } from '../../utils/venue-search';
import { clientIp, json, verifyIdToken } from './_shared/auth';
import { pruneRateLimits, rateLimit } from './_shared/rateLimit';
import { searchSerperVenues, serperConfigured, type VenueCandidate } from './_shared/serperClient';

type CacheEntry = { at: number; body: VenueCandidate[] };
const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 90_000;

export default async (req: Request, _context: Context) => {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return new Response('Method not allowed', { status: 405 });
  }

  const user = await verifyIdToken(req);
  if (!user) {
    return json({ error: 'Unauthorized', code: 'unauthorized' }, 401);
  }

  pruneRateLimits();
  const ip = clientIp(req);
  const uidLimit = rateLimit(`places:uid:${user.uid}`, 60, 60_000);
  if (!uidLimit.ok) {
    return json(
      { error: 'Too many requests', code: 'rate_limited' },
      429,
      { 'Retry-After': String(uidLimit.retryAfterSec) }
    );
  }
  const ipLimit = rateLimit(`places:ip:${ip}`, 120, 60_000);
  if (!ipLimit.ok) {
    return json(
      { error: 'Too many requests', code: 'rate_limited' },
      429,
      { 'Retry-After': String(ipLimit.retryAfterSec) }
    );
  }

  // Preserve the previous response shape while older store builds still use GET.
  const legacy = req.method === 'GET' ? Object.fromEntries(new URL(req.url).searchParams) : null;
  const search = venueSearchRequest(legacy ?? await req.json().catch(() => null));
  if (!search) {
    return json({ error: 'Invalid venue search.', code: 'bad_request' }, 400);
  }

  if (!serperConfigured()) {
    return json({ error: 'Serper is not configured.', code: 'not_configured' }, 501);
  }

  const { lat, lng, q, lang } = search;
  const respond = (venues: VenueCandidate[]) =>
    json(legacy ? nearbyForPosition(venues, Number(legacy.lat), Number(legacy.lng), 8) : venues);

  // Cache only unranked area results, never the user's query or exact location.
  const key = q ? null : `${lat}:${lng}:${lang}`;
  const now = Date.now();
  for (const [id, entry] of cache) {
    if (now - entry.at >= CACHE_TTL_MS) cache.delete(id);
  }
  const hit = key ? cache.get(key) : undefined;
  if (hit) return respond(hit.body);

  try {
    const venues = await searchSerperVenues(lat, lng, q || undefined, lang);
    if (key) cache.set(key, { at: Date.now(), body: venues });
    return respond(venues);
  } catch (err) {
    const status =
      typeof err === 'object' && err && 'status' in err
        ? Number((err as { status: number }).status)
        : 502;
    const code = status === 429 ? 'rate_limited' : status === 401 ? 'serper_auth' : 'serper_request';
    return json({ error: 'Could not load nearby venues.', code }, status);
  }
};

export const config: Config = {
  path: '/api/places',
};
