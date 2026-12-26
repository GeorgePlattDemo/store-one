import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { randomUUID as key } from 'node:crypto';
import { launch, release } from '../../36-api/server.mjs';
import { client } from '../../25-network/client.mjs';
import { read, configuration, scenarios } from '../../22-data-model/domain.mjs';
import { database } from '../../23-persistence/db.mjs';
import { initial } from '../../26-inventory/stock.mjs';
import { answerPackage } from '../system/node-answer.mjs';
import { fanOutWorkPackage, loadConfiguredNodes, validateStoreAnswer } from '../system/store-consumer.mjs';

const exec = promisify(execFile);
const home = { ...read('../21-interoperability/store.json'), laborMinutes: 400 };
const profilePath = fileURLToPath(new URL('../../21-interoperability/store.json', import.meta.url));
const cli = fileURLToPath(new URL('../admin/admin-cli.mjs', import.meta.url));
const serviceInput = (over = {}) => ({
  project: key(), revision: 1, inquiry: scenarios.brace,
  services: [], method: 'pickup', referral: { providerId: 'triad-assembly', services: ['ASSEMBLY'] }, ...over,
});

test('service acceptance decrements capacity until the refuse code', async (t) => {
  const app = await launch({ ...home, location: 'YARD-SERVICE', name: 'Triad' }, ':memory:');
  t.after(() => app.close());
  const manager = client(app.base, 'YARD-SERVICE', app.keys.manager, release);
  await manager('/v1/publication', { action: 'publish', key: key(), version: 1, preview: false, changes: { participationLevel: 'SERVICE_PROVIDER' } });
  let version = 2;
  for (let i = 0; i < 4; i++) {
    const quoted = await manager('/v1/requests', { action: 'quote', key: key(), input: await serviceInput() });
    assert.equal(quoted.total, 8500);
    const accepted = await manager('/v1/commercial-events', {
      action: 'accept', id: quoted.id, version: quoted.version, key: key(),
      scope: quoted.scope, definition: quoted.definition, consent: true,
    });
    assert.equal(accepted.state, 'RESERVED');
    assert.equal(accepted.serviceReservation.remaining.ASSEMBLY, 3 - i);
    assert.ok(accepted.entries.some((entry) => entry.debit === 'service capacity' && entry.providerId === 'triad-assembly'));
    version = (await manager('/v1/yard')).settings.version;
  }
  const view = await manager('/v1/yard');
  assert.equal(view.settings.serviceCapacity['triad-assembly'].ASSEMBLY.remaining, 0);
  assert.ok(view.events.some((event) => event.serviceReservation?.providerId === 'triad-assembly'));
  const dry = await manager('/v1/requests', { action: 'quote', key: key(), input: await serviceInput() });
  assert.equal(dry.total, null);
  assert.equal(dry.issues[0], 'STOCK_UNAVAILABLE');
  await manager('/v1/publication', {
    action: 'publish', key: key(), version, preview: false,
    changes: { serviceCapacity: { providerId: 'triad-assembly', serviceId: 'ASSEMBLY', remaining: 1 } },
  });
  const restored = await manager('/v1/requests', { action: 'quote', key: key(), input: await serviceInput() });
  assert.equal(restored.total, 8500);
});

test('admin cli edits a provider slot', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cap-'));
  const file = join(dir, 'yard.sqlite');
  const c = configuration(read('../21-interoperability/store.json'));
  const db = database(file, c, initial(c, Date.now()));
  db.db.close();
  const out = await exec(process.execPath, [cli, 'node-capacity', 'triad-assembly', 'ASSEMBLY', '1', '--db', file, '--profile', profilePath]);
  assert.match(out.stdout, /"remaining":1/);
  const again = database(file, c, {});
  assert.equal(again.settings().serviceCapacity['triad-assembly'].ASSEMBLY.remaining, 1);
  again.db.close();
  rmSync(dir, { recursive: true, force: true });
});

test('alcove stays on the reference cell unless select-profile is requested', async () => {
  const c = configuration(home);
  const db = database(':memory:', c, initial(c, Date.now()));
  const alcove = {
    schema: 'work-package-v1', packageId: 'home-1:1', kind: 'wood-alcove',
    definition: { species: 'pine', requestedSpecies: 'pine', geometry: { lengthIn: 72, widthIn: 7.25, thicknessIn: 0.75 }, operations: ['CROSSCUT', 'SPOT_ON_LOCATION', 'MILL_LONGITUDINAL_PROFILE'], services: [] },
  };
  const blocked = await answerPackage(db, c, alcove, {});
  assert.equal(blocked.refuseCode, 'OPERATION_NOT_REGISTERED');
  assert.ok(blocked.notes.includes('routing=reference-cell'));
  const opened = await answerPackage(db, { ...c, woodService: 'select' }, alcove, { selectProfile: true });
  assert.equal(opened.status, 'SUPPORTABLE');
  assert.ok(opened.notes.includes('routing=select-profile'));
  assert.equal(validateStoreAnswer(opened).ok, true);
  const cut = {
    schema: 'work-package-v1', packageId: 'cut-1', kind: 'outdoor',
    definition: { species: 'pine', requestedSpecies: 'pine', geometry: { lengthIn: 96, widthIn: 3.5, thicknessIn: 0.75 }, operations: ['CROSSCUT'], services: [] },
  };
  db.setParticipation('STOCK_AND_CUT');
  const priced = await answerPackage(db, c, cut, {});
  assert.equal(priced.status, 'SUPPORTABLE');
  assert.equal(priced.lines[0].sku, 'S1-PINE-1X4-96-001');
  const brace = { schema: 'work-package-v1', packageId: 'home-1:0', kind: 'wood-brace', definition: { species: 'spf', operations: ['SPOT_ON_LOCATION'] } };
  const refused = await answerPackage(db, c, brace, {});
  assert.equal(refused.refuseCode, 'OPERATION_NOT_REGISTERED');
  db.db.close();
});

test('configured node directory keeps four distinct endpoints', () => {
  const nodes = loadConfiguredNodes();
  assert.deepEqual(nodes.map((node) => node.nodeId), ['yard-full', 'yard-cut', 'yard-quote', 'yard-service']);
  assert.equal(new Set(nodes.map((node) => node.baseUrl)).size, 4);
});

test('fan-out records an offline node without inventing a price', async () => {
  const comparison = await fanOutWorkPackage({ schema: 'work-package-v1', packageId: 'x', kind: 'service-referral', definition: { providerId: 'triad-assembly', services: ['ASSEMBLY'] } }, {
    nodes: [{ nodeId: 'missing', displayName: 'Missing', participationLevel: 'SERVICE_PROVIDER', baseUrl: 'http://127.0.0.1:9' }],
    timeoutMs: 400,
  });
  assert.equal(comparison.policy, 'NO_MERGE_NO_AVERAGE');
  assert.equal(comparison.nodes[0].ok, false);
  assert.equal(comparison.nodes[0].answers.length, 0);
  assert.ok(comparison.nodes[0].latencyMs >= 0);
  assert.equal('combinedTotalUsd' in comparison, false);
});
