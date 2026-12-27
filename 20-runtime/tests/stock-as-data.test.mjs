// Stock, price and capability changes are data changes. No module in this file is edited by the cases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Store from '../adapters/store-one-adapter.mjs';
import { catalogPin } from '../lib/catalog-pin.mjs';
import { createModel, machineHourlyRate } from '../../14-manufacturing-core/core.mjs';
import { initial } from '../../26-inventory/stock.mjs';
import { launch } from '../../36-api/server.mjs';
import { read } from '../../22-data-model/domain.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const runtime = join(here, '..');
const repo = join(runtime, '..');
const data = join(runtime, 'data');
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const sku = 'S1-SPF-2X4-96-001';

function regenerate(dir) {
  const env = { ...process.env, STORE_DATA: dir };
  execFileSync(process.execPath, [join(runtime, 'scripts/generate-catalog.mjs')], { env });
  execFileSync(process.execPath, [join(runtime, 'scripts/pad-catalog.mjs')], { env });
  execFileSync(process.execPath, [join(runtime, 'admin/admin-cli.mjs'), 'pins'], { env });
}

function copySources() {
  const dir = mkdtempSync(join(tmpdir(), 'store-data-'));
  for (const name of ['price-seeds.json', 'generation-rules.json']) {
    cpSync(join(data, name), join(dir, name));
  }
  return dir;
}

function askSku(store) {
  return store.evaluate({
    jobId: 'stock-data', revisionId: 'r1', sku, materialFamily: 'spf', grade: 'construction',
    nominal: '2x4', lengthIn: 96, qty: 1,
  });
}

test('unchanged seeds regenerate the committed catalog and stock pins', () => {
  const committed = JSON.parse(readFileSync(join(data, 'catalog.json'), 'utf8'));
  const committedStock = JSON.parse(readFileSync(join(data, 'stock.json'), 'utf8'));
  const dir = copySources();
  regenerate(dir);
  const fresh = JSON.parse(readFileSync(join(dir, 'catalog.json'), 'utf8'));
  const stock = JSON.parse(readFileSync(join(dir, 'stock.json'), 'utf8'));
  const manifest = JSON.parse(readFileSync(join(dir, 'MANIFEST.json'), 'utf8'));
  assert.equal(catalogPin(fresh), catalogPin(committed));
  assert.equal(catalogPin(fresh), manifest.catalogHash);
  assert.equal(JSON.stringify(stock), JSON.stringify(committedStock));
  rmSync(dir, { recursive: true, force: true });
});

test('a data-only on-hand change refuses the brace board and moves the stock pin', async () => {
  const dir = copySources();
  const rules = JSON.parse(readFileSync(join(dir, 'generation-rules.json'), 'utf8'));
  rules.stockOverrides[sku] = 0;
  writeFileSync(join(dir, 'generation-rules.json'), JSON.stringify(rules, null, 2) + '\n');
  regenerate(dir);
  const manifest = JSON.parse(readFileSync(join(dir, 'MANIFEST.json'), 'utf8'));
  const store = new Store({ dataDir: dir });
  const pins = await store.getPins();
  const answer = await askSku(store);
  assert.equal(answer.status, 'UNAVAILABLE');
  assert.equal(answer.refuseCode, 'STOCK_UNAVAILABLE');
  assert.equal(answer.totalUsd, undefined);
  assert.equal(pins.stockHash, manifest.files['stock.json']);
  assert.equal(pins.catalogHash, manifest.catalogHash);
  const committed = JSON.parse(readFileSync(join(data, 'stock.json'), 'utf8'));
  assert.notEqual(pins.stockHash, 'sha256:' + createHash('sha256').update(JSON.stringify(committed)).digest('hex'));
  rmSync(dir, { recursive: true, force: true });
});

