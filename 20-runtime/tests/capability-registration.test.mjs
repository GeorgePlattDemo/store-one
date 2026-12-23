// Isolated yard: the same owner job before, during, and after one registered capability.
// Does not rewrite the reference catalog, stock, manifest, or envelope files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Store from '../adapters/store-one-adapter.mjs';
import { select } from '../../14-manufacturing-core/catalog.mjs';
import { estimate } from '../../14-manufacturing-core/estimate.mjs';
import { allocate } from '../system/select-allocation.mjs';
import { fanOutWorkPackage } from '../system/store-consumer.mjs';

const dataUrl = (name) => new URL('../data/' + name, import.meta.url);
const definition = JSON.parse(readFileSync(new URL('../../20-manufacturing-verification/inquiries.json', import.meta.url), 'utf8'))[2];
const frozenJob = JSON.stringify(definition);
const profile = JSON.parse(readFileSync(new URL('../contracts/select-profile.json', import.meta.url), 'utf8'));
const sku = profile.sku;
const jobHash = createHash('sha256').update(frozenJob).digest('hex');
const plan = estimate(definition, select.edition);
const feature = { mode: 'PARENT_FAR_EDGE_ONLY', removalIn: 0.5, pathLengthIn: 44, totalDepthIn: 0.75 };

function yard(dir, storeId, priceUsd) {
  const catalog = JSON.parse(readFileSync(dataUrl('catalog.json'), 'utf8'));
  const stock = JSON.parse(readFileSync(dataUrl('stock.json'), 'utf8'));
  catalog.storeId = storeId;
  catalog.label = storeId + ' (modeled, isolated)';
  const item = catalog.items.find((row) => row.sku === sku);
  item.unitPriceUsd = priceUsd;
  writeFileSync(join(dir, 'catalog.json'), JSON.stringify(catalog));
  writeFileSync(join(dir, 'stock.json'), JSON.stringify(stock));
  return new Store({ dataDir: dir, selectStock: false });
}

function ask(store, revisionId) {
  return store.evaluate({
    jobId: definition.demand.configurationId,
    revisionId,
    sku,
    materialFamily: 'pine',
    grade: 'select',
    nominal: '1x8',
    lengthIn: 72,
    qty: 1,
    operations: ['CROSSCUT', 'SPOT_ON_LOCATION', 'MILL_LONGITUDINAL_PROFILE'],
    parentProfiles: [feature],
  });
}

test('registering the existing far-edge profile answers the same job, and disabling restores the refusal', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yard-a-'));
  const store = yard(dir, 'yard-fictional-a', 29.7);
  const beforePins = await store.getPins();
  assert.equal(store.envelope.operations.MILL_LONGITUDINAL_PROFILE.registered, false);
  assert.equal(JSON.stringify(definition), frozenJob);

  const before = await ask(store, definition.demand.configurationVersion);
  assert.equal(before.status, 'REFUSED');
  assert.equal(before.refuseCode, 'OPERATION_NOT_REGISTERED');
  assert.equal(before.totalUsd, undefined);
  const blocked = await allocate(
    { jobId: definition.demand.configurationId, revision: definition.demand.configurationVersion, supplier: store.catalog.storeId },
    store, definition, plan,
  );
  assert.equal(blocked.code, 'CAPABILITY_NOT_REGISTERED');
  assert.equal(blocked.budget, undefined);

  const registered = store.registerLongitudinalProfile(profile);
  assert.equal(registered.physicalRelease, false);
  assert.notEqual(registered.envelopeHash, beforePins.envelopeHash);
  assert.equal(store.envelope.operations.MILL_LONGITUDINAL_PROFILE.physicalRelease, false);
  assert.equal(JSON.stringify(definition), frozenJob);
  assert.equal(store.stockDoc.stock[sku].onHand, 13);
  assert.equal(store.catalog.items.find((row) => row.sku === sku).unitPriceUsd, 29.7);

  const after = await ask(store, definition.demand.configurationVersion);
  assert.equal(after.status, 'SUPPORTABLE');
  assert.equal(after.priceBasis, 'MODELED');
  assert.equal(after.totalUsd, 29.7);
  assert.equal(after.lines[0].sku, sku);
  const offer = await allocate(
    { jobId: definition.demand.configurationId, revision: definition.demand.configurationVersion, supplier: store.catalog.storeId },
    store, definition, plan,
  );
  assert.equal(offer.status, 'SUPPORTABLE');
  assert.equal(offer.manufacturing.model.measured, false);
  assert.equal(plan.answer.physicalRelease, false);
  assert.ok(offer.manufacturing.seconds > 0);
  assert.equal(offer.budget.machineCents, plan.audit.hourlyCents);
  assert.equal(offer.offeredOps.includes('MILL_LONGITUDINAL_PROFILE'), true);

  const disabled = store.disableLongitudinalProfile();
  assert.equal(disabled.envelopeHash, beforePins.envelopeHash);
  assert.equal(disabled.catalogHash, beforePins.catalogHash);
  const again = await ask(store, definition.demand.configurationVersion);
  assert.equal(again.status, 'REFUSED');
  assert.equal(again.refuseCode, 'OPERATION_NOT_REGISTERED');
  assert.equal(JSON.stringify(definition), frozenJob);
  rmSync(dir, { recursive: true, force: true });
});

