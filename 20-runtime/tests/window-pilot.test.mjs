import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import Adapter from '../adapters/specialty-manufacturer-adapter.mjs';
import { buildPilot } from '../examples/window-pilot.mjs';

const store = new Adapter();
const fixture = JSON.parse(readFileSync(new URL('../examples/window-pilot.json', import.meta.url)));
const [first, mixed, revised] = fixture.scenarios;
const triple = 'PV-SB-OPT-TRIPLE';
const simple = { sku: first.job.sku, optionSkus: [triple], services: first.job.services };

test('replay the exact offline attributed fixture through StorePort', async () => {
  assert.deepEqual(await buildPilot(), fixture);
  for (const s of fixture.scenarios) {
    assert.equal(s.answer.status, 'SUPPORTABLE');
    assert.equal(s.answer.purpose, 'budget');
    assert.equal(s.answer.priceBasis, 'MODELED');
    assert.equal(s.answer.revisionId, s.job.revisionId);
  }
});

test('per unit, per opening and per visit, including legacy quantity budgets', async () => {
  for (const qty of [1, 3]) {
    const a = await store.evaluate({ ...simple, qty });
    assert.equal(a.totalUsd, 745 * qty + 75);
    assert.deepEqual(a.lines.map(l => l.billingUnit), ['unit', 'unit', 'opening', 'visit']);
    assert.equal(a.modeledWorkMinutes, 120 * qty + 45);
  }
  assert.equal(first.answer.totalUsd, 2310);
  assert.equal(mixed.answer.totalUsd, 2215);
  assert.deepEqual(mixed.answer.lines[1].unitIds, ['U-003', 'U-007']);
  assert.equal(revised.answer.totalUsd, 1490);
  assert.equal(revised.answer.modeledWorkMinutes, 240);
  assert.ok(!revised.answer.lines.some(l => l.serviceId === 'FIELD_MEASURE'));
  assert.equal(revised.answer.totalUsd + first.answer.lines.at(-1).lineTotalUsd, 1565);
});

test('mulled units, per-opening measures and single delivery', async () => {
  const j = structuredClone(first.job);
  j.units[1].openingId = j.units[0].openingId;
  j.services = ['FIELD_MEASURE_PER_OPENING', 'STANDARD_INSTALL_WINDOW', 'DELIVERY'];
  const a = await store.evaluate(j);
  assert.deepEqual(a.lines.map(l => l.qty), [3, 3, 2, 2, 1]);
  assert.equal(a.modeledWorkMinutes, 330);
});

test('a Store waiver preserves work and changes the envelope, never granted by requester', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'window-waiver-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const registry = structuredClone(store.servicesDoc);
  Object.assign(registry.services.find(s => s.id === 'FIELD_MEASURE'),
    { unitPriceUsd: 0, disposition: 'waived' });
  const path = join(dir, 'services.json');
  writeFileSync(path, JSON.stringify(registry));
  const connectionsPath = join(dir, 'connections.json');
  const serviceRegistryRelativePath = relative(fileURLToPath(new URL('../', import.meta.url)), path);
  writeFileSync(connectionsPath, JSON.stringify({ connections: [{ ...store.connection, serviceRegistryRelativePath }] }));
  const alternate = new Adapter({ connectionsPath });
  assert.equal((await store.evaluate({ ...simple, waiveVisit: true })).totalUsd, 820);
  const a = await alternate.evaluate(simple);
  assert.equal(a.totalUsd, 745);
  assert.equal(a.modeledWorkMinutes, 165);
  assert.equal(a.lines.at(-1).disposition, 'waived');
  const stale = await alternate.evaluate({ ...simple, envelopeHash: store.envelopeHash });
  assert.equal(stale.refuseCode, 'ENVELOPE_VERSION_MISMATCH');
  assert.equal(stale.totalUsd, undefined);
});

test('reject incompatible or ambiguous scope without pricing', async () => {
  for (const change of [
    { optionUnits: undefined }, { catalogHash: 'expired' }, { stockHash: 'expired' },
    { qty: 1.5 }, { qty: 2 }, { units: [] }, { optionUnits: {} },
    { optionUnits: { [triple]: ['U-003', 'U-003'] } },
    { optionUnits: { [triple]: ['missing'] } }, { method: 'full-frame' },
    { services: ['FIELD_MEASURE', 'FIELD_MEASURE'] },
    { services: ['FIELD_MEASURE', 'FIELD_MEASURE_PER_OPENING'] },
    { services: ['STANDARD_INSTALL_WINDOW', 'FULL_FRAME_INSTALL_WINDOW'] },
    { optionSkus: [triple, triple] }, { productFamily: 'entry_door' },
    { sku: 'PV-SB-ENTRY-FIBER-3680', method: undefined },
    { verification: 'failed' }, { purpose: 'order' },
  ]) {
    const a = await store.evaluate({ ...first.job, ...change });
    assert.notEqual(a.status, 'SUPPORTABLE', JSON.stringify(change));
    assert.equal(a.totalUsd, undefined);
  }
  assert.equal((await store.evaluate({ productFamily: 'window' })).status, 'UNRESOLVED');
  assert.equal((await store.evaluate({ sku: simple.sku, optionSkus: ['PV-SB-OPT-GLASS-DEC'] })).refuseCode,
    'SPECIALTY_OPTION_NOT_APPLICABLE');
});

test('no dealer credential in supported, refused or incomplete answer', async () => {
  for (const j of [simple, { sku: 'unknown' }, {}]) {
    const a = await store.evaluate({ ...j, dealerAccessCode: 'SECRET-SAMPLE' });
    assert.doesNotMatch(JSON.stringify(a), /SECRET-SAMPLE|dealerAccessCode/i);
  }
});
