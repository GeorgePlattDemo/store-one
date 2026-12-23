import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { randomUUID as key } from 'node:crypto';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { PartnerCsvAdapter } from '../adapters/partner-csv-adapter.mjs';
import { SpecialtyManufacturerAdapter } from '../adapters/specialty-manufacturer-adapter.mjs';
import { ServiceProviderAdapter, evaluateServiceJob } from '../adapters/service-provider-adapter.mjs';
import { assertStoreAnswer } from '../lib/assert-answer.mjs';
import { launch, release } from '../../36-api/server.mjs';
import { client } from '../../25-network/client.mjs';
import { read, scenarios, configuration } from '../../22-data-model/domain.mjs';
import { database } from '../../23-persistence/db.mjs';
import { initial } from '../../26-inventory/stock.mjs';

const exec = promisify(execFile);
const home = read('../21-interoperability/store.json');
const profilePath = fileURLToPath(new URL('../../21-interoperability/store.json', import.meta.url));
const cli = fileURLToPath(new URL('../admin/admin-cli.mjs', import.meta.url));
const input = (over = {}) => ({
  project: key(), revision: 1, inquiry: scenarios.brace,
  services: ['B01', 'E01', 'E07', 'B08'], method: 'pickup', ...over,
});

async function yard(t, config = home) {
  const app = await launch(config, ':memory:');
  t.after(() => app.close());
  return { app, manager: client(app.base, config.location, app.keys.manager, release) };
}

test('adapters refuse cherry-for-pine and keep declared species', async () => {
  const store = new StoreOneAdapter();
  const pine = await store.evaluate({
    jobId: 'pine', revisionId: 'r1', materialFamily: 'pine', grade: 'select', nominal: '1x6', lengthIn: 72, qty: 1,
  });
  assertStoreAnswer(pine, { expectStatus: 'SUPPORTABLE' });
  const swapped = await store.evaluate({
    jobId: 'swap', revisionId: 'r1', sku: pine.lines[0].sku, materialFamily: 'cherry', qty: 1,
  });
  assert.equal(swapped.status, 'REFUSED');
  assert.equal(swapped.refuseCode, 'SPECIES_NOT_OFFERED');
  assert.equal(swapped.lines, undefined);
  assert.ok(swapped.notes.includes('substitution=refused'));

  const partner = new PartnerCsvAdapter();
  const partnerSwap = await partner.evaluate({
    jobId: 'partner-swap', revisionId: 'r1', sku: 'P-PINE-1X6-96', materialFamily: 'cherry', qty: 1,
  });
  assert.equal(partnerSwap.refuseCode, 'SPECIES_NOT_OFFERED');
  assert.equal(partnerSwap.lines, undefined);

  const specialty = new SpecialtyManufacturerAdapter();
  const door = specialty.catalog.items.find((i) => i.productFamily === 'entry_door');
  const familyClash = await specialty.evaluate({
    jobId: 'door', revisionId: 'r1', sku: door.sku, productFamily: 'window', qty: 1, purpose: 'budget',
  });
  assert.equal(familyClash.refuseCode, 'PRODUCT_FAMILY_UNKNOWN');
  specialty.setOnHand(door.sku, 0);
  const none = await specialty.evaluate({
    jobId: 'door-stock', revisionId: 'r1', sku: door.sku, productFamily: 'entry_door', qty: 1, purpose: 'budget',
  });
  assert.equal(none.status, 'UNAVAILABLE');
  assert.equal(none.refuseCode, 'STOCK_UNAVAILABLE');
});

test('service provider prices a declared trade and refuses a board identity', async () => {
  const adapter = new ServiceProviderAdapter();
  const pins = await adapter.getPins();
  assert.match(pins.catalogHash, /^sha256:[a-f0-9]{64}$/);
  const offer = await adapter.evaluate({
    jobId: 'asm', revisionId: 'r1', providerId: 'triad-assembly', services: ['ASSEMBLY'], qty: 1,
  });
  assertStoreAnswer(offer, { expectStatus: 'SUPPORTABLE' });
  assert.equal(offer.totalUsd, 85);
  assert.equal(offer.lines[0].sku, 'ASSEMBLY');
  const same = evaluateServiceJob('triad-assembly', ['ASSEMBLY'], { jobId: 'asm', revisionId: 'r1' });
  assert.equal(same.totalUsd, offer.totalUsd);
  const board = await adapter.evaluate({
    jobId: 'board', revisionId: 'r1', providerId: 'triad-assembly', services: ['ASSEMBLY'], materialFamily: 'pine',
  });
  assert.equal(board.refuseCode, 'SERVICE_UNSUPPORTED');
  assert.ok(board.notes.includes('substitution=refused'));
  adapter.setCapacity('triad-assembly', 'ASSEMBLY', 0);
  const dry = await adapter.evaluate({
    jobId: 'dry', revisionId: 'r1', providerId: 'triad-assembly', services: ['ASSEMBLY'], qty: 1,
  });
  assert.equal(dry.status, 'UNAVAILABLE');
  assert.equal(dry.refuseCode, 'STOCK_UNAVAILABLE');
});