test('a data-only seed price change reprices the brace board and moves the catalog pin', async () => {
  const dir = copySources();
  const seeds = JSON.parse(readFileSync(join(dir, 'price-seeds.json'), 'utf8'));
  seeds.framing['2x4']['8'] = 9.9;
  writeFileSync(join(dir, 'price-seeds.json'), JSON.stringify(seeds, null, 2) + '\n');
  regenerate(dir);
  const manifest = JSON.parse(readFileSync(join(dir, 'MANIFEST.json'), 'utf8'));
  const store = new Store({ dataDir: dir });
  const answer = await askSku(store);
  const pins = await store.getPins();
  assert.equal(answer.status, 'SUPPORTABLE');
  assert.equal(answer.priceBasis, 'MODELED');
  assert.equal(answer.totalUsd, 10.89);
  assert.equal(pins.catalogHash, manifest.catalogHash);
  assert.notEqual(pins.catalogHash, catalogPin(JSON.parse(readFileSync(join(data, 'catalog.json'), 'utf8'))));
  rmSync(dir, { recursive: true, force: true });
});

test('withdrawing the select profile in data refuses the alcove, and restoring returns the envelope hash', async () => {
  const real = new Store({ selectStock: true });
  const before = await real.getPins();
  const open = await real.evaluate({
    jobId: 'alcove-data', revisionId: 'r1', sku: 'S1-PINE-1X8-120-001', materialFamily: 'pine', grade: 'select',
    nominal: '1x8', lengthIn: 72, qty: 1,
    operations: ['CROSSCUT', 'SPOT_ON_LOCATION', 'MILL_LONGITUDINAL_PROFILE'],
    parentProfiles: [{ mode: 'PARENT_FAR_EDGE_ONLY', removalIn: 0.5, pathLengthIn: 44, totalDepthIn: 0.75 }],
  });
  assert.equal(open.status, 'SUPPORTABLE');
  const dir = mkdtempSync(join(tmpdir(), 'cap-'));
  const contracts = join(dir, 'contracts');
  cpSync(join(runtime, 'contracts'), contracts, { recursive: true });
  const profilePath = join(contracts, 'select-profile.json');
  const profile = JSON.parse(readFileSync(profilePath, 'utf8'));
  profile.registered = false;
  writeFileSync(profilePath, JSON.stringify(profile));
  const withdrawn = new Store({ selectStock: true, contractsDir: contracts });
  const refused = await withdrawn.evaluate({
    jobId: 'alcove-data', revisionId: 'r1', sku: 'S1-PINE-1X8-120-001', materialFamily: 'pine', grade: 'select',
    nominal: '1x8', lengthIn: 72, qty: 1,
    operations: ['CROSSCUT', 'SPOT_ON_LOCATION', 'MILL_LONGITUDINAL_PROFILE'],
    parentProfiles: [{ mode: 'PARENT_FAR_EDGE_ONLY', removalIn: 0.5, pathLengthIn: 44, totalDepthIn: 0.75 }],
  });
  assert.equal(refused.status, 'REFUSED');
  assert.equal(refused.refuseCode, 'OPERATION_NOT_REGISTERED');
  assert.equal(refused.totalUsd, undefined);
  cpSync(join(runtime, 'contracts', 'select-profile.json'), profilePath);
  withdrawn.reload();
  const pins = await withdrawn.getPins();
  assert.equal(pins.envelopeHash, before.envelopeHash);
  const restored = await withdrawn.evaluate({
    jobId: 'alcove-data', revisionId: 'r1', sku: 'S1-PINE-1X8-120-001', materialFamily: 'pine', grade: 'select',
    nominal: '1x8', lengthIn: 72, qty: 1,
    operations: ['CROSSCUT', 'SPOT_ON_LOCATION', 'MILL_LONGITUDINAL_PROFILE'],
    parentProfiles: [{ mode: 'PARENT_FAR_EDGE_ONLY', removalIn: 0.5, pathLengthIn: 44, totalDepthIn: 0.75 }],
  });
  assert.equal(restored.status, 'SUPPORTABLE');
  assert.equal(restored.totalUsd, open.totalUsd);
  rmSync(dir, { recursive: true, force: true });
});

test('model prices and default terms are read from their data files', () => {
  const pricesPath = join(mkdtempSync(join(tmpdir(), 'prices-')), 'model-prices.json');
  mkdirSync(dirname(pricesPath), { recursive: true });
  const prices = JSON.parse(readFileSync(join(repo, '14-manufacturing-core/model-prices.json'), 'utf8'));
  prices.economics.targetGrossMargin = 0.5;
  writeFileSync(pricesPath, JSON.stringify(prices));
  assert.equal(machineHourlyRate(createModel()), 250);
  assert.equal(machineHourlyRate(createModel({ pricesPath })), 400);
  const home = read('../21-interoperability/store.json');
  assert.deepEqual(initial(home, 1).terms, JSON.parse(readFileSync(join(repo, '26-inventory/default-terms.json'), 'utf8')));
});

