#!/usr/bin/env node
/** Generate modeled catalog from price-seeds.json and generation-rules.json. MODELED only. */
import { catalogPin } from '../lib/catalog-pin.mjs';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.STORE_DATA || join(__dirname, '..', 'data');
mkdirSync(dataDir, { recursive: true });
const seeds = JSON.parse(readFileSync(join(dataDir, 'price-seeds.json'), 'utf8'));
const rules = JSON.parse(readFileSync(join(dataDir, 'generation-rules.json'), 'utf8'));
const U = seeds.uplift;
const money = (n) => Math.round(n * 100) / 100;
const ACTUAL = seeds.actual;
const items = [];
const stock = {};
const sku = (...p) => p.join('-').toUpperCase().replace(/[^A-Z0-9-]/g, '');
const add = (item, oh) => {
  const onHand = Object.hasOwn(rules.stockOverrides, item.sku) ? rules.stockOverrides[item.sku] : oh;
  items.push(item);
  stock[item.sku] = { sku: item.sku, onHand, unit: 'each', updatedAt: rules.clock };
};

const excluded = new Set(rules.boards.exclusions.map((row) => row.species + '|' + row.nominal + '|' + row.lengthFt));
for (const [id, grade, label] of rules.boards.species) {
  for (const nom of rules.boards.nominals) {
    const lf = seeds.boardLf[id]?.[nom];
    if (lf == null) continue;
    const [t, w] = ACTUAL[nom];
    for (const lenFt of seeds.boardLengthsFt) {
      if (excluded.has(id + '|' + nom + '|' + lenFt)) continue;
      const lengthIn = lenFt * 12;
      const hand = rules.boards.onHand;
      add({
        sku: sku('S1', id, nom, String(lengthIn), '001'), materialFamily: id, grade,
        description: `${label} ${nom} × ${lenFt} ft`,
        nominal: nom, actualThicknessIn: t, actualWidthIn: w, lengthIn, sellUnit: 'each',
        unitPriceUsd: money(lf * lenFt * U), priceBasis: rules.priceBasis, cells: rules.boards.cells,
        operations: rules.boards.operations, offered: true,
      }, lengthIn >= hand.longAtIn ? hand.longCount : hand.base + (lengthIn % hand.modulo));
    }
  }
}
for (const fam of rules.framing.species) {
  for (const [nom, byLen] of Object.entries(seeds.framing)) {
    const [t, w] = ACTUAL[nom];
    const wide = nom.startsWith(rules.framing.widePrefix);
    for (const [lenFt, seed] of Object.entries(byLen)) {
      const lengthIn = Number(lenFt) * 12;
      add({
        sku: sku('S1', fam, nom, String(lengthIn), '001'), materialFamily: fam, grade: rules.framing.grade,
        description: `${fam.toUpperCase()} construction ${nom} × ${lenFt} ft`,
        nominal: nom, actualThicknessIn: t, actualWidthIn: w, lengthIn, sellUnit: 'each',
        unitPriceUsd: money(seed * U), priceBasis: rules.priceBasis, cells: rules.framing.cells,
        operations: wide ? rules.framing.wideOperations : rules.framing.otherOperations,
        offered: true,
      }, wide ? rules.framing.wideOnHand : rules.framing.otherOnHand);
    }
  }
}
for (const [key, desc, price, oh] of rules.hardware) {
  add({
    sku: sku('S1', 'HW', key, '001'), materialFamily: 'hardware', grade: 'kit', description: desc,
    nominal: null, actualThicknessIn: null, actualWidthIn: null, lengthIn: null, sellUnit: 'each',
    unitPriceUsd: money(price * U), priceBasis: rules.priceBasis, cells: [], operations: [], offered: true,
  }, oh);
}

const catalog = {
  storeId: rules.storeId,
  label: rules.label,
  generatedAt: new Date().toISOString(),
  priceBasis: rules.priceBasis,
  priceNote: rules.priceNote,
  itemCount: items.length,
  items,
};
const stockDoc = {
  storeId: rules.storeId,
  catalogClock: rules.clock,
  note: rules.stockNote,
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
  pricing: rules.manifestPricing,
}, null, 2) + '\n');
console.log('Generated', items.length, 'SKUs');
