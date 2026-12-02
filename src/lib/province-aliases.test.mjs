import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeProvinceFilter } from './province-aliases.mjs';

test('maps province slugs to database display values', () => {
  assert.equal(normalizeProvinceFilter('manitoba'), 'Manitoba');
  assert.equal(normalizeProvinceFilter('british-columbia'), 'British Columbia');
});

test('maps PEI to its canonical database value', () => {
  assert.equal(normalizeProvinceFilter('pei'), 'Prince Edward Island');
});

test('normalizes display-value casing and whitespace', () => {
  assert.equal(normalizeProvinceFilter('  ONTARIO '), 'Ontario');
});

test('leaves destination slugs and non-string values unchanged', () => {
  assert.equal(normalizeProvinceFilter('acadian-peninsula'), 'acadian-peninsula');
  assert.equal(normalizeProvinceFilter(null), null);
});