function alcove(jobId, revision, top, species) {
  const id = (n) => String(n).padStart(2, '0');
  const levels = [12, 24, 36, 45, top];
  const height = 72, span = 45.5 - 1.5, depth = 14, first = 7.25;
  const material = { form: 'board', species, nominalT: 1, nominalW: 8, grade: 'select' };
  const group = (role, finishedWidthIn, parts) => ({
    packageId: 'ALCOVE-' + role + '-PARENTS-8-TO-' + finishedWidthIn,
    material, endCut: { angleDeg: 0 }, finishedWidthIn, parts,
  });
  const uprights = Array.from({ length: 4 }, (_, i) => {
    const partId = 'ALCOVE-UPRIGHT-' + id(i + 1);
    return { partId, lengthIn: height, spots: levels.map((xIn, k) => ({
      featureId: partId + '-SPOT-' + id(k + 1), kind: 'SPOT_ON_LOCATION', xIn,
      acrossWidthRule: 'INSET_FROM_EDGE', insetFromEdgeIn: 1.5,
      toolDiameterIn: 0.1875, fullDiameterDepthIn: 0.1875,
    })) };
  });
  const cutPackages = [group('UPRIGHT', first, uprights)];
  for (const [i, width] of [first, depth - first].entries()) {
    cutPackages.push(group('SHELF', width, levels.map((_, k) => {
      const partId = 'ALCOVE-SHELF-' + id(k + 1) + '-STRIP-' + id(i + 1);
      const part = { partId, lengthIn: span };
      if (width < first) part.edgeProfiles = [{ featureId: partId + '-EDGE',
        kind: 'MILL_LONGITUDINAL_PROFILE', pathLengthIn: span, yIn: width, totalDepthIn: 0.75 }];
      return part;
    })));
  }
  const parts = cutPackages.flatMap((p) => p.parts);
  const lineId = 'ALCOVE-PINS-AND-SCREWS';
  return {
    requestType: 'CUT_PACKAGE_V1', requestId: jobId + '-' + revision,
    demand: { configurationId: jobId, configurationVersion: revision, cutPackages,
      itemLines: [{ lineId, requirementId: lineId, qty: 1 }] },
    manifest: { jobId, revision, boardPartIds: parts.map((p) => p.partId), sheetPackageIds: [],
      featureIds: parts.flatMap((p) => [...(p.spots || []), ...(p.edgeProfiles || [])].map((f) => f.featureId)),
      items: [{ lineId, qty: 1 }], unresolvedRequirements: [] },
  };
}

function braces(jobId, revision, lengthIn) {
  const parts = [1, 2].map((n) => ({
    partId: 'PART-' + n, lengthIn,
    features: [{ featureId: 'SPOT-' + n, kind: 'SPOT_ON_LOCATION', xIn: lengthIn / 2,
      locationRule: 'CENTERED_ON_PART', acrossWidthRule: 'CENTERED_ON_WIDE_FACE' }],
  }));
  return {
    requestType: 'USER_DEFINED_BOARD_V1', requestId: jobId + '-' + revision,
    demand: { title: 'Braces', configurationId: jobId, configurationVersion: revision,
      classId: 'user_defined_board', materialDemand: { species: 'spf', form: 'board', nominalT: 2, nominalW: 4 },
      definedWorkpieceLengthIn: 60, requiredOps: ['MITER_LIMITED', 'SPOT_ON_LOCATION'],
      sawAngleDeg: 30, cutPlane: 'miter-face', datumCMethod: 'REFERENCE_CUT',
      endRelation: 'parallel', lengthDatum: 'long-long-outer-edge',
      declaredSawCuts: parts.length + 1, declaredSpotCount: parts.length, unresolvedConditions: [], parts },
    manifest: { jobId, revision, boardPartIds: parts.map((p) => p.partId), sheetPackageIds: [],
      featureIds: parts.flatMap((p) => p.features.map((f) => f.featureId)), items: [], unresolvedRequirements: [] },
  };
}

