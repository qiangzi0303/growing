import test from 'node:test';
import assert from 'node:assert/strict';
import { dailyQuote, dailyQuotes } from '../src/daily-quotes.js';

test('same local day keeps its quote; local midnight advances it across a month boundary', () => {
  const morning = dailyQuote(new Date(2026, 10, 30, 0, 0));
  assert.equal(dailyQuote(new Date(2026, 10, 30, 23, 59, 59)), morning);
  assert.notEqual(dailyQuote(new Date(2026, 11, 1, 0, 0)), morning);
});

test('all seven originals rotate once per week, including dates before the anchor', () => {
  const week = Array.from({ length: 7 }, (_, day) => dailyQuote(new Date(2026, 10, 29 + day)));
  assert.equal(new Set(week.map(q => q.id)).size, 7);
  assert.deepEqual(week, dailyQuotes);
  assert.equal(dailyQuote(new Date(2026, 11, 6)), week[0]);
  assert.equal(dailyQuote(new Date(2026, 10, 28)), week[6]);
});

test('homepage excerpts only contain unchanged text from the corresponding original', () => {
  assert.equal(new Set(dailyQuotes.map(q => q.source)).size, 7);
  for (const quote of dailyQuotes) {
    assert.ok(quote.text.replace(/\s/g, '').includes(quote.preview.replace(/\s/g, '')), quote.source);
  }
});
