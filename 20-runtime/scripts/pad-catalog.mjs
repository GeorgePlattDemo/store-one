#!/usr/bin/env node
import { catalogPin } from '../lib/catalog-pin.mjs';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.STORE_DATA || join(__dirname, '..', 'data');
const catalog = JSON.parse(readFileSync(join(dataDir, 'catalog.json'), 'utf8'));
const stockDoc = JSON.parse(readFileSync(join(dataDir, 'stock.json'), 'utf8'));
const seeds = JSON.parse(readFileSync(join(dataDir, 'price-seeds.json'), 'utf8'));
const rules = JSON.parse(readFileSync(join(dataDir, 'generation-rules.json'), 'utf8'));
const money = (n) => Math.round(n * 100) / 100;
const U = seeds.uplift;
function sku(...p) {
  return p.join('-').toUpperCase().replace(/[^A-Z0-9-]/g, '');
}
function onHand(id, computed) {
  return Object.hasOwn(rules.stockOverrides, id) ? rules.stockOverrides[id] : computed;
}
function put(item, count) {
  if (catalog.items.find((row) => row.sku === item.sku)) return;
  catalog.items.push(item);
  stockDoc.stock[item.sku] = {
    sku: item.sku,
    onHand: onHand(item.sku, count),
    unit: 'each',
    updatedAt: rules.clock,
  };
}

for (const sp of rules.framing.species) {
  for (const [nom, byLen] of Object.entries(seeds.framing)) {
    const [t, w] = seeds.actual[nom];
    const wide = nom.startsWith(rules.framing.widePrefix);
    for (const [lenFt, seed] of Object.entries(byLen)) {
      const lengthIn = Number(lenFt) * 12;
      put({
        sku: sku('S1', sp, nom, String(lengthIn), '001'),
        materialFamily: sp,
        grade: rules.framing.grade,
        description: `${sp.toUpperCase()} construction ${nom} × ${lenFt} ft`,
        nominal: nom,
        actualThicknessIn: t,
        actualWidthIn: w,
        lengthIn,
        sellUnit: 'each',
        unitPriceUsd: money(seed * U),
        priceBasis: rules.priceBasis,
        cells: rules.framing.cells,
        operations: wide ? rules.framing.wideOperations : rules.framing.otherOperations,
        offered: true,
      }, wide ? rules.framing.wideOnHand : rules.framing.otherOnHand);
    }
  }
}

const sheets = rules.pad.sheets;
let idx = sheets.startIndex;
for (const [t, seed] of sheets.rows) {
  for (const fam of sheets.families) {
    const id = sku('S1', fam, String(Math.round(t * 1000)), '48X96', String(idx++).padStart(3, '0'));
    put({
      sku: id,
      materialFamily: fam,
      grade: sheets.grade,
      description: `${fam} ${t} × 48 × 96`,
      nominal: `${t}x48x96`,
      actualThicknessIn: t,
      actualWidthIn: sheets.widthIn,
      lengthIn: sheets.lengthIn,
      sellUnit: 'each',
      unitPriceUsd: money(seed * U),
      priceBasis: rules.priceBasis,
      cells: sheets.cells,
      operations: sheets.operations,
      offered: true,
    }, sheets.onHand);
  }
}

for (const row of rules.pad.trim) {
  for (const lenFt of row.lengthsFt) {
    const lengthIn = lenFt * 12;
    put({
      sku: sku('S1', rules.pad.trimSpecies, rules.pad.trimGrade, row.nominal, String(lengthIn), '001'),
      materialFamily: rules.pad.trimSpecies,
      grade: rules.pad.trimGrade,
      description: `Pine select ${row.nominal} × ${lenFt} ft`,
      nominal: row.nominal,
      actualThicknessIn: row.thicknessIn,
      actualWidthIn: row.widthIn,
      lengthIn,
      sellUnit: 'each',
      unitPriceUsd: money(row.lf * lenFt * U),
      priceBasis: rules.priceBasis,
      cells: rules.pad.trimCells,
      operations: rules.pad.trimOperations,
      offered: true,
    }, row.onHand);
  }
}

const extra = rules.pad.extraPine;
for (const nom of extra.nominals) {
  const base = seeds.boardLf[extra.species][nom];
  const dims = seeds.actual[nom];
  for (const lenFt of extra.lengthsFt) {
    const lengthIn = lenFt * 12;
    put({
      sku: sku('S1', extra.species, extra.skuToken, nom, String(lengthIn), extra.suffix),
      materialFamily: extra.species,
      grade: extra.grade,
      description: `Pine standard ${nom} × ${lenFt} ft`,
      nominal: nom,
      actualThicknessIn: dims[0],
      actualWidthIn: dims[1],
      lengthIn,
      sellUnit: 'each',
      unitPriceUsd: money(base * extra.factor * lenFt * U),
      priceBasis: rules.priceBasis,
      cells: extra.cells,
      operations: extra.operations,
      offered: true,
    }, lenFt >= extra.longAtFt ? extra.longOnHand : extra.otherOnHand);
  }
}

catalog.itemCount = catalog.items.length;
catalog.generatedAt = new Date().toISOString();
function sha(o) {
  return 'sha256:' + createHash('sha256').update(JSON.stringify(o)).digest('hex');
}
const ch = sha(catalog);
const sh = sha(stockDoc);
writeFileSync(join(dataDir, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
writeFileSync(join(dataDir, 'stock.json'), JSON.stringify(stockDoc, null, 2) + '\n');
writeFileSync(join(dataDir, 'MANIFEST.json'), JSON.stringify({
  generatedAt: new Date().toISOString(),
  catalogHash: catalogPin(catalog),
  files: { 'catalog.json': ch, 'stock.json': sh },
  itemCount: catalog.itemCount,
  pricing: rules.manifestPricing,
}, null, 2) + '\n');
console.log('items', catalog.itemCount);
console.log(catalogPin(catalog));
console.log(sh);
