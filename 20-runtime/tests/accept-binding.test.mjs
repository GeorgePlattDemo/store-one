// Accept is bound to the disclosed package revision and the preview expiry.
// These assertions failed on 40a2842: a made-up revision and a year-2000 expiry
// still reserved the brace.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { launch, release } from '../../36-api/server.mjs';
import { client } from '../../25-network/client.mjs';
import { read, configuration } from '../../22-data-model/domain.mjs';
import { database } from '../../23-persistence/db.mjs';
import { initial } from '../../26-inventory/stock.mjs';
import { acceptPackage } from '../system/node-answer.mjs';
import { packageApprovalRevision } from '../system/accept-binding.mjs';

const home = read('../21-interoperability/store.json');
const NOW = Date.parse('2026-12-24T15:00:00.000Z');
const FUTURE = '2026-12-24T15:15:00.000Z';
const PAST = '2000-01-01T00:00:00.000Z';

function oracle(pkg) {
  const geometry = pkg?.definition?.geometry || {};
  const canonical = {
    schema: 'work-package-v1',
    packageId: pkg?.packageId ?? null,
    kind: pkg?.kind ?? null,
    definition: {
      geometry: {
        lengthIn: geometry.lengthIn ?? null,
        widthIn: geometry.widthIn ?? null,
        thicknessIn: geometry.thicknessIn ?? null,
        openingId: geometry.openingId ?? null,
      },
      species: pkg?.definition?.species ?? null,
      requestedSpecies: pkg?.definition?.requestedSpecies ?? null,
      operations: Array.isArray(pkg?.definition?.operations) ? [...pkg.definition.operations] : [],
      providerId: pkg?.definition?.providerId ?? null,
      services: Array.isArray(pkg?.definition?.services) ? [...pkg.definition.services] : [],
    },
  };
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

const brace = {
  schema: 'work-package-v1',
  packageId: 'home-1:0',
  kind: 'wood-brace',
  definition: {
    geometry: { lengthIn: 16, widthIn: 3.5, thicknessIn: 1.5, openingId: null },
    species: 'spf',
    requestedSpecies: 'spf',
    operations: ['MITER_LIMITED', 'SPOT_ON_LOCATION'],
    providerId: null,
    services: [],
  },
};

const service = {
  schema: 'work-package-v1',
  packageId: 'home-1:svc',
  kind: 'service-referral',
  definition: {
    geometry: { lengthIn: null, widthIn: null, thicknessIn: null, openingId: null },
    species: null,
    requestedSpecies: null,
    operations: [],
    providerId: 'triad-assembly',
    services: ['ASSEMBLY'],
  },
};

function occupancy(db) {
  const settings = db.settings();
  return JSON.stringify({
    jobs: db.list('SELECT data FROM jobs').map((job) => [job.id, job.state]),
    events: db.list('SELECT data FROM events').length,
    stock: settings.rows.map((row) => [row.storeSku, row.onHand, row.allocated]),
    capacity: settings.serviceCapacity,
  });
}

function yard() {
  const config = configuration(home);
  const db = database(':memory:', config, initial(config, NOW));
  return { config, db };
}

function bound(pkg, over = {}) {
  return {
    schema: 'store-accept-v1',
    package: pkg,
    approvalRevision: oracle(pkg),
    previewExpiresAt: FUTURE,
    ...over,
  };
}

test('canonical revision matches the disclosed package and ignores measurements', () => {
  assert.equal(packageApprovalRevision(brace), oracle(brace));
  const withMeasurement = { ...brace, measurements: [{ name: 'length', value: 96 }] };
  assert.equal(packageApprovalRevision(withMeasurement), oracle(brace));
  const changed = { ...brace, definition: { ...brace.definition, species: 'pine' } };
  assert.notEqual(oracle(changed), oracle(brace));
});

test('a correct revision and a future expiry reserves the brace once', async () => {
  const { config, db } = yard();
  const before = occupancy(db);
  const receipt = await acceptPackage(db, config, bound(brace), { now: NOW, release: 'local-test' });
  assert.equal(receipt.status, 'SUPPORTABLE');
  assert.equal(receipt.priceBasis, 'MODELED');
  assert.equal(receipt.totalUsd, 14.31);
  assert.equal(receipt.approvalRevision, oracle(brace));
  assert.equal(receipt.previewExpiresAt, FUTURE);
  assert.ok(receipt.notes.includes('accepted=true'));
  assert.ok(receipt.notes.includes('state=RESERVED'));
  assert.ok(receipt.notes.includes('cents=1431'));
  const jobs = db.list('SELECT data FROM jobs');
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].state, 'RESERVED');
  assert.equal(jobs[0].answer.physicalRelease, false);
  assert.notEqual(occupancy(db), before);
  db.db.close();
});

