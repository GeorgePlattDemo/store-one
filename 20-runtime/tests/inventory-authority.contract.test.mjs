#!/usr/bin/env node
/**
 * Increment 39 — authority and bridge presence.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const repoRoot = join(root, '..');

describe('inventory authority', () => {
  it('authority document exists', () => {
    assert.ok(existsSync(join(root, 'docs', 'INVENTORY-AUTHORITY.md')));
  });

  it('manufacturing-bridge.json declares sources and rules', () => {
    const bridge = JSON.parse(readFileSync(join(root, 'data', 'manufacturing-bridge.json'), 'utf8'));
    assert.equal(bridge.contractVersion, 'manufacturing-bridge-v1');
    assert.ok(bridge.entries.length >= 1);
    assert.ok(bridge.rules.some((r) => /StorePort/i.test(r)));
  });

  it('manufacturing catalog still reads section 09 only when present in repo checkout', () => {
    const path = join(repoRoot, '14-manufacturing-core', 'catalog.mjs');
    if (!existsSync(path)) return;
    const src = readFileSync(path, 'utf8');
    assert.match(src, /09-inventory\/stock\.csv/);
    assert.doesNotMatch(src, /20-runtime\/data/);
  });
});
