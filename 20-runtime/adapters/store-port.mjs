/**
 * Store Port — contract every Store implementation must satisfy.
 * Store Zero and Store One both sit behind this shape (when integrated later).
 */

/**
 * @typedef {object} StoreJob
 * @property {string} jobId
 * @property {string} revisionId
 * @property {string} [materialFamily]
 * @property {string} [grade]
 * @property {string} [nominal]
 * @property {number} [lengthIn] finished or required stock length
 * @property {number} [qty]
 * @property {string[]} [operations]
 * @property {string} [sku] optional direct SKU pin
 */

/**
 * @typedef {object} StoreAnswer
 * @property {'store-answer-v1'} contractVersion
 * @property {string} jobId
 * @property {string} revisionId
 * @property {'SUPPORTABLE'|'UNRESOLVED'|'REFUSED'|'UNAVAILABLE'} status
 * @property {string} catalogHash
 * @property {string} stockHash
 * @property {string} envelopeHash
 * @property {string} evaluatedAt
 * @property {string} [refuseCode]
 * @property {string} [refuseMessage]
 * @property {Array<object>} [lines]
 * @property {number} [totalUsd]
 * @property {'MODELED'} [priceBasis]
 * @property {string[]} [notes]
 */

/**
 * @interface StorePort
 */
export class StorePort {
  /**
   * @param {StoreJob} job
   * @returns {Promise<StoreAnswer>}
   */
  async evaluate(job) {
    throw new Error('StorePort.evaluate not implemented');
  }

  /** @returns {Promise<{catalogHash:string, stockHash:string, envelopeHash:string, itemCount:number}>} */
  async getPins() {
    throw new Error('StorePort.getPins not implemented');
  }
}
