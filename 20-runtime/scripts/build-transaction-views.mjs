#!/usr/bin/env node
/**
 * Build public/transaction.json from SystemStoreConsumer (Increment 44).
 * Requires catalog.json (run npm run generate first).
 */
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SystemStoreConsumer, presentAttributedAnswers } from '../system/store-consumer.mjs';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { PartnerCsvAdapter } from '../adapters/partner-csv-adapter.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const publicDir = join(root, 'public');
const catalogPath = join(root, 'data', 'catalog.json');

const job = {
  jobId: 'public-demo-pine-1x6',
  revisionId: 'r1',
  materialFamily: 'pine',
  grade: 'select',
  nominal: '1x6',
  lengthIn: 96,
  qty: 1,
  services: ['COURTESY_ROUGH_CUT'],
};

async function main() {
  if (!existsSync(catalogPath)) {
    console.error('Missing data/catalog.json — run: npm run generate');
    process.exit(1);
  }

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

  const results = await system.askAll(job);
  const presentation = presentAttributedAnswers(results);

  const payload = {
    contractVersion: 'public-transaction-v1',
    generatedAt: new Date().toISOString(),
    authority: {
      modeled: true,
      liveAi: false,
      productionAuthority: false,
      payment: false,
      note: 'Demonstration only. Simulated suppliers. MODELED prices.',
    },
    job,
    results: results.map(({ storeId, answer, receivedAt }) => ({
      storeId,
      receivedAt,
      answer,
    })),
    presentation,
  };

  mkdirSync(publicDir, { recursive: true });
  const out = join(publicDir, 'transaction.json');
  writeFileSync(out, JSON.stringify(payload, null, 2) + '\n');
  console.log('Wrote', out);
  console.log(
    'Stores:',
    presentation.byStore.map((s) => `${s.storeId}=${s.status}/${s.totalUsd ?? s.refuseCode}`).join(', ')
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
