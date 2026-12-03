import assert from 'node:assert/strict';
import test from 'node:test';
import { getProvinceQueryValues, normalizeProvinceFilter } from './province-aliases.mjs';

test('maps province slugs to database display values', () => {
  assert.equal(normalizeProvinceFilter('manitoba'), 'Manitoba');
  assert.equal(normalizeProvinceFilter('british-columbia'), 'British Columbia');
});

test('maps PEI variants to canonical PEI database value', () => {
  assert.equal(normalizeProvinceFilter('pei'), 'PEI');
  assert.equal(normalizeProvinceFilter('Pei'), 'PEI');
  assert.equal(normalizeProvinceFilter('PEI'), 'PEI');
  assert.equal(normalizeProvinceFilter('Prince Edward Island'), 'PEI');
  assert.equal(normalizeProvinceFilter('prince-edward-island'), 'PEI');
});

test('normalizes display-value casing and whitespace', () => {
  assert.equal(normalizeProvinceFilter('  ONTARIO '), 'Ontario');
});

test('leaves destination slugs and non-string values unchanged', () => {
  assert.equal(normalizeProvinceFilter('acadian-peninsula'), 'acadian-peninsula');
  assert.equal(normalizeProvinceFilter(null), null);
});

test('returns all accepted database query values for a province', () => {
  assert.deepEqual(getProvinceQueryValues('pei'), ['PEI', 'Pei', 'pei', 'Prince Edward Island']);
  assert.deepEqual(getProvinceQueryValues('Prince Edward Island'), ['PEI', 'Pei', 'pei', 'Prince Edward Island']);
  assert.deepEqual(getProvinceQueryValues('ontario'), ['Ontario']);
  assert.deepEqual(getProvinceQueryValues('acadian-peninsula'), ['acadian-peninsula']);
  assert.deepEqual(getProvinceQueryValues(null), []);
});
