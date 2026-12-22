/**
 * Lightweight store-answer-v1 shape checks (no npm schema dependency).
 * Used by contract tests and examples.
 */
const STATUSES = new Set(['SUPPORTABLE', 'UNRESOLVED', 'REFUSED', 'UNAVAILABLE']);
const HASH = /^sha256:[a-f0-9]{64}$/;

/**
 * @param {object} a
 * @param {{ expectStatus?: string }} [opts]
 */
export function assertStoreAnswer(a, opts = {}) {
  if (!a || typeof a !== 'object') throw new Error('answer must be object');
  if (a.contractVersion !== 'store-answer-v1') {
    throw new Error(`contractVersion: expected store-answer-v1, got ${a.contractVersion}`);
  }
  for (const k of ['jobId', 'revisionId', 'evaluatedAt']) {
    if (typeof a[k] !== 'string' || !a[k].length) throw new Error(`missing string field: ${k}`);
  }
  if (!STATUSES.has(a.status)) throw new Error(`invalid status: ${a.status}`);
  for (const h of ['catalogHash', 'stockHash', 'envelopeHash']) {
    if (!HASH.test(a[h])) throw new Error(`invalid ${h}: ${a[h]}`);
  }
  if (opts.expectStatus && a.status !== opts.expectStatus) {
    throw new Error(`expected status ${opts.expectStatus}, got ${a.status}`);
  }
  if (a.status === 'SUPPORTABLE') {
    if (!Array.isArray(a.lines) || a.lines.length < 1) throw new Error('SUPPORTABLE requires lines');
    if (typeof a.totalUsd !== 'number') throw new Error('SUPPORTABLE requires totalUsd');
  }
  if (a.status === 'REFUSED' || a.status === 'UNAVAILABLE' || a.status === 'UNRESOLVED') {
    if (typeof a.refuseCode !== 'string' || !a.refuseCode) {
      throw new Error(`${a.status} requires refuseCode`);
    }
  }
  return true;
}

export function summarizeAnswer(label, a) {
  const line = a.lines?.[0];
  return {
    label,
    status: a.status,
    refuseCode: a.refuseCode || null,
    sku: line?.sku || null,
    totalUsd: a.totalUsd ?? null,
    catalogHash: a.catalogHash.slice(0, 18) + '\u2026',
  };
}
