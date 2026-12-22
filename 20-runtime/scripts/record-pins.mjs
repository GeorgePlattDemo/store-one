#!/usr/bin/env node
/** Record adapter pins for CI / teaching evidence. MODELED only. */
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { PartnerCsvAdapter } from '../adapters/partner-csv-adapter.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outPath = join(__dirname, '..', 'data', 'CI-PINS.json');

const json = new StoreOneAdapter();
const csv = new PartnerCsvAdapter();
const out = {
  recordedAt: new Date().toISOString(),
  note: 'CI or local pins only. MODELED. No live yard.',
  jsonAdapter: await json.getPins(),
  partnerCsv: await csv.getPins(),
};
writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
