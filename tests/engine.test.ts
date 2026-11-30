import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOGUE } from '../src/data/catalogue.ts';
import { DEV_REQUESTS } from '../src/data/devRequests.ts';
import {
  autoCorrectQuery,
  evaluateDevSuite,
  searchCatalogue,
  simulateStream,
  smartSearchCatalogue,
} from '../src/engine/anticipatoryEngine.ts';

test('catalogue has exactly 1000 deterministic products', () => {
  assert.equal(CATALOGUE.length, 1000);
  const sku1 = CATALOGUE.find((p) => p.id === 'SKU-0001');
  assert.ok(sku1);
  assert.equal(sku1.category, 'Running Shoes');
  assert.equal(sku1.colour, 'Black');
  assert.equal(sku1.size, '9');
  assert.equal(sku1.price, 1799);
});

test('full-query baseline achieves 100% accuracy on all dev requests', () => {
  const res = evaluateDevSuite(DEV_REQUESTS, CATALOGUE, {
    confidenceThreshold: 101,
    maxWastedSearches: 0,
  });
  for (const row of res.rows) {
    assert.equal(
      row.accurate,
      true,
      `Expected ${row.request.id} (${row.request.query}) to pass baseline, got: ${row.run.verification.reason}`
    );
  }
  assert.equal(res.baselineAccuracy, 100);
  assert.equal(res.wrongCommits, 0);
});

test('safe threshold (82%) achieves zero wrong commits and positive earliness', () => {
  const res = evaluateDevSuite(DEV_REQUESTS, CATALOGUE, {
    confidenceThreshold: 82,
    maxWastedSearches: 4,
  });
  assert.equal(res.wrongCommits, 0);
  assert.equal(res.accuracy, 100);
  assert.ok(res.meanEarliness > 0, `Expected positive earliness, got ${res.meanEarliness}`);
});

test('aggressive low threshold (55%) exposes wrong commits on correction/late traps', () => {
  const res = evaluateDevSuite(DEV_REQUESTS, CATALOGUE, {
    confidenceThreshold: 55,
    maxWastedSearches: 6,
  });
  assert.ok(
    res.wrongCommits > 0,
    'Expected low confidence threshold (55%) to trigger at least one wrong commit on correction/late-constraint traps'
  );
  assert.ok(res.accuracy < res.baselineAccuracy);
});

test('mid-request colour reversal is captured and corrected', () => {
  const req = DEV_REQUESTS.find((r) => r.id === 'dev-002')!;
  const run = simulateStream(
    req.tokens,
    CATALOGUE,
    { confidenceThreshold: 82, maxWastedSearches: 5 },
    { filters: req.groundTruthFilters, targetProductId: req.targetProductId }
  );
  assert.equal(run.finalFilters.colour, 'White');
  assert.ok(run.corrections.some((c) => c.field === 'colour' && c.oldValue === 'Black' && c.newValue === 'White'));
  assert.equal(run.verification.passed, true);
  assert.equal(run.verification.wrongCommit, false);
});

test('maxWastedSearches cap limits wasted searches per request', () => {
  const res = evaluateDevSuite(DEV_REQUESTS, CATALOGUE, {
    confidenceThreshold: 85,
    maxWastedSearches: 1,
  });
  for (const row of res.rows) {
    assert.ok(
      row.wastedSearches <= 1,
      `Expected wastedSearches <= 1 for ${row.request.id}, got ${row.wastedSearches}`
    );
  }
});

test('searchCatalogue filters correctly by all five attributes', () => {
  const matches = searchCatalogue(CATALOGUE, {
    category: 'Running Shoes',
    colour: 'Black',
    size: '9',
    budget: 2000,
    brand: 'Campus',
  });
  assert.ok(matches.length >= 1);
  assert.ok(matches.every((m) => m.price <= 2000 && m.colour === 'Black' && m.brand === 'Campus'));
});

test('autoCorrectQuery fixes common shopping typos', () => {
  const res = autoCorrectQuery('blcak nkie shose');
  assert.equal(res.correctedQuery, 'black nike shoes');
  assert.equal(res.wordFixes.length, 3);
});

test('smartSearchCatalogue matches partial prefixes, typos, and suggests common items', () => {
  const emptyRes = smartSearchCatalogue(CATALOGUE, '');
  assert.ok(emptyRes.querySuggestions.length >= 4);
  assert.ok(emptyRes.commonProducts.length >= 4);

  const prefixRes = smartSearchCatalogue(CATALOGUE, 'fastr');
  assert.ok(prefixRes.products.length >= 1);
  assert.ok(prefixRes.products.every((p) => p.brand === 'Fastrack'));

  const typoRes = smartSearchCatalogue(CATALOGUE, 'blcak running shose under 2000');
  assert.equal(typoRes.filters.category, 'Running Shoes');
  assert.equal(typoRes.filters.colour, 'Black');
  assert.equal(typoRes.filters.budget, 2000);
  assert.ok(typoRes.products.every((p) => p.price <= 2000 && p.colour === 'Black'));
  assert.ok(typoRes.commonProducts.length >= 1);
});
