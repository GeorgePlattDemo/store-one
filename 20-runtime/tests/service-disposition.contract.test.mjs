#!/usr/bin/env node
/**
 * Increment 42 — service disposition on demo path.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { assertStoreAnswer } from '../lib/assert-answer.mjs';
import { evaluateServices } from '../lib/service-disposition.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const registry = JSON.parse(
  readFileSync(join(root, 'contracts', 'service-registry-v1.json'), 'utf8')
);
const refuse = JSON.parse(readFileSync(join(root, 'contracts', 'refuse-codes-v1.json'), 'utf8'));

const baseJob = {
  jobId: 'svc-demo',
  revisionId: 'r1',
  materialFamily: 'pine',
  grade: 'select',
  nominal: '1x6',
  lengthIn: 72,
  qty: 1,
};

describe('evaluateServices unit', () => {
  it('empty services ok', () => {
    const r = evaluateServices([], registry, refuse);
    assert.equal(r.ok, true);
    assert.equal(r.lines.length, 0);
  });

  it('unknown service refused', () => {
    const r = evaluateServices(['NOT_A_REAL_SERVICE'], registry, refuse);
    assert.equal(r.ok, false);
    assert.equal(r.refuseCode, 'SERVICE_UNKNOWN');
  });

  it('ASSEMBLY unsupported', () => {
    const r = evaluateServices(['ASSEMBLY'], registry, refuse);
    assert.equal(r.ok, false);
    assert.equal(r.refuseCode, 'SERVICE_UNSUPPORTED');
  });

  it('DELIVERY requires review', () => {
    const r = evaluateServices(['DELIVERY'], registry, refuse);
    assert.equal(r.ok, false);
    assert.equal(r.status, 'UNRESOLVED');
    assert.equal(r.refuseCode, 'SERVICE_REQUIRES_REVIEW');
  });

  it('ACCURATE_CROSSCUT adds priced line and capacity minutes', () => {
    const r = evaluateServices(['ACCURATE_CROSSCUT'], registry, refuse);
    assert.equal(r.ok, true);
    assert.equal(r.lines.length, 1);
    assert.equal(r.lines[0].unitPriceUsd, 10);
    assert.equal(r.serviceMinutes, 8);
  });

  it('included cut can be zero price with non-zero minutes', () => {
    const r = evaluateServices(['COURTESY_ROUGH_CUT'], registry, refuse);
    assert.equal(r.ok, true);
    assert.equal(r.lines[0].unitPriceUsd, 0);
    assert.ok(r.serviceMinutes > 0);
  });
});

describe('StoreOneAdapter service path', () => {
  const store = new StoreOneAdapter({ dataDir: join(root, 'data') });

  it('SUPPORTABLE material + accurate crosscut totals material + service', async () => {
    const a = await store.evaluate({ ...baseJob, services: ['ACCURATE_CROSSCUT'] });
    assertStoreAnswer(a, { expectStatus: 'SUPPORTABLE' });
    assert.ok(a.lines.some((l) => l.kind === 'material'));
    assert.ok(a.lines.some((l) => l.serviceId === 'ACCURATE_CROSSCUT'));
    const mat = a.lines.find((l) => l.kind === 'material');
    assert.equal(a.totalUsd, Math.round((mat.lineTotalUsd + 10) * 100) / 100);
    assert.equal(a.modeledWorkMinutes, 8);
  });

  it('REFUSED SERVICE_UNKNOWN', async () => {
    const a = await store.evaluate({ ...baseJob, services: ['LASER_ENGRAVE'] });
    assertStoreAnswer(a, { expectStatus: 'REFUSED' });
    assert.equal(a.refuseCode, 'SERVICE_UNKNOWN');
  });

  it('REFUSED SERVICE_UNSUPPORTED for ASSEMBLY', async () => {
    const a = await store.evaluate({ ...baseJob, services: ['ASSEMBLY'] });
    assertStoreAnswer(a, { expectStatus: 'REFUSED' });
    assert.equal(a.refuseCode, 'SERVICE_UNSUPPORTED');
  });

  it('UNRESOLVED SERVICE_REQUIRES_REVIEW for DELIVERY', async () => {
    const a = await store.evaluate({ ...baseJob, services: ['DELIVERY'] });
    assertStoreAnswer(a, { expectStatus: 'UNRESOLVED' });
    assert.equal(a.refuseCode, 'SERVICE_REQUIRES_REVIEW');
  });

  it('getPins includes serviceRegistryHash', async () => {
    const pins = await store.getPins();
    assert.match(pins.serviceRegistryHash, /^sha256:[a-f0-9]{64}$/);
  });
});
