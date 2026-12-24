import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

export function hashBytes(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

export function readContractSet(dir = new URL('../contracts/', import.meta.url)) {
  const names = readdirSync(dir).filter((name) => name.endsWith('.json') && name !== 'CONTRACTS-MANIFEST.json').sort();
  const files = {};
  for (const name of names) files[name] = hashBytes(readFileSync(new URL(name, dir)));
  return files;
}

export function checkContractSet(previous, manifest, files) {
  if (!manifest || typeof manifest.contractSet !== 'string' || !manifest.contractSet) return 'VERSION_MISSING';
  const names = Object.keys(files).sort();
  const listed = Object.keys(manifest.files || {}).sort();
  if (names.join('\n') !== listed.join('\n')) return 'FILE_LIST';
  for (const name of names) {
    if (manifest.files[name] !== files[name]) return 'HASH_MISMATCH';
  }
  if (previous && previous.contractSet === manifest.contractSet) {
    const before = Object.keys(previous.files || {}).sort();
    if (before.join('\n') !== listed.join('\n')) return 'VERSION_NOT_BUMPED';
    for (const name of names) {
      if (previous.files[name] !== manifest.files[name]) return 'VERSION_NOT_BUMPED';
    }
  }
  return null;
}
