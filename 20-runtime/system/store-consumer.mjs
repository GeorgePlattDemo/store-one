/**
 * System read-only consumer of StorePort (Increment 43).
 *
 * System owns the job definition. Store owns the answer under declared facts.
 * This module does not invent price, stock, or capability. It does not average
 * multi-yard answers. It attributes each response to a named Store.
 */

import { assertStoreAnswer } from '../lib/assert-answer.mjs';
import { readFileSync } from 'node:fs';

/**
 * @typedef {import('../adapters/store-port.mjs').StorePort} StorePort
 */

/**
 * @typedef {{ storeId: string, adapter: StorePort }} StoreRegistration
 */

export class SystemStoreConsumer {
  constructor() {
    /** @type {Map<string, StorePort>} */
    this.stores = new Map();
  }

  /**
   * @param {string} storeId stable id for attribution (e.g. 'store-one', 'partner-a')
   * @param {StorePort} adapter
   */
  registerStore(storeId, adapter) {
    if (!storeId || typeof storeId !== 'string') {
      throw new Error('storeId required');
    }
    if (!adapter || typeof adapter.evaluate !== 'function') {
      throw new Error('adapter must implement StorePort.evaluate');
    }
    this.stores.set(storeId, adapter);
    return this;
  }

  listStoreIds() {
    return [...this.stores.keys()];
  }

  /**
   * Ask one named Store. Read-only: no write-back to catalog or stock.
   * @param {string} storeId
   * @param {object} job
   */
  async askOne(storeId, job) {
    const adapter = this.stores.get(storeId);
    if (!adapter) {
      throw new Error(`unknown store: ${storeId}`);
    }
    const answer = await adapter.evaluate(job);
    assertStoreAnswer(answer);
    return {
      storeId,
      answer,
      receivedAt: new Date().toISOString(),
    };
  }

  /**
   * Ask every registered Store the same job.
   * Returns one attributed result per Store — never merged or averaged.
   * @param {object} job
   * @param {{ storeIds?: string[] }} [opts] limit to a subset
   */
  async askAll(job, opts = {}) {
    const ids = opts.storeIds?.length ? opts.storeIds : this.listStoreIds();
    const results = [];
    for (const storeId of ids) {
      results.push(await this.askOne(storeId, job));
    }
    return results;
  }

  /**
   * Collect pins only (no job evaluation).
   */
  async pinsAll(opts = {}) {
    const ids = opts.storeIds?.length ? opts.storeIds : this.listStoreIds();
    const out = [];
    for (const storeId of ids) {
      const adapter = this.stores.get(storeId);
      if (!adapter) throw new Error(`unknown store: ${storeId}`);
      const pins = await adapter.getPins();
      out.push({ storeId, pins, receivedAt: new Date().toISOString() });
    }
    return out;
  }
}

const HASH = /^sha256:[a-f0-9]{64}$/;
const STATUSES = new Set(['SUPPORTABLE', 'UNRESOLVED', 'REFUSED', 'UNAVAILABLE']);
const ROOT_KEYS = new Set(['contractVersion', 'jobId', 'revisionId', 'status', 'catalogHash', 'stockHash', 'envelopeHash', 'evaluatedAt', 'refuseCode', 'refuseMessage', 'lines', 'totalUsd', 'priceBasis', 'notes']);
const LINE_KEYS = new Set(['sku', 'qty', 'unitPriceUsd', 'lineTotalUsd', 'modeledWorkMinutes']);

export function loadRefuseCodes() {
  return JSON.parse(readFileSync(new URL('../contracts/refuse-codes-v1.json', import.meta.url), 'utf8')).codes;
}

export function loadConfiguredNodes() {
  const manufacturer = JSON.parse(readFileSync(new URL('../contracts/manufacturer-connections-v1.json', import.meta.url), 'utf8'));
  const connectors = JSON.parse(readFileSync(new URL('../../21-interoperability/connectors.json', import.meta.url), 'utf8'));
  const listed = [
    ...(Array.isArray(manufacturer.nodes) ? manufacturer.nodes : []),
    ...connectors.flatMap((row) => Array.isArray(row?.nodes) ? row.nodes : []),
  ];
  const byId = new Map();
  for (const node of listed) {
    if (!node?.nodeId || !node?.baseUrl) continue;
    byId.set(node.nodeId, { ...byId.get(node.nodeId), ...node });
  }
  return [...byId.values()];
}

