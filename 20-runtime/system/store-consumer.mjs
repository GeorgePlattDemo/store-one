/**
 * System read-only consumer of StorePort (Increment 43).
 *
 * System owns the job definition. Store owns the answer under declared facts.
 * This module does not invent price, stock, or capability. It does not average
 * multi-yard answers. It attributes each response to a named Store.
 */

import { assertStoreAnswer } from '../lib/assert-answer.mjs';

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