test('missing, wrong, and expired bindings reserve nothing', async () => {
  const cases = [
    ['missing', { schema: 'store-accept-v1', package: brace }, 'PREVIEW_BINDING_MISSING'],
    ['legacy package only', { package: brace }, 'PREVIEW_BINDING_MISSING'],
    ['made-up names from the observed post', {
      package: brace, previewRevision: 'made-up', previewExpiresAt: PAST,
    }, 'PREVIEW_BINDING_MISSING'],
    ['wrong revision', bound(brace, { approvalRevision: 'a'.repeat(64) }), 'PREVIEW_REVISION_MISMATCH'],
    ['stale package', bound({ ...brace, definition: { ...brace.definition, species: 'pine' } }, {
      approvalRevision: oracle(brace),
    }), 'PREVIEW_REVISION_MISMATCH'],
    ['expired', bound(brace, { previewExpiresAt: PAST }), 'PREVIEW_EXPIRED'],
    ['expiry equal to now', bound(brace, { previewExpiresAt: new Date(NOW).toISOString() }), 'PREVIEW_EXPIRED'],
    ['bad token digest', bound(brace, { previewTokenDigest: 'nope' }), 'PREVIEW_BINDING_MISSING'],
  ];
  for (const [name, body, code] of cases) {
    const { config, db } = yard();
    const before = occupancy(db);
    const receipt = await acceptPackage(db, config, body, { now: NOW, release: 'local-test' });
    assert.equal(receipt.status, 'REFUSED', name);
    assert.equal(receipt.refuseCode, code, name);
    assert.equal(receipt.approvalRevision, undefined, name);
    assert.equal(occupancy(db), before, name);
    db.db.close();
  }
});

test('a bound service accept decrements capacity and a refused one does not', async () => {
  const { config, db } = yard();
  db.setParticipation('SERVICE_PROVIDER');
  const before = occupancy(db);
  const refused = await acceptPackage(db, config, bound(service, { previewExpiresAt: PAST }), { now: NOW, release: 'local-test' });
  assert.equal(refused.refuseCode, 'PREVIEW_EXPIRED');
  assert.equal(occupancy(db), before);
  const receipt = await acceptPackage(db, config, {
    ...bound(service),
    previewTokenDigest: 'b'.repeat(64),
  }, { now: NOW, release: 'local-test' });
  assert.equal(receipt.status, 'SUPPORTABLE');
  assert.equal(receipt.totalUsd, 85);
  assert.equal(receipt.approvalRevision, oracle(service));
  assert.equal(receipt.previewExpiresAt, FUTURE);
  assert.equal(receipt.previewTokenDigest, 'b'.repeat(64));
  assert.equal(db.settings().serviceCapacity['triad-assembly'].ASSEMBLY.remaining, 3);
  assert.notEqual(occupancy(db), before);
  db.db.close();
});

test('quote-only and off still refuse a valid binding without a reservation', async () => {
  for (const level of ['QUOTE_ONLY', 'OFF']) {
    const { config, db } = yard();
    db.setParticipation(level);
    const before = occupancy(db);
    const receipt = await acceptPackage(db, config, bound(brace), { now: NOW, release: 'local-test' });
    assert.equal(receipt.refuseCode, 'ADMIN_HOLD', level);
    assert.equal(receipt.approvalRevision, oracle(brace), level);
    assert.equal(receipt.previewExpiresAt, FUTURE, level);
    assert.equal(occupancy(db), before, level);
    db.db.close();
  }
});

test('the HTTP accept route uses the same binding', async (t) => {
  const app = await launch(home, ':memory:');
  t.after(() => app.close());
  const manager = client(app.base, home.location, app.keys.manager, release);
  const post = (body) => fetch(app.base + '/v1/store-accept', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then((response) => response.json());
  const view = () => manager('/v1/yard');
  const mark = async () => {
    const yardView = await view();
    return JSON.stringify({
      jobs: yardView.jobs.map((job) => job.state),
      allocated: yardView.settings.rows.reduce((sum, row) => sum + row.allocated, 0),
      assembly: yardView.settings.serviceCapacity['triad-assembly'].ASSEMBLY.remaining,
    });
  };
  const before = await mark();
  const refused = await post({ package: brace, previewRevision: 'made-up', previewExpiresAt: PAST });
  assert.equal(refused.refuseCode, 'PREVIEW_BINDING_MISSING');
  assert.equal(await mark(), before);
  const liveExpiry = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  const receipt = await post(bound(brace, { previewExpiresAt: liveExpiry }));
  assert.equal(receipt.status, 'SUPPORTABLE');
  assert.equal(receipt.approvalRevision, oracle(brace));
  assert.equal(receipt.previewExpiresAt, liveExpiry);
  assert.equal(receipt.totalUsd, 14.31);
  const after = await view();
  assert.equal(after.jobs.length, 1);
  assert.equal(after.jobs[0].state, 'RESERVED');
  assert.equal(after.jobs[0].binding.approvalRevision, oracle(brace));
  assert.equal(after.jobs[0].binding.previewExpiresAt, liveExpiry);
  assert.equal(after.jobs[0].binding.targetYard, home.location);
  assert.notEqual(await mark(), before);
});
