import assert from 'node:assert/strict';
import test from 'node:test';
import {
  distanceBetween, isWithinCheckInRadius, nearbyForPosition,
  SEARCH_RADIUS_METERS, venueSearchRequest,
} from '../utils/venue-search.ts';

const venue = (name, latitude, longitude) => ({
  provider: 'serper', providerPlaceId: name, name, latitude, longitude, distanceMeters: 0,
});

test('only the rounded center and search fields leave the device; legacy GET uses the same grid', () => {
  const input = { lat: -12.345678, lng: 6.54321, q: ' café ', lang: 'fr-FR', accuracy: 5 };
  const expected = { lat: -12.346, lng: 6.543, q: 'café', lang: 'fr-FR' };
  assert.deepEqual(venueSearchRequest(input), expected);
  assert.deepEqual(venueSearchRequest({ ...input, lat: '-12.345678', lng: '6.54321' }), expected);
  assert.deepEqual(venueSearchRequest(expected), expected);
  assert.deepEqual(venueSearchRequest({ lat: 0, lng: 0 }), { lat: 0, lng: 0, q: '', lang: 'en-US' });
});

test('missing, malformed or out-of-range coordinates never become a search', () => {
  for (const invalid of [null, {}, { lat: 0 }, { lng: 0 }, { lat: ' ', lng: 0 },
    { lat: null, lng: 0 }, { lat: -90.0001, lng: 0 }, { lat: 0, lng: 180.0001 },
    { lat: NaN, lng: 0 }, { lat: 0, lng: Infinity }, { lat: 0, lng: 0, q: [] }]) {
    assert.equal(venueSearchRequest(invalid), null);
  }
});

test('rounding admits edge candidates but never widens real eligibility, even on a cache hit', () => {
  const fix = 0.000499;
  const { lat, lng } = venueSearchRequest({ lat: fix, lng: fix });
  const east = venue('east', 0.00113, 0.00113);
  const west = venue('west', -0.00053, -0.00053);
  const candidates = [west, east];
  const edgeDistance = distanceBetween(lat, lng, east.latitude, east.longitude);
  assert.ok(edgeDistance > 170 && edgeDistance < SEARCH_RADIUS_METERS);
  assert.equal(isWithinCheckInRadius(fix, fix, east.latitude, east.longitude), true);
  assert.equal(isWithinCheckInRadius(fix, fix, west.latitude, west.longitude), false);
  assert.equal(isWithinCheckInRadius(0, 0, 0, 0.0009), false); // 100.075 m
  assert.deepEqual(nearbyForPosition(candidates, fix, fix).map(v => v.name), ['east']);
  assert.deepEqual(nearbyForPosition(candidates, -fix, -fix).map(v => v.name), ['west']);
  assert.equal(east.distanceMeters, 0);
});

test('sort and cluster by distance from the device before taking the closest five', () => {
  const candidates = [
    venue('duplicate', 0.00009, 0), venue('nearest', 0, 0),
    venue('south', -0.0003, 0), venue('north', 0.0004, 0),
    venue('east', 0, 0.0005), venue('west', 0, -0.0006), venue('last', 0.0008, 0),
  ];
  assert.deepEqual(nearbyForPosition(candidates, 0, 0).map(v => v.name),
    ['nearest', 'south', 'north', 'east', 'west']);
});
