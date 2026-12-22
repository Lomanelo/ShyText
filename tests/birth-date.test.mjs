import assert from 'node:assert/strict';
import test from 'node:test';
import { ageFromBirthDate } from '../utils/birth-date.ts';

test('eligibility begins on the eighteenth birthday in the local calendar', () => {
  const today = new Date(2026, 11, 16);
  assert.equal(ageFromBirthDate('2008-12-17', today), undefined);
  assert.equal(ageFromBirthDate('2008-12-16', today), 18);
  assert.equal(ageFromBirthDate('2008-12-15', today), 18);
  assert.equal(ageFromBirthDate('2008-02-29', new Date(2026, 1, 28)), undefined);
  assert.equal(ageFromBirthDate('2008-02-29', new Date(2026, 2, 1)), 18);
});

test('reject impossible, incomplete and future dates instead of normalizing them', () => {
  const today = new Date(2026, 11, 16);
  for (const date of ['', '2001-2-01', '2000-00-10', '2000-01-00', '2000-13-01',
    '2001-02-29', '2000-02-30', '2000-04-31', '0000-01-01', '2030-01-01']) {
    assert.equal(ageFromBirthDate(date, today), undefined);
  }
  assert.equal(ageFromBirthDate('2000-02-29', today), 26);
});
