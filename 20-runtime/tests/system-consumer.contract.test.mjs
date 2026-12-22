#!/usr/bin/env node
/**
 * Increment 43 — System read-only StorePort consumer.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SystemStoreConsumer, presentAttributedAnswers } from '../system/store-consumer.mjs';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { PartnerCsvAdapter } from '../adapters/partner-csv-adapter.mjs';
import { assertStoreAnswer } from '../lib/assert-answer.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function buildConsumer() {
  return new SystemStoreConsumer()
    .registerStore('store-one', new StoreOneAdapter({ dataDir: join(root, 'data') }))
    .registerStore(
      'partner-a',
      new PartnerCsvAdapter({
        catalogCsvPath: join(root, 'fixtures', 'partner-csv', 'catalog.csv'),
        stockCsvPath: join(root, 'fixtures', 'partner-csv', 'stock.csv'),
      })
    )
    .registerStore(
      'partner-b',
      new PartnerCsvAdapter({
        catalogCsvPath: join(root, 'fixtures', 'partner-csv-b', 'catalog.csv'),
        stockCsvPath: join(root, 'fixtures', 'partner-csv-b', 'stock.csv'),
      })
    );
}

const job = {
  jobId: 'sys-contract-1',
  revisionId: 'r1',
  materialFamily: 'pine',
  grade: 'select',
  nominal: '1x6',
  lengthIn: 96,
  qty: 1,
};

describe('SystemStoreConsumer', () => {
  it('registers and lists stores', () => {
    const c = buildConsumer();
    assert.deepEqual(c.listStoreIds().sort(), ['partner-a', 'partner-b', 'store-one']);
  });

  it('askOne returns attributed store-answer-v1', async () => {
    const c = buildConsumer();
    const { storeId, answer } = await c.askOne('store-one', job);
    assert.equal(storeId, 'store-one');
    assertStoreAnswer(answer);
    assert.equal(answer.jobId, job.jobId);
  });

  it('askAll returns one result per store without merging totals', async () => {
    const c = buildConsumer();
    const results = await c.askAll(job);
    assert.equal(results.length, 3);

    const totals = results
      .filter((r) => r.answer.status === 'SUPPORTABLE')
      .map((r) => r.answer.totalUsd);

    // Independence: at least two supportable answers should differ when fixtures differ
    const supportable = results.filter((r) => r.answer.status === 'SUPPORTABLE');
    assert.ok(supportable.length >= 2);
    const uniqueTotals = new Set(supportable.map((r) => r.answer.totalUsd));
    assert.ok(
      uniqueTotals.size >= 2,
      `expected different yard totals, got ${[...uniqueTotals]}`
    );

    // No single combined total field invented by consumer
    for (const r of results) {
      assert.equal(r.answer.jobId, job.jobId);
      assert.ok(r.storeId);
    }
  });

  it('presentAttributedAnswers keeps stores separate', async () => {
    const c = buildConsumer();
    const results = await c.askAll(job);
    const view = presentAttributedAnswers(results);
    assert.equal(view.contractVersion, 'system-store-presentation-v1');
    assert.equal(view.policy, 'NO_MERGE_NO_AVERAGE');
    assert.equal(view.byStore.length, 3);
    assert.ok(view.byStore.every((row) => row.storeId && row.status && row.catalogHash));
    assert.equal('combinedTotalUsd' in view, false);
    assert.equal('averageTotalUsd' in view, false);
  });

  it('askOne propagates REFUSED for unknown service', async () => {
    const c = buildConsumer();
    const { answer } = await c.askOne('store-one', {
      ...job,
      services: ['NOT_REAL'],
    });
    assertStoreAnswer(answer, { expectStatus: 'REFUSED' });
    assert.equal(answer.refuseCode, 'SERVICE_UNKNOWN');
  });

  it('pinsAll returns hashes per store', async () => {
    const c = buildConsumer();
    const pins = await c.pinsAll();
    assert.equal(pins.length, 3);
    for (const p of pins) {
      assert.match(p.pins.catalogHash, /^sha256:/);
      assert.match(p.pins.stockHash, /^sha256:/);
    }
  });
});