test('a second yard price changes only the material charge', async () => {
  const aDir = mkdtempSync(join(tmpdir(), 'yard-a-'));
  const bDir = mkdtempSync(join(tmpdir(), 'yard-b-'));
  const a = yard(aDir, 'yard-fictional-a', 29.7);
  const b = yard(bDir, 'yard-fictional-b', 31.7);
  a.registerLongitudinalProfile(profile);
  b.registerLongitudinalProfile(profile);
  assert.notEqual(a.catalog.storeId, b.catalog.storeId);
  assert.equal(a.stockDoc.stock[sku].onHand, b.stockDoc.stock[sku].onHand);
  const offerA = await allocate(
    { jobId: definition.demand.configurationId, revision: definition.demand.configurationVersion, supplier: a.catalog.storeId },
    a, definition, plan,
  );
  const offerB = await allocate(
    { jobId: definition.demand.configurationId, revision: definition.demand.configurationVersion, supplier: b.catalog.storeId },
    b, definition, plan,
  );
  assert.equal(offerA.status, 'SUPPORTABLE');
  assert.equal(offerB.status, 'SUPPORTABLE');
  assert.equal(offerA.budget.machineCents, offerB.budget.machineCents);
  assert.equal(offerA.budget.hardwareCents, offerB.budget.hardwareCents);
  const boardQty = offerA.allocations.find((row) => row.kind === 'boards').answer.lines[0].qty;
  assert.equal(offerB.budget.materialCents - offerA.budget.materialCents, Math.round(2 * boardQty * 100));
  assert.equal(JSON.stringify(definition), frozenJob);
  rmSync(aDir, { recursive: true, force: true });
  rmSync(bDir, { recursive: true, force: true });
});

