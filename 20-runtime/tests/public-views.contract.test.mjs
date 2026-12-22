#!/usr/bin/env node
/**
 * Increment 44 — public transaction payload shape.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const publicDir = join(root, 'public');

describe('public transaction views', () => {
  it('index.html exists', () => {
    assert.ok(existsSync(join(publicDir, 'index.html')));
  });

  it('demo-transaction.json has required contract fields', () => {
    const data = JSON.parse(readFileSync(join(publicDir, 'demo-transaction.json'), 'utf8'));
    assert.equal(data.contractVersion, 'public-transaction-v1');
    assert.equal(data.authority.productionAuthority, false);
    assert.equal(data.authority.liveAi, false);
    assert.ok(data.job?.jobId);
    assert.ok(Array.isArray(data.results));
    assert.ok(data.results.length >= 2);
    assert.equal(data.presentation.policy, 'NO_MERGE_NO_AVERAGE');
    assert.equal('combinedTotalUsd' in data.presentation, false);
    assert.equal('averageTotalUsd' in data.presentation, false);

    const totals = data.presentation.byStore
      .filter((s) => s.status === 'SUPPORTABLE')
      .map((s) => s.totalUsd);
    assert.ok(new Set(totals).size >= 2, 'demo should show independent yard prices');
  });

  it('build script exists', () => {
    assert.ok(existsSync(join(root, 'scripts', 'build-transaction-views.mjs')));
  });
});
