#!/usr/bin/env node
/**
 * Same job → three independent Store answers (reference JSON + Partner A + Partner B).
 * Teaching demo for "ask two yards, see why each answered as it did."
 */
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { PartnerCsvAdapter } from '../adapters/partner-csv-adapter.mjs';
import { assertStoreAnswer, summarizeAnswer } from '../lib/assert-answer.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const job = {
  jobId: 'demo-same-job-001',
  revisionId: 'r1',
  materialFamily: 'pine',
  grade: 'select',
  nominal: '1x6',
  lengthIn: 96,
  qty: 1,
};

const stores = [
  { label: 'reference-json', store: new StoreOneAdapter({ dataDir: join(root, 'data') }) },
  {
    label: 'partner-A',
    store: new PartnerCsvAdapter({
      catalogCsvPath: join(root, 'fixtures', 'partner-csv', 'catalog.csv'),
      stockCsvPath: join(root, 'fixtures', 'partner-csv', 'stock.csv'),
    }),
  },
  {
    label: 'partner-B',
    store: new PartnerCsvAdapter({
      catalogCsvPath: join(root, 'fixtures', 'partner-csv-b', 'catalog.csv'),
      stockCsvPath: join(root, 'fixtures', 'partner-csv-b', 'stock.csv'),
    }),
  },
];

console.log('Job:', JSON.stringify(job, null, 2));
console.log('---');

for (const { label, store } of stores) {
  const answer = await store.evaluate(job);
  assertStoreAnswer(answer);
  console.log(JSON.stringify(summarizeAnswer(label, answer), null, 2));
}

console.log('---');
console.log(
  'Independent answers: each row has its own catalogHash and may differ in price or availability.'
);
console.log(
  'This is the Store seam: System owns the job; each Store owns its answer under declared facts.'
);