test('node participation, live stock, and referral use the same provider offer', async (t) => {
  const { app, manager: m } = await yard(t);
  const view = () => m('/v1/yard');
  assert.equal((await view()).settings.participationLevel, 'FULL_CELL');
  const priced = await m('/v1/requests', { action: 'quote', input: input(), key: key() });
  assert.equal(priced.total, 1431);
  const referred = await m('/v1/commercial-events', {
    action: 'refer', id: priced.id, version: priced.version, consent: true, key: key(),
  });
  assert.equal(referred.referral.recipient, 'Triad Independent Assembly');
  assert.equal(referred.referral.providerId, 'triad-assembly');
  assert.equal(referred.referral.shared.answer.totalUsd, 85);
  assert.equal(referred.referral.state, 'PENDING');

  await m('/v1/publication', { action: 'publish', key: key(), version: 1, preview: false, changes: { participationLevel: 'QUOTE_ONLY' } });
  const quotedOnly = await m('/v1/requests', { action: 'quote', input: input(), key: key() });
  assert.equal(quotedOnly.total, 1431);
  await assert.rejects(m('/v1/commercial-events', {
    action: 'accept', id: quotedOnly.id, version: quotedOnly.version, key: key(),
    scope: quotedOnly.scope, definition: quotedOnly.definition, consent: true,
  }), /ADMIN_HOLD/);

  await m('/v1/publication', { action: 'publish', key: key(), version: 2, preview: false, changes: { participationLevel: 'OFF' } });
  const off = await m('/v1/requests', { action: 'quote', input: input(), key: key() });
  assert.equal(off.total, null);
  assert.deepEqual(off.issues, ['ADMIN_HOLD']);

  await m('/v1/publication', { action: 'publish', key: key(), version: 3, preview: false, changes: { participationLevel: 'STOCK_AND_CUT' } });
  const cut = await m('/v1/requests', { action: 'quote', input: input(), key: key() });
  assert.equal(cut.total, null);
  assert.deepEqual(cut.issues, ['OPERATION_NOT_REGISTERED']);

  await m('/v1/publication', { action: 'publish', key: key(), version: 4, preview: false, changes: { participationLevel: 'FULL_CELL' } });
  const sku = priced.picks[0].sku;
  await m('/v1/publication', { action: 'publish', key: key(), version: 5, preview: false, changes: { liveStock: { sku, onHand: 0 } } });
  assert.equal((await view()).settings.rows.find((r) => r.storeSku === sku).onHand, 0);
  for (const row of (await view()).settings.rows.filter((r) => r.species === 'spf' && r.nominalT === 2 && r.nominalW === 4)) {
    if (row.onHand !== 0) {
      const version = (await view()).settings.version;
      await m('/v1/publication', { action: 'publish', key: key(), version, preview: false, changes: { liveStock: { sku: row.storeSku, onHand: 0 } } });
    }
  }
  const dry = await m('/v1/requests', { action: 'quote', input: input(), key: key() });
  assert.equal(dry.total, null);

  const serviceVersion = (await view()).settings.version;
  await m('/v1/publication', {
    action: 'publish', key: key(), version: serviceVersion, preview: false, changes: { participationLevel: 'SERVICE_PROVIDER' },
  });
  const bare = await m('/v1/requests', { action: 'quote', input: input({ services: [] }), key: key() });
  assert.equal(bare.total, null);
  assert.deepEqual(bare.issues, ['SERVICE_UNSUPPORTED']);
  const service = await m('/v1/requests', {
    action: 'quote', key: key(),
    input: input({ services: [], referral: { providerId: 'triad-assembly', services: ['ASSEMBLY'] } }),
  });
  assert.equal(service.total, 8500);
  assert.equal(service.state, 'QUOTED');
  assert.deepEqual(service.picks, []);
  const accepted = await m('/v1/commercial-events', {
    action: 'accept', id: service.id, version: service.version, key: key(),
    scope: service.scope, definition: service.definition, consent: true,
  });
  assert.equal(accepted.state, 'RESERVED');
  await assert.rejects(client(app.base, home.location, app.keys.counter, release)('/v1/publication', {
    action: 'publish', key: key(), version: (await view()).settings.version, preview: false,
    changes: { participationLevel: 'OFF' },
  }), /PERMISSION_DENIED/);
});

test('admin cli updates participation and on-hand in the node database', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'node-admin-'));
  const file = join(dir, 'yard.sqlite');
  const c = configuration(home);
  const db = database(file, c, initial(c, Date.now()));
  const sku = db.settings().rows.find((r) => r.species === 'spf').storeSku;
  db.db.close();
  const level = await exec(process.execPath, [cli, 'node-participation', 'QUOTE_ONLY', '--db', file, '--profile', profilePath]);
  assert.match(level.stdout, /QUOTE_ONLY/);
  const stock = await exec(process.execPath, [cli, 'node-stock', sku, '2', '--db', file, '--profile', profilePath]);
  assert.match(stock.stdout, /"onHand":2/);
  const again = database(file, c, {});
  assert.equal(again.participation(), 'QUOTE_ONLY');
  assert.equal(again.settings().rows.find((r) => r.storeSku === sku).onHand, 2);
  again.db.close();
  rmSync(dir, { recursive: true, force: true });
});
