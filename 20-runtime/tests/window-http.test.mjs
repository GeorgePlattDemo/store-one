import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, cpSync } from 'node:fs';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { windowServer } from '../system/window-http.mjs';
import Adapter from '../adapters/specialty-manufacturer-adapter.mjs';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => JSON.parse(readFileSync(path));
const save = (path, obj) => writeFileSync(path, JSON.stringify(obj));
function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(), 'store-window-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('rebuilding preserves commercial basis while a price edit changes it', t => {
  const cwd = scratch(t);
  for (const f of ['scripts/generate-catalog.mjs', 'scripts/pad-catalog.mjs', 'admin/admin-cli.mjs',
    'lib/catalog-pin.mjs', 'data/price-seeds.json', 'data/generation-rules.json']) cpSync(join(root, f), join(cwd, f));
  const run = (...args) => execFileSync(process.execPath, args, { cwd });
  const dataDir = join(cwd, 'data');
  const check = () => {
    const store = new StoreOneAdapter({ dataDir });
    const manifest = read(join(dataDir, 'MANIFEST.json'));
    assert.equal(store.catalogHash, manifest.catalogHash);
    return { store, manifest };
  };
  function rebuild() {
    run('scripts/generate-catalog.mjs');
    check();
    run('scripts/pad-catalog.mjs');
    return check();
  }
  const a = rebuild(), b = rebuild();
  assert.notEqual(a.manifest.files['catalog.json'], b.manifest.files['catalog.json']);
  assert.equal(a.store.catalogHash, b.store.catalogHash);
  assert.equal(a.store.stockHash, b.store.stockHash);
  run('admin/admin-cli.mjs', 'set-price', a.store.catalog.items[0].sku, '123.45');
  assert.notEqual(a.store.catalogHash, check().store.catalogHash);
});

test('HTTP scope, one visit, changed prices, explicit reprice and service withdrawal', async t => {
  const dir = scratch(t);
  const adapter = new Adapter();
  const connectionsPath = join(dir, 'connections.json');
  const catalog = join(dir, 'catalog.json'), registry = join(dir, 'services.json');
  save(catalog, adapter.catalog);
  save(registry, adapter.servicesDoc);
  save(connectionsPath, { connections: [{ ...adapter.connection,
    catalogRelativePath: relative(root, catalog), serviceRegistryRelativePath: relative(root, registry) }] });
  const server = windowServer(() => new Adapter({ connectionsPath })).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port + '/v1/home-1/window-budget';
  const post = (job, origin = 'http://127.0.0.1:8091') => fetch(url, {
    method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify(job),
  });
  const ask = async job => {
    const r = await post(job);
    assert.equal(r.status, 200);
    const { storeId, answer } = await r.json();
    assert.equal(storeId, 'store-one-specialty-provia-sandbox');
    return answer;
  };
  const [first, , pair] = read(join(root, 'examples/window-pilot.json')).scenarios;
  for (const patch of [{ address: 'private' }, { purpose: 'order' }, { verification: true },
    { qty: 4 }, { services: [] }, { units: [first.job.units[0], ...first.job.units] }]) {
    assert.equal((await post({ ...first.job, ...patch })).status, 400);
  }
  assert.equal((await post(first.job, 'https://example.org')).status, 403);
  const { catalogHash, stockHash, envelopeHash, totalUsd } = await ask(first.job);
  assert.equal(totalUsd, 2310);
  const pinned = { ...pair.job, catalogHash, stockHash, envelopeHash };
  assert.equal((await ask(pinned)).totalUsd, 1490);
  adapter.catalog.items.find(i => i.sku === first.job.sku).unitPriceUsd += 10;
  save(catalog, adapter.catalog);
  assert.equal((await ask(pinned)).refuseCode, 'SPECIALTY_BASIS_CHANGED');
  const fresh = await ask({ ...pair.job, revisionId: 'r3' });
  assert.equal(fresh.totalUsd, 1510);
  assert.ok(!fresh.lines.some(l => l.serviceId === 'FIELD_MEASURE'));
  const install = adapter.servicesDoc.services.find(s => s.id === 'STANDARD_INSTALL_WINDOW');
  install.disposition = 'unavailable';
  save(registry, adapter.servicesDoc);
  assert.equal((await ask(pinned)).refuseCode, 'ENVELOPE_VERSION_MISMATCH');
  const held = await ask(pair.job);
  assert.equal(held.status, 'UNRESOLVED');
  assert.equal(held.totalUsd, undefined);
});

test('private service requires credentials and rejects direct browser requests', async t => {
  const key = 'b'.repeat(64);
  const server = windowServer(undefined, key).listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  assert.equal((await fetch(base + '/healthz')).status, 200);
  const job = read(join(root, 'examples/window-pilot.json')).scenarios[0].job;
  const post = headers => fetch(base + '/v1/home-1/window-budget', {
    method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(job),
  });
  const authorization = 'Bearer ' + key;
  assert.equal((await post({})).status, 403);
  assert.equal((await post({ authorization, origin: 'http://127.0.0.1:8091' })).status, 403);
  assert.equal((await (await post({ authorization })).json()).answer.totalUsd, 2310);
});
