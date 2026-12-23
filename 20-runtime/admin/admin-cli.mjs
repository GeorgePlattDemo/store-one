#!/usr/bin/env node
/**
 * Store One admin — change prices, stock, and node participation
 * without editing application code.
 *
 * Usage:
 *   node admin/admin-cli.mjs list [--family pine]
 *   node admin/admin-cli.mjs set-price <SKU> <usd>
 *   node admin/admin-cli.mjs set-stock <SKU> <onHand>
 *   node admin/admin-cli.mjs add --family pine --grade select --nominal 1x6 --lengthFt 10 --price 25.50 --onHand 12
 *   node admin/admin-cli.mjs pins
 *   node admin/admin-cli.mjs set-participation <LEVEL>
 *   node admin/admin-cli.mjs node-participation <LEVEL> --db <sqlite> --profile <store.json>
 *   node admin/admin-cli.mjs node-stock <SKU> <onHand> --db <sqlite> --profile <store.json>
 *   node admin/admin-cli.mjs node-capacity <providerId> <serviceId> <remaining> --db <sqlite> --profile <store.json>
 */
import { catalogPin } from '../lib/catalog-pin.mjs';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const participationLevels = ['OFF', 'QUOTE_ONLY', 'STOCK_AND_CUT', 'FULL_CELL', 'SERVICE_PROVIDER'];

const __dirname = dirname(fileURLToPath(import.meta.url));
const dataDir = process.env.STORE_DATA || join(__dirname, '..', 'data');

function load(name) {
  return JSON.parse(readFileSync(join(dataDir, name), 'utf8'));
}
function save(name, obj) {
  writeFileSync(join(dataDir, name), JSON.stringify(obj, null, 2) + '\n');
}
function sha(obj) {
  return 'sha256:' + createHash('sha256').update(JSON.stringify(obj)).digest('hex');
}
function refreshManifest(catalog, stockDoc) {
  const manifest = {
    generatedAt: new Date().toISOString(),
    catalogHash: catalogPin(catalog),
    files: {
      'catalog.json': sha(catalog),
      'stock.json': sha(stockDoc),
    },
    itemCount: catalog.itemCount,
    pricing: 'MODELED public midpoint + 10% (admin may override unit prices)',
  };
  save('MANIFEST.json', manifest);
  return manifest;
}
function flagValue(argv, name) {
  const i = argv.indexOf('--' + name);
  return i >= 0 ? argv[i + 1] : undefined;
}

const [cmd, ...rest] = process.argv.slice(2);

async function openNode(argv) {
  const dbPath = flagValue(argv, 'db');
  const profilePath = flagValue(argv, 'profile');
  if (!dbPath || !profilePath) {
    console.error('node commands require --db and --profile');
    process.exit(1);
  }
  const { database } = await import('../../23-persistence/db.mjs');
  const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
  return database(dbPath, profile, {});
}

if (cmd === 'set-participation') {
  const level = rest[0];
  if (!participationLevels.includes(level)) {
    console.error('participationLevel must be one of ' + participationLevels.join(', '));
    process.exit(1);
  }
  const profile = {
    contractVersion: 'node-profile-v1',
    participationLevel: level,
    updatedAt: new Date().toISOString(),
  };
  save('node-profile.json', profile);
  console.log(JSON.stringify(profile));
  process.exit(0);
}

if (cmd === 'node-participation') {
  const level = rest[0];
  if (!participationLevels.includes(level)) {
    console.error('participationLevel must be one of ' + participationLevels.join(', '));
    process.exit(1);
  }
  const db = await openNode(rest);
  const settings = db.setParticipation(level);
  console.log(JSON.stringify({ participationLevel: settings.participationLevel, version: settings.version }));
  db.db.close();
  process.exit(0);
}

if (cmd === 'node-stock') {
  const [sku, ohStr] = rest;
  const onHand = Number(ohStr);
  if (!sku || !Number.isInteger(onHand)) {
    console.error('node-stock <SKU> <onHand> --db <sqlite> --profile <store.json>');
    process.exit(1);
  }
  const db = await openNode(rest);
  try {
    const row = db.setOnHand(sku, onHand);
    console.log(JSON.stringify({ sku: row.storeSku, onHand: row.onHand, version: db.settings().version }));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  } finally {
    db.db.close();
  }
  process.exit(0);
}

