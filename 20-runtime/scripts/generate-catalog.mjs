#!/usr/bin/env node
/** Generate modeled catalog from data/price-seeds.json. MODELED only. */
import { catalogPin } from '../lib/catalog-pin.mjs';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = join(__dirname, '..', 'data');
mkdirSync(dataDir, { recursive: true });
const seeds = JSON.parse(readFileSync(join(dataDir, 'price-seeds.json'), 'utf8'));
const U = seeds.uplift ?? 1.1;
const money = (n) => Math.round(n * 100) / 100;
const ACTUAL = seeds.actual;
const items = [];
const stock = {};
const sku = (...p) => p.join('-').toUpperCase().replace(/[^A-Z0-9-]/g, '');
const add = (item, oh) => {
  items.push(item);
  stock[item.sku] = { sku: item.sku, onHand: oh, unit: 'each', updatedAt: '2026-12-21T00:00:00.000Z' };
};

const species = [
  ['pine', 'select', 'Pine select S4S'],
  ['poplar', 'clear', 'Poplar clear S4S'],
  ['oak-red', 'select', 'Red oak select S4S'],
  ['cherry', 'select', 'Cherry select S4S'],
];
const noms = ['1x4', '1x6', '1x8', '1x10', '1x12'];
for (const [id, grade, label] of species) {
  for (const nom of noms) {
    const lf = seeds.boardLf[id]?.[nom];
    if (lf == null) continue;
    const [t, w] = ACTUAL[nom];
    for (const lenFt of seeds.boardLengthsFt) {
      if (id === 'cherry' && nom === '1x12' && lenFt === 16) continue;
      if (id === 'oak-red' && nom === '1x4' && lenFt === 6) continue;
      const lengthIn = lenFt * 12;
      const idSku = sku('S1', id, nom, String(lengthIn), '001');
      add({
        sku: idSku, materialFamily: id, grade, description: `${label} ${nom} × ${lenFt} ft`,
        nominal: nom, actualThicknessIn: t, actualWidthIn: w, lengthIn, sellUnit: 'each',
        unitPriceUsd: money(lf * lenFt * U), priceBasis: 'MODELED', cells: ['D-001'],
        operations: ['CROSSCUT', 'RIP', 'MITER_LIMITED', 'DRILL', 'SPOT_ON_LOCATION'], offered: true,
      }, lengthIn >= 168 ? 2 : 12 + (lengthIn % 7));
    }
  }
}
for (const fam of ['spf', 'syp']) {
  for (const [nom, byLen] of Object.entries(seeds.framing)) {
    const [t, w] = ACTUAL[nom];
    for (const [lenFt, seed] of Object.entries(byLen)) {
      const lengthIn = Number(lenFt) * 12;
      const idSku = sku('S1', fam, nom, String(lengthIn), '001');
      add({
        sku: idSku, materialFamily: fam, grade: 'construction',
        description: `${fam.toUpperCase()} construction ${nom} × ${lenFt} ft`,
        nominal: nom, actualThicknessIn: t, actualWidthIn: w, lengthIn, sellUnit: 'each',
        unitPriceUsd: money(seed * U), priceBasis: 'MODELED', cells: ['D-001'],
        operations: nom.startsWith('4x') ? ['CROSSCUT', 'MITER_LIMITED'] : ['CROSSCUT', 'MITER_LIMITED', 'DRILL', 'SPOT_ON_LOCATION'],
        offered: true,
      }, nom.startsWith('4x') ? 6 : 20);
    }
  }
}
for (const [key, desc, price, oh] of [
  ['SHELFPIN-5MM-12', '5 mm shelf pins — 12 pack', 2.6, 40],
  ['SHELFPIN-5MM-100', '5 mm shelf pins — 100 box', 15.2, 8],
  ['SCREW-8X150-110', '#8 × 1-1/2 in wood screw 110 count', 15, 20],
  ['ALCOVE-PACK', 'Alcove hardware pack — pins + screws', 18, 25],
]) {
  const idSku = sku('S1', 'HW', key, '001');
  add({
    sku: idSku, materialFamily: 'hardware', grade: 'kit', description: desc,
    nominal: null, actualThicknessIn: null, actualWidthIn: null, lengthIn: null, sellUnit: 'each',
    unitPriceUsd: money(price * U), priceBasis: 'MODELED', cells: [], operations: [], offered: true,
  }, oh);
}

const catalog = {
  storeId: 'store-one-reference',
  label: 'Store One reference yard (modeled)',
  generatedAt: new Date().toISOString(),
  priceBasis: 'MODELED',
  priceNote: 'Public retail midpoint + 10%. Not a live quote. No named dealer.',
  itemCount: items.length,
  items,
};
const stockDoc = {
  storeId: 'store-one-reference',
  catalogClock: '2026-12-21T00:00:00.000Z',
  note: 'Declared on-hand figures only. Not physical counts.',
  stock,
};
const sha = (o) => 'sha256:' + createHash('sha256').update(JSON.stringify(o)).digest('hex');
writeFileSync(join(dataDir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
writeFileSync(join(dataDir, 'stock.json'), JSON.stringify(stockDoc, null, 2) + '\n');
writeFileSync(join(dataDir, 'MANIFEST.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  catalogHash: catalogPin(catalog),
  files: { 'catalog.json': sha(catalog), 'stock.json': sha(stockDoc) },
  itemCount: items.length,
  pricing: 'MODELED public midpoint + 10%',
}, null, 2) + '\n');
console.log('Generated', items.length, 'SKUs');
