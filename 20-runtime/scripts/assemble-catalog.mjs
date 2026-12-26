#!/usr/bin/env node
/**
 * Assemble catalog.json from catalog.header.json + catalog.part-*.json
 * then refresh MANIFEST hashes together with stock.json.
 */
import { jsonPin } from '../lib/catalog-pin.mjs';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = join(__dirname, '..', 'data');

const header = JSON.parse(readFileSync(join(dataDir, 'catalog.header.json'), 'utf8'));
const partFiles = readdirSync(dataDir)
  .filter((f) => /^catalog\.part-\d+\.json$/.test(f))
  .sort();

const items = [];
for (const f of partFiles) {
  const part = JSON.parse(readFileSync(join(dataDir, f), 'utf8'));
  items.push(...part.items);
}

const catalog = {
  storeId: header.storeId,
  label: header.label,
  generatedAt: new Date().toISOString(),
  priceBasis: header.priceBasis,
  priceNote: header.priceNote,
  itemCount: items.length,
  items,
};

writeFileSync(join(dataDir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
const stockDoc = JSON.parse(readFileSync(join(dataDir, 'stock.json'), 'utf8'));
const manifest = {
  generatedAt: new Date().toISOString(),
  files: {
    'catalog.json': jsonPin(catalog),
    'stock.json': jsonPin(stockDoc),
  },
  itemCount: catalog.itemCount,
  pricing: 'MODELED public midpoint + 10%',
};
writeFileSync(join(dataDir, 'MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Assembled ${catalog.itemCount} items`);
console.log(manifest.files);
