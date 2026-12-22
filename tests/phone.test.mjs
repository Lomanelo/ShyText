import assert from 'node:assert/strict';
import test from 'node:test';
import { digitsOnly, isValidE164, splitPastedNumber, toE164 } from '../utils/phone.ts';

// Exercise the same controlled-input transitions as typing, not just pasting.
function typeNumber(code, value) {
  let field = { code, national: '' };
  for (const key of value) field = splitPastedNumber(field.national + key, field.code);
  return toE164(field.code, field.national);
}

test('domestic numbers, pasted numbers and keypad input have the same destination', () => {
  for (const [code, input, expected] of [
    ['+971', '050 000 0000', '+971500000000'],
    ['+971', '500000000', '+971500000000'],
    ['+966', '٠٥٠٠٠٠٠٠٠٠', '+966500000000'],
    ['+966', '۰۵۰ ۰۰۰ ۰۰۰۰', '+966500000000'],
    ['+33', '06.00.00.00.00', '+33600000000'],
    ['+1', '+33 (0)6 00 00 00 00', '+33600000000'],
    ['+1', '\u200f+٩٧١ ٥٠ ٠٠٠ ٠٠٠٠', '+971500000000'],
    ['+1', '٠٠٩٦٦ ٥٠ ٠٠٠ ٠٠٠٠', '+966500000000'],
    ['+966', '＋３３６００００００００', '+33600000000'],
    ['+1', '1 (650) 555-0100', '+16505550100'],
    ['+39', '02 3661 8300', '+390236618300'],
  ]) {
    const split = splitPastedNumber(input, code);
    assert.equal(toE164(split.code, split.national), expected);
    assert.equal(typeNumber(code, input), expected);
    assert.equal(toE164(code, expected), expected);
    assert.equal(isValidE164(expected), true);
  }
});

test('do not silently send to a fallback country, a malformed destination or an extension', () => {
  for (const input of ['+', '+97', '+9996505550100', '00999 6505550100', '6505550100x12', '++16505550100', '123']) {
    assert.equal(typeNumber('+1', input), '');
    assert.equal(toE164('+1', input), '');
  }
  for (const number of ['+9710500000000', '+9660500000000', '+330600000000', '0600000000', '+16505550100123456']) {
    assert.equal(isValidE164(number), false);
  }
});

test('verification codes preserve leading zeros and normalize supported numeral scripts', () => {
  assert.equal(digitsOnly('٠١٢ ٣٤٥'), '012345');
  assert.equal(digitsOnly('۰۱۲-۳۴۵'), '012345');
  assert.equal(digitsOnly('０１２３４５'), '012345');
  assert.equal(digitsOnly('001234'), '001234');
});
