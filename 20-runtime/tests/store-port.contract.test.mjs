#!/usr/bin/env node
/**
 * Store One contract tests — StorePort answers for JSON adapter + partner CSV.
 * Run: node --test tests/store-port.contract.test.mjs
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { PartnerCsvAdapter, parseCsv } from '../adapters/partner-csv-adapter.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

describe('parseCsv', () => {
  it('parses header and rows', () => {
    const { headers, rows } = parseCsv('a,b\n1,2\n3,4\n');
    assert.deepEqual(headers, ['a', 'b']);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].a, '1');
  });
});

describe('StoreOneAdapter (JSON catalog)', () => {
  const store = new StoreOneAdapter({ dataDir: join(root, 'data') });

  it('getPins returns hashes and itemCount', async () => {
    const p = await store.getPins();
    assert.match(p.catalogHash, /^sha256:[a-f0-9]{64}$/);
    assert.match(p.stockHash, /^sha256:[a-f0-9]{64}$/);
    assert.match(p.envelopeHash, /^sha256:[a-f0-9]{64}$/);
    assert.ok(p.itemCount > 0);
  });

  it('SUPPORTABLE for in-catalog pine with stock', async () => {
    const a = await store.evaluate({
      jobId: 'j1',
      revisionId: 'r1',
      materialFamily: 'pine',
      grade: 'select',
      nominal: '1x6',
      lengthIn: 72,
      qty: 1,
    });
    assert.equal(a.status, 'SUPPORTABLE');
    assert.equal(a.contractVersion, 'store-answer-v1');
    assert.equal(a.priceBasis, 'MODELED');
    assert.ok(a.lines?.length >= 1);
    assert.ok(a.totalUsd > 0);
  });

  it('REFUSED SPECIES_NOT_OFFERED for walnut', async () => {
    const a = await store.evaluate({
      jobId: 'j2',
      revisionId: 'r1',
      materialFamily: 'walnut',
      lengthIn: 48,
    });
    assert.equal(a.status, 'REFUSED');
    assert.equal(a.refuseCode, 'SPECIES_NOT_OFFERED');
  });

  it('REFUSED LENGTH_EXCEEDS_ENVELOPE when over max finished', async () => {
    const a = await store.evaluate({
      jobId: 'j3',
      revisionId: 'r1',
      materialFamily: 'pine',
      grade: 'select',
      nominal: '1x6',
      lengthIn: 200,
    });
    assert.equal(a.status, 'REFUSED');
    assert.equal(a.refuseCode, 'LENGTH_EXCEEDS_ENVELOPE');
  });

  it('UNRESOLVED when material and sku missing', async () => {
    const a = await store.evaluate({ jobId: 'j4', revisionId: 'r1' });
    assert.equal(a.status, 'UNRESOLVED');
    assert.equal(a.refuseCode, 'MISSING_REQUIRED_FACT');
  });
});

describe('PartnerCsvAdapter', () => {
  const store = new PartnerCsvAdapter({
    catalogCsvPath: join(root, 'fixtures', 'partner-csv', 'catalog.csv'),
    stockCsvPath: join(root, 'fixtures', 'partner-csv', 'stock.csv'),
  });

  it('getPins marks partner-csv source', async () => {
    const p = await store.getPins();
    assert.equal(p.source, 'partner-csv');
    assert.ok(p.itemCount >= 4);
  });

  it('SUPPORTABLE for partner pine with stock', async () => {
    const a = await store.evaluate({
      jobId: 'p1',
      revisionId: 'r1',
      materialFamily: 'pine',
      grade: 'select',
      nominal: '1x6',
      lengthIn: 96,
      qty: 1,
    });
    assert.equal(a.status, 'SUPPORTABLE');
    assert.equal(a.lines[0].sku, 'P-PINE-1X6-96');
  });

  it('UNAVAILABLE when stock is zero', async () => {
    const a = await store.evaluate({
      jobId: 'p2',
      revisionId: 'r1',
      materialFamily: 'poplar',
      grade: 'clear',
      nominal: '1x4',
      lengthIn: 96,
      qty: 1,
    });
    assert.equal(a.status, 'UNAVAILABLE');
    assert.equal(a.refuseCode, 'STOCK_UNAVAILABLE');
  });

  it('REFUSED when offered=false', async () => {
    const a = await store.evaluate({
      jobId: 'p3',
      revisionId: 'r1',
      sku: 'P-OAK-1X6-96',
      qty: 1,
    });
    assert.equal(a.status, 'REFUSED');
    assert.equal(a.refuseCode, 'MATERIAL_NOT_IN_CATALOG');
  });
});