function guestBody(play) {
  const jobId = randomUUID();
  const revision = 'r1';
  const definition = play.kind === 'alcove'
    ? alcove(jobId, revision, play.topIn, play.species)
    : braces(jobId, revision, play.lengthIn);
  const fit = definition.requestType === 'CUT_PACKAGE_V1';
  return {
    schema: 'user-1/wood/v1', definition,
    provenance: {
      ...(fit ? {
        sourceReference: 'https://github.com/GeorgePlattDemo/new-system/blob/d2686cd01a52fa1c14a8cc03eed220e63832a294/public/live/system-build-base-8d8a9dd.html',
        datum: 'FROM_BASE', rule: 'DERIVED_FROM_SHELF_ELEVATION',
      } : {}),
      source: 'User-1', status: 'Confirmed', date: '2026-12-24T18:00:00.000Z',
      confidence: 'Owner declaration, not field measured',
      covers: ['measurements', 'operations', 'material', 'datum'],
      definitionHash: hash(definition), previousRequestHash: null,
    },
  };
}

async function postWood(base, play, header) {
  const body = JSON.stringify(guestBody(play));
  const response = await fetch(base + '/v1/home-1/wood-budget', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-wood-request': createHash('sha256').update(body).digest('hex'),
      ...(header ? { 'x-select-profile': '1' } : {}),
    },
    body,
  });
  return response.json();
}

test('the yard wood service, not the requester, chooses the select edition', async (t) => {
  const previous = process.env.SELECT_PROFILE;
  delete process.env.SELECT_PROFILE;
  t.after(() => {
    if (previous === undefined) delete process.env.SELECT_PROFILE;
    else process.env.SELECT_PROFILE = previous;
  });
  const home = read('../21-interoperability/store.json');
  const selected = await launch({ ...home, location: 'YARD-FULL', woodService: 'select' }, ':memory:');
  const plain = await launch({ ...home, location: 'YARD-BASE' }, ':memory:');
  t.after(() => selected.close());
  t.after(() => plain.close());
  const low = await postWood(selected.base, { kind: 'alcove', topIn: 65, species: 'pine' });
  const high = await postWood(selected.base, { kind: 'alcove', topIn: 66, species: 'pine' });
  assert.equal(low.status, 'SUPPORTABLE');
  assert.equal(high.status, 'SUPPORTABLE');
  assert.equal(low.budget.totalCents, 41192);
  assert.equal(high.budget.totalCents, 41192);
  assert.equal(low.priceBasis, 'MODELED');
  assert.equal(low.simulated, true);
  assert.equal(low.physicalRelease, false);
  const cherry = await postWood(selected.base, { kind: 'alcove', topIn: 66, species: 'cherry' });
  assert.equal(cherry.status, 'REFUSED');
  assert.equal(cherry.code, 'INVENTORY_INSUFFICIENT');
  assert.equal(cherry.budget, undefined);
  const brace = await postWood(selected.base, { kind: 'braces', lengthIn: 16 });
  assert.equal(brace.budget.totalCents, 1085);
  assert.equal(brace.nodeId, 'YARD-FULL');
  for (const publication of [{ participationLevel: 'OFF' }, { liveStock: { sku: 'SPF-2X4-8', onHand: 0 } }]) {
    const yard = await launch({ ...home, publication }, ':memory:');
    t.after(() => yard.close());
    const denied = await postWood(yard.base, { kind: 'braces', lengthIn: 16 });
    assert.ok(['REFUSED','UNAVAILABLE'].includes(denied.status));
    assert.equal(denied.budget, undefined);
  }
  const refused = await postWood(plain.base, { kind: 'alcove', topIn: 65, species: 'pine' });
  assert.notEqual(refused.status, 'SUPPORTABLE');
  assert.equal(refused.budget, undefined);
  const header = await postWood(plain.base, { kind: 'alcove', topIn: 65, species: 'pine' }, true);
  assert.notEqual(header.status, 'SUPPORTABLE');
  assert.equal(header.budget, undefined);
});
