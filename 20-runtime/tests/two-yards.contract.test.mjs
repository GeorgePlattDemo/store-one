#!/usr/bin/env node
/**
 * Same job, independent yards — core Store thesis test.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { PartnerCsvAdapter } from '../adapters/partner-csv-adapter.mjs';
import { assertStoreAnswer } from '../lib/assert-answer.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function partner(letter) {
  const dir = letter === 'A' ? 'partner-csv' : 'partner-csv-b';
  return new PartnerCsvAdapter({
    catalogCsvPath: join(root, 'fixtures', dir, 'catalog.csv'),
    stockCsvPath: join(root, 'fixtures', dir, 'stock.csv'),
  });
}

describe('two yards, one job', () => {
  const job = {
    jobId: 'same-job',
    revisionId: 'r1',
    materialFamily: 'pine',
    grade: 'select',
    nominal: '1x6',
    lengthIn: 96,
    qty: 1,
  };

  it('both partners SUPPORTABLE with different prices and different catalog hashes', async () => {
    const a = await partner('A').evaluate(job);
    const b = await partner('B').evaluate(job);
    assertStoreAnswer(a, { expectStatus: 'SUPPORTABLE' });
    assertStoreAnswer(b, { expectStatus: 'SUPPORTABLE' });
    assert.notEqual(a.catalogHash, b.catalogHash);
    assert.notEqual(a.stockHash, b.stockHash);
    assert.notEqual(a.totalUsd, b.totalUsd);
    assert.equal(a.lines[0].sku, 'P-PINE-1X6-96');
    assert.equal(b.lines[0].sku, 'B-PINE-1X6-96');
  });

  it('poplar: A unavailable, B supportable (stock posture differs)', async () => {
    const jobPoplar = {
      jobId: 'poplar-job',
      revisionId: 'r1',
      materialFamily: 'poplar',
      grade: 'clear',
      nominal: '1x4',
      lengthIn: 96,
      qty: 1,
    };
    const a = await partner('A').evaluate(jobPoplar);
    const b = await partner('B').evaluate(jobPoplar);
    assertStoreAnswer(a, { expectStatus: 'UNAVAILABLE' });
    assertStoreAnswer(b, { expectStatus: 'SUPPORTABLE' });
  });

  it('reference JSON adapter also answers the pine job with valid shape', async () => {
    const ref = new StoreOneAdapter({ dataDir: join(root, 'data') });
    const a = await ref.evaluate(job);
    assertStoreAnswer(a);
    assert.ok(['SUPPORTABLE', 'UNAVAILABLE', 'REFUSED'].includes(a.status));
  });
});

describe('assertStoreAnswer', () => {
  it('rejects missing contractVersion', () => {
    assert.throws(() => assertStoreAnswer({ status: 'SUPPORTABLE' }));
  });
});