/** Validate one store-answer-v1 object against the contract and the refuse-code registry. */
export function validateStoreAnswer(answer, refuseCodes = loadRefuseCodes()) {
  const errors = [];
  if (!answer || typeof answer !== 'object' || Array.isArray(answer)) {
    return { ok: false, errors: ['type'], answer };
  }
  if (answer.contractVersion !== 'store-answer-v1') errors.push('contractVersion');
  for (const key of ['jobId', 'revisionId', 'evaluatedAt']) {
    if (typeof answer[key] !== 'string' || !answer[key]) errors.push(key);
  }
  if (!STATUSES.has(answer.status)) errors.push('status');
  for (const key of ['catalogHash', 'stockHash', 'envelopeHash']) {
    if (!HASH.test(answer[key] || '')) errors.push(key);
  }
  if (answer.priceBasis != null && answer.priceBasis !== 'MODELED') errors.push('priceBasis');
  if (answer.status === 'SUPPORTABLE') {
    if (!Array.isArray(answer.lines) || answer.lines.length < 1) errors.push('lines');
    if (typeof answer.totalUsd !== 'number' || !Number.isFinite(answer.totalUsd)) errors.push('totalUsd');
  } else if (typeof answer.refuseCode !== 'string' || !refuseCodes[answer.refuseCode]) {
    errors.push('refuseCode');
  }
  for (const key of Object.keys(answer)) if (!ROOT_KEYS.has(key)) errors.push('extra:' + key);
  if (Array.isArray(answer.notes) && answer.notes.some((note) => typeof note !== 'string')) errors.push('notes');
  if (Array.isArray(answer.lines)) {
    for (const line of answer.lines) {
      if (!line || typeof line !== 'object') { errors.push('line'); continue; }
      if (typeof line.sku !== 'string' || !line.sku) errors.push('line.sku');
      if (typeof line.qty !== 'number' || line.qty < 0 || !Number.isFinite(line.qty)) errors.push('line.qty');
      if (typeof line.unitPriceUsd !== 'number' || typeof line.lineTotalUsd !== 'number') errors.push('line.price');
      for (const key of Object.keys(line)) if (!LINE_KEYS.has(key)) errors.push('line-extra:' + key);
    }
  }
  if (!errors.length) {
    try { assertStoreAnswer(answer); } catch (error) { errors.push(error.message); }
  }
  return { ok: errors.length === 0, errors, answer };
}

/**
 * One round trip per configured node, issued concurrently.
 * Answers are attributed and validated. They are never merged or averaged.
 */
export async function fanOutWorkPackage(workPackage, options = {}) {
  const nodes = options.nodes?.length ? options.nodes : loadConfiguredNodes();
  const transport = options.transport || fetch;
  const refuseCodes = options.refuseCodes || loadRefuseCodes();
  const timeoutMs = options.timeoutMs || 4500;
  const results = await Promise.all(nodes.map(async (node) => {
    const started = performance.now();
    const base = {
      nodeId: node.nodeId,
      displayName: node.displayName || node.nodeId,
      participationLevel: node.participationLevel || null,
      capability: node.participationLevel || null,
      baseUrl: node.baseUrl,
      ok: false,
      latencyMs: 0,
      error: null,
      httpStatus: null,
      answers: [],
      validation: [],
    };
    if (node.participationLevel === 'OFF' && node.offline !== true && options.honorOff === true) {
      base.latencyMs = 0;
      base.error = 'ADMIN_HOLD';
      return base;
    }
    try {
      const response = await transport(new URL('/v1/store-answer', node.baseUrl), {
        method: 'POST',
        redirect: 'error',
        headers: {
          'content-type': 'application/json',
          ...(options.selectProfile ? { 'x-select-profile': '1' } : {}),
        },
        body: JSON.stringify(workPackage),
        signal: AbortSignal.timeout(timeoutMs),
      });
      base.httpStatus = response.status;
      base.latencyMs = Math.round(performance.now() - started);
      if (!response.ok) {
        base.error = 'HTTP_' + response.status;
        return base;
      }
      const payload = await response.json();
      const raw = Array.isArray(payload?.answers) ? payload.answers : [payload];
      base.participationLevel = payload?.participationLevel || base.participationLevel;
      base.capability = base.participationLevel;
      base.answers = raw;
      base.validation = raw.map((answer) => validateStoreAnswer(answer, refuseCodes));
      const bad = base.validation.filter((row) => !row.ok);
      base.ok = bad.length === 0 && raw.length > 0;
      base.error = bad.length ? 'SCHEMA:' + bad.map((row) => row.errors.join(',')).join(';') : null;
      return base;
    } catch (error) {
      base.latencyMs = Math.round(performance.now() - started);
      base.error = error?.name === 'TimeoutError' ? 'TIMEOUT' : (error?.cause?.code || error?.code || error?.message || 'OFFLINE');
      return base;
    }
  }));
  return {
    contractVersion: 'whole-home-comparison-v1',
    policy: 'NO_MERGE_NO_AVERAGE',
    generatedAt: new Date().toISOString(),
    count: results.length,
    nodes: results,
  };
}

/**
 * Present attributed answers for System UI or research view.
 * Does not rank, merge, or invent a combined price.
 *
 * @param {Array<{ storeId: string, answer: object, receivedAt?: string }>} results
 */
export function presentAttributedAnswers(results) {
  return {
    contractVersion: 'system-store-presentation-v1',
    policy: 'NO_MERGE_NO_AVERAGE',
    count: results.length,
    byStore: results.map(({ storeId, answer, receivedAt }) => ({
      storeId,
      status: answer.status,
      refuseCode: answer.refuseCode || null,
      refuseMessage: answer.refuseMessage || null,
      totalUsd: answer.status === 'SUPPORTABLE' ? answer.totalUsd : null,
      lineCount: Array.isArray(answer.lines) ? answer.lines.length : 0,
      catalogHash: answer.catalogHash,
      stockHash: answer.stockHash,
      envelopeHash: answer.envelopeHash,
      priceBasis: answer.priceBasis || null,
      evaluatedAt: answer.evaluatedAt,
      receivedAt: receivedAt || null,
      notes: answer.notes || [],
    })),
  };
}

export default SystemStoreConsumer;
