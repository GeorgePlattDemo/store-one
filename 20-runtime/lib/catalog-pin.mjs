import { createHash } from 'node:crypto';

// Build time belongs to the artifact. Keep every commercial field, including nested dates.
export function catalogPin({ generatedAt, ...basis }) {
  return jsonPin(basis);
}

export function jsonPin(basis) {
  return 'sha256:' + createHash('sha256').update(JSON.stringify(basis)).digest('hex');
}
