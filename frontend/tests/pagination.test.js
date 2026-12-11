import test from 'node:test';
import assert from 'node:assert/strict';
import { getValidPage } from '../src/utils/pagination.js';

test('keeps a requested page when it remains within the result range', () => {
  assert.equal(getValidPage(2, 5), 2);
  assert.equal(getValidPage(1, 1), 1);
});

test('moves back to the last available page when filters or updates shrink results', () => {
  assert.equal(getValidPage(4, 2), 2);
  assert.equal(getValidPage(2, 1), 1);
});

test('returns the first page when there are no results', () => {
  assert.equal(getValidPage(3, 0), 1);
  assert.equal(getValidPage(3, -1), 1);
});

test('normalizes invalid requested page and page-count values safely', () => {
  assert.equal(getValidPage(0, 4), 1);
  assert.equal(getValidPage(-2, 4), 1);
  assert.equal(getValidPage(Number.NaN, 4), 1);
  assert.equal(getValidPage(3, Number.NaN), 1);
});
