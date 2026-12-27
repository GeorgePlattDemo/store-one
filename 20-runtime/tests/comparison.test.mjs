import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../../22-data-model/domain.mjs';
import { database } from '../../23-persistence/db.mjs';
import { initial } from '../../26-inventory/stock.mjs';
import { launch, releaseFor } from '../../36-api/server.mjs';
import { answerEnvelope, answerPackage, acceptPackage, packageApprovalRevision } from '../system/node-answer.mjs';

const home = read('../21-interoperability/store.json');
const selected = { ...home, woodService: 'select' };
const opts = { selectProfile: true, actor: 'a'.repeat(64) };
const brace = {
  schema: 'work-package-v2', revisionId: 'r1', packageId: 'b', kind: 'wood-brace',
  definition: { laborScope: { included: ['crosscut', 'miter'], requested: ['spot'] }, exclusions: ['assembly', 'finish'], grade: 'construction', machining: { quantity: 2, angle: 30, plane: 'miter-face',
    ends: 'parallel', datum: 'long-long-outer-edge', spotXIn: 8 }, species: 'spf', requestedSpecies: 'spf', operations: ['MITER_LIMITED', 'SPOT_ON_LOCATION'],
    geometry: { lengthIn: 16, widthIn: 3.5, thicknessIn: 1.5 }, services: [] },
};
const alcove = {
  schema: 'work-package-v2', revisionId: 'r1', packageId: 'a', kind: 'wood-alcove',
  definition: { laborScope: { included: ['crosscut'], requested: ['spot', 'profile'] }, exclusions: ['install'], grade: 'select', machining: { mode: 'PARENT_FAR_EDGE_ONLY', removalIn: 0.5,
    pathLengthIn: 44, totalDepthIn: 0.75 }, species: 'pine', requestedSpecies: 'pine', services: [],
    operations: ['CROSSCUT', 'SPOT_ON_LOCATION', 'MILL_LONGITUDINAL_PROFILE'],
    providerId: null, geometry: { lengthIn: 72, widthIn: 7.25, thicknessIn: 0.75, openingId:null } },
};

function yard(t) {
  const db = database(':memory:', home, initial(home, Date.now()));
  t.after(() => db.db.close());
  return db;
}
const bound = pkg => ({ schema: 'store-accept-v2', consent: true, package: pkg,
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
  const [offer] = (await answerEnvelope(db, home, pkg, opts)).offers;
  const receipt = await acceptPackage(db, home, { ...bound(pkg), offer }, opts);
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
  const pkg = { schema: 'work-package-v2', revisionId: 'r1', packageId: 's', kind: 'service-referral',
    definition: { laborScope: { included: [], requested: ['ASSEMBLY'] }, exclusions: ['material supply'], providerId: 'triad-assembly', services: ['ASSEMBLY'] } };
  await rejected(db, { ...pkg, definition: { ...pkg.definition, operations: ['MITER_LIMITED'] } });
  const before = db.settings();
  const [offer] = (await answerEnvelope(db, home, pkg, opts)).offers;
  const receipt = await acceptPackage(db, home, { ...bound(pkg), offer }, opts);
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

test('only an unchanged offer can reserve, and its receipt survives duplicate decisions', async t => {
  const db = yard(t);
  const issue = async () => ({ ...bound(brace), offer: (await answerEnvelope(db, home, brace, opts)).offers[0] });
  const decision = await issue();
  async function denied(body, options = opts) {
    const before = snapshot(db);
    const answer = await acceptPackage(db, home, body, options);
    assert.ok(answer.refuseCode);
    assert.deepEqual(snapshot(db), before);
  }
  for (const patch of [{ totalCents: 1 }, { nodeId: 'other' }, { method: 'delivery' }, { terms: {} }, { revisionId: 'r2' }, { expiresAt: '2099' }])
    await denied({ ...decision, offer: { ...decision.offer, ...patch } });
  for (const change of [p => p.definition.grade = 'select', p => p.revisionId = 'r2',
    p => p.definition.geometry.lengthIn++, p => p.definition.machining.angle++, p => p.definition.operations.pop(),
    p => p.definition.exclusions.pop(), p => p.definition.laborScope.requested.push('assembly')]) {
    const pkg = structuredClone(brace);
    change(pkg);
    await denied({ ...decision, ...bound(pkg) });
  }
  assert.equal(decision.offer.terms.E01, db.settings().terms.E01);
  await denied({ ...decision, price: 1 });
  await denied({ ...decision, lookupOnly: true });
  await denied(decision, { actor: 'other' });
  await denied(decision, { ...opts, now: Date.parse(decision.offer.expiresAt) });
  await denied({ ...decision, consent: false });
  db.setParticipation('STOCK_AND_CUT');
  await denied(decision);
  db.setParticipation('FULL_CELL');
  const priced = await issue();
  const settings = db.settings();
  settings.terms.E01 = 'included';
  db.update(settings);
  await denied(priced);
  const terms = await issue();
  db.setOnHand('SPF-2X4-8', 0);
  await denied(terms);
  db.setOnHand('SPF-2X4-8', 5);
  const final = await issue();
  const [one,two] = await Promise.all([1,2].map(() => acceptPackage(db,home,final,opts)));
  assert.ok(one.receiptId);
  assert.deepEqual(one,two);
  assert.equal(snapshot(db).jobs.length,1);
  assert.equal(db.settings().rows.reduce((sum,r) => sum + r.allocated,0),1);
  await denied({ ...final, previewExpiresAt: new Date(Date.now()+30000).toISOString() });
});

test('Owner job rolls back on receipt failure and replays after restart', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'offer-'));
  const open = () => database(join(dir, 'yard.sqlite'), home, initial(home, Date.now()));
  let db = open();
  t.after(() => { db.db.close(); rmSync(dir, { recursive: true }); });
  const pkg = structuredClone(brace);
  pkg.revisionId = 'r16';
  const decision = { ...bound(pkg), offer: (await answerEnvelope(db, home, pkg, opts)).offers[0] };
  assert.ok(decision.offer);
  const before = snapshot(db);
  db.db.exec("CREATE TRIGGER fault BEFORE UPDATE OF receipt ON offers BEGIN SELECT RAISE(ABORT,'fault'); END");
  assert.ok((await acceptPackage(db, home, decision, opts)).refuseCode);
  assert.deepEqual(snapshot(db), before);
  db.db.exec('DROP TRIGGER fault');
  const receipt = await acceptPackage(db, home, decision, opts);
  assert.ok(receipt.receiptId);
  db.db.close();
  db = open();
  assert.deepEqual(await acceptPackage(db, home, { ...decision, lookupOnly: true }, opts), receipt);
  assert.equal(snapshot(db).jobs.length, 1);
  const { demand, manifest } = db.job(receipt.receiptId).input.inquiry;
  assert.equal(manifest.revision, 'r16');
  assert.equal(manifest.jobId, pkg.packageId);
  assert.deepEqual(demand.parts.map(p => [p.lengthIn,p.features[0].xIn]), [[16,8],[16,8]]);
});

test('a nested evaluator change invalidates the release identity', t => {
  const dir = mkdtempSync(join(tmpdir(), 'identity-'));
  t.after(() => rmSync(dir, {recursive:true,force:true}));
  const path = join(dir,'20-runtime','system');
  mkdirSync(path,{recursive:true});
  const root = pathToFileURL(dir+'/');
  writeFileSync(join(path,'node-answer.mjs'),'export const version=1;');
  const first = releaseFor(root);
  writeFileSync(join(path,'node-answer.mjs'),'export const version=2;');
  assert.notEqual(releaseFor(root),first);
});