test('registration rejects a wider or physical record and does not hide other refusals', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yard-neg-'));
  const store = yard(dir, 'yard-fictional-a', 29.7);
  assert.throws(() => store.registerLongitudinalProfile({ ...profile, physicalRelease: true }), /CAPABILITY_OUTSIDE_ENVELOPE/);
  assert.throws(() => store.registerLongitudinalProfile({ ...profile, maxRemovalIn: 2 }), /CAPABILITY_OUTSIDE_ENVELOPE/);
  assert.equal(store.envelope.operations.MILL_LONGITUDINAL_PROFILE.registered, false);
  store.registerLongitudinalProfile(profile);

  const pocket = await store.evaluate({
    jobId: definition.demand.configurationId, revisionId: 'r-pocket', sku, qty: 1, lengthIn: 72,
    operations: ['CNC_POCKET'],
  });
  assert.equal(pocket.refuseCode, 'OPERATION_NOT_REGISTERED');

  const walnut = await store.evaluate({
    jobId: definition.demand.configurationId, revisionId: definition.demand.configurationVersion,
    materialFamily: 'walnut', operations: ['CROSSCUT'], qty: 1, lengthIn: 72,
  });
  assert.equal(walnut.refuseCode, 'SPECIES_NOT_OFFERED');

  const noDatum = await store.evaluate({
    jobId: definition.demand.configurationId, revisionId: definition.demand.configurationVersion,
    sku, qty: 1, lengthIn: 72, operations: ['MILL_LONGITUDINAL_PROFILE'],
  });
  assert.equal(noDatum.refuseCode, 'SERVICE_UNSUPPORTED');

  const damaged = structuredClone(definition);
  damaged.manifest.featureIds = damaged.manifest.featureIds.slice(0, -1);
  assert.notEqual(JSON.stringify(damaged), frozenJob);
  const damagedPlan = estimate(damaged, select.edition);
  assert.notEqual(damagedPlan.answer.calculationIdentity, plan.answer.calculationIdentity);

  const r1 = await ask(store, 'economy-1');
  const r2 = await ask(store, 'economy-2');
  assert.equal(r1.status, 'SUPPORTABLE');
  assert.equal(r2.totalUsd, r1.totalUsd);
  assert.notEqual(r2.revisionId, r1.revisionId);
  const staleAccept = r1.totalUsd === r2.totalUsd && r1.revisionId === r2.revisionId;
  assert.equal(staleAccept, false);

  const registeredHash = (await store.getPins()).envelopeHash;
  store.disableLongitudinalProfile();
  const disabledHash = (await store.getPins()).envelopeHash;
  assert.notEqual(disabledHash, registeredHash);
  const stale = registeredHash === disabledHash;
  assert.equal(stale, false);

  assert.notEqual(store.catalog.storeId, 'store-one-reference');
  rmSync(dir, { recursive: true, force: true });
});

test('the last modeled parent is not reserved by a quote, and an unreachable node invents nothing', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'yard-stock-'));
  const store = yard(dir, 'yard-fictional-a', 29.7);
  store.registerLongitudinalProfile(profile);
  store.setOnHand(sku, 1);
  const first = await ask(store, definition.demand.configurationVersion);
  const second = await ask(store, definition.demand.configurationVersion);
  assert.equal(first.status, 'SUPPORTABLE');
  assert.equal(second.status, 'SUPPORTABLE');
  assert.equal(store.stockDoc.stock[sku].onHand, 1);
  store.setOnHand(sku, 0);
  const gone = await ask(store, definition.demand.configurationVersion);
  assert.equal(gone.refuseCode, 'STOCK_UNAVAILABLE');
  assert.equal(gone.totalUsd, undefined);

  const comparison = await fanOutWorkPackage(definition, {
    nodes: [{ nodeId: 'yard-fictional-a', displayName: 'Fictional A', participationLevel: 'FULL_CELL', baseUrl: 'http://127.0.0.1:9' }],
    timeoutMs: 400,
  });
  assert.equal(comparison.nodes[0].ok, false);
  assert.equal(comparison.nodes[0].answers.length, 0);
  assert.equal('combinedTotalUsd' in comparison, false);
  rmSync(dir, { recursive: true, force: true });
});

test('reference files and the unregistered adapter are unchanged by the isolated yards', async () => {
  const before = readFileSync(dataUrl('catalog.json'));
  const stock = readFileSync(dataUrl('stock.json'));
  const envelope = readFileSync(new URL('../contracts/envelope-v1.json', import.meta.url));
  const reference = new Store();
  assert.equal(reference.envelope.operations.MILL_LONGITUDINAL_PROFILE.registered, false);
  assert.equal(reference.catalog.storeId, 'store-one-reference');
  const refused = await reference.evaluate({
    jobId: definition.demand.configurationId, revisionId: definition.demand.configurationVersion,
    sku, qty: 1, lengthIn: 72, operations: ['MILL_LONGITUDINAL_PROFILE'], parentProfiles: [feature],
  });
  assert.equal(refused.refuseCode, 'OPERATION_NOT_REGISTERED');
  assert.equal(readFileSync(dataUrl('catalog.json')).equals(before), true);
  assert.equal(readFileSync(dataUrl('stock.json')).equals(stock), true);
  assert.equal(readFileSync(new URL('../contracts/envelope-v1.json', import.meta.url)).equals(envelope), true);
  assert.equal(jobHash, createHash('sha256').update(frozenJob).digest('hex'));
});
