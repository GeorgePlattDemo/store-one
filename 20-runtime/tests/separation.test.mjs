import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { selectProfileActive } from '../system/node-answer.mjs';
import { woodBudget } from '../system/wood-http.mjs';
import { checkContractSet, readContractSet } from '../system/contract-manifest.mjs';

const manifest = JSON.parse(readFileSync(new URL('../contracts/CONTRACTS-MANIFEST.json', import.meta.url), 'utf8'));

test('the published contract set matches the files', () => {
  const files = readContractSet();
  assert.equal(checkContractSet(null, manifest, files), null);
  assert.equal(manifest.contractSet, 'store-contracts-1');
});

test('a contract change without a version bump fails the manifest check', () => {
  const files = readContractSet();
  const changed = { ...files, 'refuse-codes-v1.json': '0'.repeat(64) };
  assert.equal(checkContractSet(manifest, manifest, changed), 'HASH_MISMATCH');
  const rewritten = { ...manifest, files: changed };
  assert.equal(checkContractSet(manifest, rewritten, changed), 'VERSION_NOT_BUMPED');
  const bumped = { ...rewritten, contractSet: 'store-contracts-2' };
  assert.equal(checkContractSet(manifest, bumped, changed), null);
});

test('SYSTEM_ROOT does not turn on the select profile', () => {
  const root = process.env.SYSTEM_ROOT;
  const profile = process.env.SELECT_PROFILE;
  process.env.SYSTEM_ROOT = '/tmp/not-a-system';
  delete process.env.SELECT_PROFILE;
  try {
    assert.equal(selectProfileActive(false), false);
    assert.equal(selectProfileActive(undefined), false);
    process.env.SELECT_PROFILE = '1';
    assert.equal(selectProfileActive(false), true);
    delete process.env.SELECT_PROFILE;
    assert.equal(selectProfileActive(true), true);
  } finally {
    if (root === undefined) delete process.env.SYSTEM_ROOT;
    else process.env.SYSTEM_ROOT = root;
    if (profile === undefined) delete process.env.SELECT_PROFILE;
    else process.env.SELECT_PROFILE = profile;
  }
});

test('a home envelope is not projected on the wood route', async () => {
  const body = Buffer.from(JSON.stringify({ schema: 'work-package-v1', twin: { schema: 'home-digital-twin-v1' } }));
  const req = {
    headers: { 'x-wood-request': createHash('sha256').update(body).digest('hex') },
    async *[Symbol.asyncIterator]() { yield body; },
  };
  let status = 0;
  await woodBudget(req, (code) => { status = code; }, 'base');
  assert.equal(status, 400);
});

test('runtime code does not import user-1', () => {
  for (const rel of ['../system/wood-http.mjs', '../system/window-http.mjs', '../system/node-answer.mjs']) {
    const text = readFileSync(new URL(rel, import.meta.url), 'utf8');
    const banned = ['user-1', '-main'].join('');
    assert.equal(text.includes(banned), false, rel);
    assert.equal(text.includes('SYSTEM_ROOT'), false, rel);
  }
});
