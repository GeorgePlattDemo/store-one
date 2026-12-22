#!/usr/bin/env node
/**
 * Increment 40 — tests designed to catch incorrect supplier answers.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { PartnerCsvAdapter } from '../adapters/partner-csv-adapter.mjs';
import { assertStoreAnswer } from '../lib/assert-answer.mjs';
import { normalizeQty, stockCoversLength } from '../lib/job-guards.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function partnerA() {
  return new PartnerCsvAdapter({
    catalogCsvPath: join(root, 'fixtures', 'partner-csv', 'catalog.csv'),
    stockCsvPath: join(root, 'fixtures', 'partner-csv', 'stock.csv'),
  });
}

describe('normalizeQty', () => {
  it('defaults undefined to 1', () => {
    assert.deepEqual(normalizeQty(undefined), { ok: true, qty: 1 });
  });
  it('rejects zero', () => {
    assert.equal(normalizeQty(0).ok, false);
  });
  it('rejects negative', () => {
    assert.equal(normalizeQty(-1).ok, false);
  });
  it('rejects NaN', () => {
    assert.equal(normalizeQty(Number.NaN).ok, false);
  });
});

describe('stockCoversLength', () => {
  it('rejects 96 in stock for 120 required', () => {
    assert.equal(stockCoversLength({ lengthIn: 96 }, { lengthIn: 120 }), false);
  });
  it('accepts equal lengths', () => {
    assert.equal(stockCoversLength({ lengthIn: 96 }, { lengthIn: 96 }), true);
  });
});

describe('StoreOneAdapter refusal expansion', () => {
  const store = new StoreOneAdapter({ dataDir: join(root, 'data') });

  it('REFUSED INVALID_QUANTITY for qty 0', async () => {
    const a = await store.evaluate({
      jobId: 'q0',
      revisionId: 'r1',
      materialFamily: 'pine',
      grade: 'select',
      nominal: '1x6',
      lengthIn: 72,
      qty: 0,
    });
    assertStoreAnswer(a, { expectStatus: 'REFUSED' });
    assert.equal(a.refuseCode, 'INVALID_QUANTITY');
  });

  it('REFUSED INVALID_QUANTITY for qty -1', async () => {
    const a = await store.evaluate({
      jobId: 'qn',
      revisionId: 'r1',
      materialFamily: 'pine',
      grade: 'select',
      nominal: '1x6',
      lengthIn: 72,
      qty: -1,
    });
    assertStoreAnswer(a, { expectStatus: 'REFUSED' });
    assert.equal(a.refuseCode, 'INVALID_QUANTITY');
  });

  it('REFUSED STOCK_LENGTH_INSUFFICIENT when SKU too short', async () => {
    const a = await store.evaluate({
      jobId: 'len',
      revisionId: 'r1',
      sku: 'S1-PINE-1X6-72-001',
      lengthIn: 120,
      qty: 1,
    });
    assertStoreAnswer(a, { expectStatus: 'REFUSED' });
    assert.equal(a.refuseCode, 'STOCK_LENGTH_INSUFFICIENT');
  });
});

describe('PartnerCsvAdapter refusal expansion', () => {
  const store = partnerA();

  it('REFUSED INVALID_QUANTITY for qty 0', async () => {
    const a = await store.evaluate({
      jobId: 'pq0',
      revisionId: 'r1',
      materialFamily: 'pine',
      grade: 'select',
      nominal: '1x6',
      lengthIn: 96,
      qty: 0,
    });
    assertStoreAnswer(a, { expectStatus: 'REFUSED' });
    assert.equal(a.refuseCode, 'INVALID_QUANTITY');
  });

  it('REFUSED STOCK_LENGTH_INSUFFICIENT for 96 sku vs 120 need', async () => {
    const a = await store.evaluate({
      jobId: 'plen',
      revisionId: 'r1',
      sku: 'P-PINE-1X6-96',
      lengthIn: 120,
      qty: 1,
    });
    assertStoreAnswer(a, { expectStatus: 'REFUSED' });
    assert.equal(a.refuseCode, 'STOCK_LENGTH_INSUFFICIENT');
  });
});
