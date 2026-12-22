#!/usr/bin/env node
/**
 * Teaching example: System asks multiple Stores the same job (Increment 43).
 */
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SystemStoreConsumer, presentAttributedAnswers } from '../system/store-consumer.mjs';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { PartnerCsvAdapter } from '../adapters/partner-csv-adapter.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const system = new SystemStoreConsumer()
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

const job = {
  jobId: 'system-demo-pine-1x6',
  revisionId: 'r1',
  materialFamily: 'pine',
  grade: 'select',
  nominal: '1x6',
  lengthIn: 96,
  qty: 1,
  services: ['COURTESY_ROUGH_CUT'],
};

const results = await system.askAll(job);
const view = presentAttributedAnswers(results);

console.log(JSON.stringify({ job, presentation: view }, null, 2));
