import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../../22-data-model/domain.mjs';
import { database } from '../../23-persistence/db.mjs';
import { initial } from '../../26-inventory/stock.mjs';
import { launch } from '../../36-api/server.mjs';
import { answerPackage, acceptPackage, packageApprovalRevision } from '../system/node-answer.mjs';

const home = read('../21-interoperability/store.json');
const selected = { ...home, woodService: 'select' };
const opts = { selectProfile: true };
const brace = {
  schema: 'work-package-v1', packageId: 'b', kind: 'wood-brace',
  definition: { species: 'spf', requestedSpecies: 'spf', operations: ['MITER_LIMITED', 'SPOT_ON_LOCATION'],
    geometry: { lengthIn: 16, widthIn: 3.5, thicknessIn: 1.5 }, services: [] },
};
const alcove = {
  schema: 'work-package-v1', packageId: 'a', kind: 'wood-alcove',
  definition: { species: 'pine', requestedSpecies: 'pine', services: [],
    operations: ['CROSSCUT', 'SPOT_ON_LOCATION', 'MILL_LONGITUDINAL_PROFILE'],
    geometry: { lengthIn: 72, widthIn: 7.25, thicknessIn: 0.75 } },
};

function yard(t) {
  const db = database(':memory:', home, initial(home, Date.now()));
  t.after(() => db.db.close());
  return db;
}
const bound = pkg => ({ schema: 'store-accept-v1', package: pkg,
  approvalRevision: packageApprovalRevision(pkg), previewExpiresAt: new Date(Date.now() + 60000).toISOString() });
const snapshot = db => ({ settings: db.settings(), jobs: db.list('SELECT data FROM jobs'),
  events: db.list('SELECT data FROM events') });

async function rejected(db, pkg, config = selected) {
  const before = snapshot(db);
  const preview = await answerPackage(db, config, pkg, opts);
  const receipt = await acceptPackage(db, config, bound(pkg), opts);
  assert.deepEqual(snapshot(db), before);
  for (const answer of [preview, receipt]) {
    assert.ok(['REFUSED', 'UNRESOLVED', 'UNAVAILABLE'].includes(answer.status));
    assert.ok(answer.refuseCode);
    assert.equal(answer.lines, undefined);
    assert.equal(answer.totalUsd, undefined);
  }
}

for (const specimen of [brace, alcove]) {
  for (const [name, change] of Object.entries({
    length: d => d.geometry.lengthIn += 2,
    width: d => d.geometry.widthIn = 5.5,
    thickness: d => d.geometry.thicknessIn = 2,
    cherry: d => d.species = d.requestedSpecies = 'cherry',
    walnut: d => d.species = d.requestedSpecies = 'walnut',
    conflict: d => d.requestedSpecies = 'cherry',
    grade: d => d.grade = 'premium',
    geometry: d => delete d.geometry,
    missing: d => delete d.requestedSpecies,
    operations: d => d.operations = [],
    unregistered: d => d.operations.push('CNC_POCKET'),
    miter: d => d.sawAngleDeg = 46,
    profile: d => d.parentProfiles = [{ removalIn: 2 }],
    spot: d => d.geometry.spotXIn = 3,
    service: d => d.services.push('ASSEMBLY'),
    unresolved: (_, pkg) => pkg.unresolved = [{ fact: 'species' }],
  })) {
    test(specimen.kind + ' rejects ' + name + ' at both gates', async t => {
      const pkg = structuredClone(specimen);
      change(pkg.definition, pkg);
      await rejected(yard(t), pkg);
    });
  }
}

test('96 inches and a spot alone cannot authorize two mitered 16-inch parts', async t => {
  const pkg = structuredClone(brace);
  pkg.definition.geometry.lengthIn = 96;
  pkg.definition.operations = ['SPOT_ON_LOCATION'];
  await rejected(yard(t), pkg);
});

test('yard withdrawal after comparison blocks acceptance without allocation', async t => {
  const db = yard(t);
  for (const pkg of [brace, alcove]) {
    assert.equal((await answerPackage(db, selected, pkg, opts)).status, 'SUPPORTABLE');
  }
  await rejected(db, alcove, { ...home, woodService: 'base' });
  db.setParticipation('STOCK_AND_CUT');
  for (const pkg of [brace, alcove]) await rejected(db, pkg);
});

test('HTTP profile preference cannot register or reserve a profile', async t => {
  for (const config of [home, selected]) {
    const app = await launch(config, ':memory:');
    t.after(() => app.close());
    const post = (route, body) => fetch(app.base + '/v1/store-' + route, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-select-profile': '1' },
      body: JSON.stringify(body),
    }).then(r => r.json());
    const [answer] = (await post('answer', alcove)).answers;
    if (config === home) assert.equal(answer.refuseCode, 'OPERATION_NOT_REGISTERED');
    else assert.equal(answer.totalUsd, 29.70);
    const receipt = await post('accept', bound(alcove));
    assert.equal(receipt.status, 'REFUSED');
    assert.equal(receipt.totalUsd, undefined);
  }
});

test('reservation retains the disclosed scope, customer revision and release hold', async t => {
  const db = yard(t);
  const pkg = { ...brace, revisionId: 'r17' };
  const preview = await answerPackage(db, home, pkg);
  assert.equal(preview.revisionId, 'r17');
  const receipt = await acceptPackage(db, home, bound(pkg));
  assert.equal(receipt.totalUsd, 14.31);
  assert.equal(receipt.revisionId, 'r17');
  const [job] = db.list('SELECT data FROM jobs');
  assert.equal(job.binding.revisionId, 'r17');
  assert.deepEqual(job.binding.definition, pkg.definition);
  assert.equal(job.answer.physicalRelease, false);
  assert.equal(job.input.inquiry.demand.parts[0].lengthIn, pkg.definition.geometry.lengthIn);
  assert.equal(job.input.inquiry.demand.parts[0].features[0].xIn, 8);
});

test('referral carries only the service scope and consumes no board', async t => {
  const db = yard(t);
  db.setParticipation('SERVICE_PROVIDER');
  const pkg = { schema: 'work-package-v1', packageId: 's', kind: 'service-referral',
    definition: { providerId: 'triad-assembly', services: ['ASSEMBLY'] } };
  await rejected(db, { ...pkg, definition: { ...pkg.definition, operations: ['MITER_LIMITED'] } });
  const before = db.settings();
  const receipt = await acceptPackage(db, home, bound(pkg));
  assert.equal(receipt.totalUsd, 85);
  const [job] = db.list('SELECT data FROM jobs');
  assert.deepEqual(job.parts, []);
  assert.deepEqual(job.picks, []);
  assert.equal(job.input.inquiry.demand.materialDemand, undefined);
  assert.equal(job.answer.physicalRelease, false);
  assert.deepEqual(db.settings().rows, before.rows);
  assert.equal(db.settings().serviceCapacity['triad-assembly'].ASSEMBLY.remaining, 3);
});

test('empty stock and stale counts cannot reserve the matching brace', async t => {
  const empty = { ...home, stock: 'empty' };
  const db = database(':memory:', empty, initial(empty, Date.now()));
  t.after(() => db.db.close());
  await rejected(db, brace, empty);
  const stale = database(':memory:', home, initial(home, 1));
  t.after(() => stale.db.close());
  await rejected(stale, brace, home);
});