if (cmd === 'node-capacity') {
  const [providerId, serviceId, remainingStr] = rest;
  const remaining = Number(remainingStr);
  if (!providerId || !serviceId || !Number.isInteger(remaining)) {
    console.error('node-capacity <providerId> <serviceId> <remaining> --db <sqlite> --profile <store.json>');
    process.exit(1);
  }
  const db = await openNode(rest);
  try {
    const slot = db.setServiceCapacity(providerId, serviceId, remaining);
    console.log(JSON.stringify(slot));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  } finally {
    db.db.close();
  }
  process.exit(0);
}

const catalog = load('catalog.json');
const stockDoc = load('stock.json');

if (cmd === 'pins') {
  const m = load('MANIFEST.json');
  console.log(JSON.stringify(m, null, 2));
  process.exit(0);
}

if (cmd === 'list') {
  let items = catalog.items;
  const famIdx = rest.indexOf('--family');
  if (famIdx >= 0) items = items.filter((i) => i.materialFamily === rest[famIdx + 1]);
  for (const i of items.slice(0, 50)) {
    const oh = stockDoc.stock[i.sku]?.onHand ?? 0;
    console.log(`${i.sku}\t$${i.unitPriceUsd}\toh=${oh}\t${i.description}`);
  }
  if (items.length > 50) console.log(`… ${items.length - 50} more`);
  process.exit(0);
}

if (cmd === 'set-price') {
  const [sku, priceStr] = rest;
  const price = Number(priceStr);
  const item = catalog.items.find((i) => i.sku === sku);
  if (!item) {
    console.error('SKU not found');
    process.exit(1);
  }
  item.unitPriceUsd = Math.round(price * 100) / 100;
  item.priceBasis = 'MODELED';
  catalog.generatedAt = new Date().toISOString();
  save('catalog.json', catalog);
  const m = refreshManifest(catalog, stockDoc);
  console.log(`Updated ${sku} → $${item.unitPriceUsd}`);
  console.log(m.files['catalog.json']);
  process.exit(0);
}

if (cmd === 'set-stock') {
  const [sku, ohStr] = rest;
  const oh = Number(ohStr);
  if (!stockDoc.stock[sku]) {
    console.error('SKU not in stock file');
    process.exit(1);
  }
  stockDoc.stock[sku].onHand = oh;
  stockDoc.stock[sku].updatedAt = new Date().toISOString();
  stockDoc.catalogClock = stockDoc.stock[sku].updatedAt;
  save('stock.json', stockDoc);
  const m = refreshManifest(catalog, stockDoc);
  console.log(`Updated ${sku} onHand → ${oh}`);
  console.log(m.files['stock.json']);
  process.exit(0);
}

if (cmd === 'add') {
  const arg = {};
  for (let i = 0; i < rest.length; i += 2) {
    const k = rest[i].replace(/^--/, '');
    arg[k] = rest[i + 1];
  }
  const lengthIn = Number(arg.lengthFt) * 12;
  const sku = ['S1', arg.family, arg.grade, arg.nominal, String(lengthIn), 'ADM']
    .join('-')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');
  if (catalog.items.some((i) => i.sku === sku)) {
    console.error('SKU already exists', sku);
    process.exit(1);
  }
  const item = {
    sku,
    materialFamily: arg.family,
    grade: arg.grade,
    description: `${arg.family} ${arg.grade} ${arg.nominal} × ${arg.lengthFt} ft (admin)`,
    nominal: arg.nominal,
    actualThicknessIn: null,
    actualWidthIn: null,
    lengthIn,
    sellUnit: 'each',
    unitPriceUsd: Math.round(Number(arg.price) * 100) / 100,
    priceBasis: 'MODELED',
    cells: ['D-001'],
    operations: ['CROSSCUT'],
    offered: true,
  };
  catalog.items.push(item);
  catalog.itemCount = catalog.items.length;
  catalog.generatedAt = new Date().toISOString();
  stockDoc.stock[sku] = {
    sku,
    onHand: Number(arg.onHand || 0),
    unit: 'each',
    updatedAt: new Date().toISOString(),
  };
  save('catalog.json', catalog);
  save('stock.json', stockDoc);
  const m = refreshManifest(catalog, stockDoc);
  console.log('Added', sku);
  console.log(m.files);
  process.exit(0);
}

console.log(`Unknown or missing command: ${cmd || '(none)'}\nCommands: list | set-price | set-stock | add | pins | set-participation | node-participation | node-stock | node-capacity`);
process.exit(1);
