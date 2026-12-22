#!/usr/bin/env node
import { catalogPin } from '../lib/catalog-pin.mjs';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = join(__dirname, '..', 'data');

const catalog = JSON.parse(readFileSync(join(dataDir, 'catalog.json'), 'utf8'));
const stockDoc = JSON.parse(readFileSync(join(dataDir, 'stock.json'), 'utf8'));
const money = (n) => Math.round(n * 100) / 100;
const UPLIFT = 1.1;
function sku(...p) {
  return p.join('-').toUpperCase().replace(/[^A-Z0-9-]/g, '');
}
const ACTUAL = {
  '2x4': [1.5, 3.5],
  '2x6': [1.5, 5.5],
  '2x8': [1.5, 7.25],
  '2x10': [1.5, 9.25],
  '2x12': [1.5, 11.25],
  '4x4': [3.5, 3.5],
};
const FRAMING = {
  '2x4': { 14: 8.2 },
  '2x6': { 14: 13.2 },
  '2x8': { 14: 18.5 },
  '2x10': { 14: 26 },
  '2x12': { 14: 34 },
  '4x4': { 14: 22 },
};
for (const sp of ['spf', 'syp']) {
  for (const [nom, byLen] of Object.entries(FRAMING)) {
    for (const [lenFt, seed] of Object.entries(byLen)) {
      const lengthIn = Number(lenFt) * 12;
      const id = sku('S1', sp, nom, String(lengthIn), '001');
      if (catalog.items.find((i) => i.sku === id)) continue;
      const [t, w] = ACTUAL[nom];
      catalog.items.push({
        sku: id,
        materialFamily: sp,
        grade: 'construction',
        description: `${sp.toUpperCase()} construction ${nom} × ${lenFt} ft`,
        nominal: nom,
        actualThicknessIn: t,
        actualWidthIn: w,
        lengthIn,
        sellUnit: 'each',
        unitPriceUsd: money(seed * UPLIFT),
        priceBasis: 'MODELED',
        cells: ['D-001'],
        operations: nom.startsWith('4x')
          ? ['CROSSCUT', 'MITER_LIMITED']
          : ['CROSSCUT', 'MITER_LIMITED', 'DRILL', 'SPOT_ON_LOCATION'],
        offered: true,
      });
      stockDoc.stock[id] = {
        sku: id,
        onHand: 12,
        unit: 'each',
        updatedAt: '2026-12-21T00:00:00.000Z',
      };
    }
  }
}
const more = [
  [0.25, 18],
  [0.375, 24],
  [1.0, 55],
  [0.625, 40],
];
let idx = 10;
for (const [t, seed] of more) {
  for (const fam of ['ply-pine', 'cdx']) {
    const id = sku('S1', fam, String(Math.round(t * 1000)), '48X96', String(idx++).padStart(3, '0'));
    catalog.items.push({
      sku: id,
      materialFamily: fam,
      grade: 'standard',
      description: `${fam} ${t} × 48 × 96`,
      nominal: `${t}x48x96`,
      actualThicknessIn: t,
      actualWidthIn: 96,
      lengthIn: 48,
      sellUnit: 'each',
      unitPriceUsd: money(seed * UPLIFT),
      priceBasis: 'MODELED',
      cells: ['S-001'],
      operations: ['CROSSCUT', 'RIP'],
      offered: true,
    });
    stockDoc.stock[id] = {
      sku: id,
      onHand: 10,
      unit: 'each',
      updatedAt: '2026-12-21T00:00:00.000Z',
    };
  }
}
for (const nom of ['1x2', '1x3']) {
  const dims = nom === '1x2' ? [0.75, 1.5] : [0.75, 2.5];
  const lf = nom === '1x2' ? 0.7 : 1.0;
  for (const lenFt of [8, 10, 12, 16]) {
    const lengthIn = lenFt * 12;
    const id = sku('S1', 'pine', 'select', nom, String(lengthIn), '001');
    if (catalog.items.find((i) => i.sku === id)) continue;
    catalog.items.push({
      sku: id,
      materialFamily: 'pine',
      grade: 'select',
      description: `Pine select ${nom} × ${lenFt} ft`,
      nominal: nom,
      actualThicknessIn: dims[0],
      actualWidthIn: dims[1],
      lengthIn,
      sellUnit: 'each',
      unitPriceUsd: money(lf * lenFt * UPLIFT),
      priceBasis: 'MODELED',
      cells: ['D-001'],
      operations: ['CROSSCUT'],
      offered: true,
    });
    stockDoc.stock[id] = {
      sku: id,
      onHand: 30,
      unit: 'each',
      updatedAt: '2026-12-21T00:00:00.000Z',
    };
  }
}
for (const nom of ['1x4', '1x6', '1x8', '1x10', '1x12']) {
  const base = { '1x4': 1.4, '1x6': 2.1, '1x8': 2.7, '1x10': 3.4, '1x12': 4.1 }[nom];
  const dims = {
    '1x4': [0.75, 3.5],
    '1x6': [0.75, 5.5],
    '1x8': [0.75, 7.25],
    '1x10': [0.75, 9.25],
    '1x12': [0.75, 11.25],
  }[nom];
  for (const lenFt of [6, 14, 18, 20]) {
    const lengthIn = lenFt * 12;
    const id = sku('S1', 'pine', 'standard', nom, String(lengthIn), '002');
    if (catalog.items.find((i) => i.sku === id)) continue;
    catalog.items.push({
      sku: id,
      materialFamily: 'pine',
      grade: 'standard',
      description: `Pine standard ${nom} × ${lenFt} ft`,
      nominal: nom,
      actualThicknessIn: dims[0],
      actualWidthIn: dims[1],
      lengthIn,
      sellUnit: 'each',
      unitPriceUsd: money(base * 0.55 * lenFt * UPLIFT),
      priceBasis: 'MODELED',
      cells: ['D-001'],
      operations: ['CROSSCUT'],
      offered: true,
    });
    stockDoc.stock[id] = {
      sku: id,
      onHand: lenFt >= 18 ? 0 : 18,
      unit: 'each',
      updatedAt: '2026-12-21T00:00:00.000Z',
    };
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
writeFileSync(
  join(dataDir, 'MANIFEST.json'),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      catalogHash: catalogPin(catalog),
      files: { 'catalog.json': ch, 'stock.json': sh },
      itemCount: catalog.itemCount,
      pricing: 'MODELED public midpoint + 10%',
    },
    null,
    2
  ) + '\n'
);
console.log('items', catalog.itemCount);
console.log(catalogPin(catalog));
console.log(sh);
