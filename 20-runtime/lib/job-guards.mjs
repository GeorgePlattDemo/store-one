/**
 * Shared job guards for StorePort adapters (Increment 40).
 */

/**
 * @param {unknown} qty
 * @returns {{ ok: true, qty: number } | { ok: false, reason: 'INVALID_QUANTITY' }}
 */
export function normalizeQty(qty) {
  if (qty === undefined || qty === null) {
    return { ok: true, qty: 1 };
  }
  if (typeof qty !== 'number' || !Number.isFinite(qty) || qty <= 0) {
    return { ok: false, reason: 'INVALID_QUANTITY' };
  }
  return { ok: true, qty };
}

/**
 * When a SKU is pinned or selected, its stock length must cover required lengthIn.
 * @param {{ lengthIn?: number | null }} item
 * @param {{ lengthIn?: number }} job
 */
export function stockCoversLength(item, job) {
  if (job.lengthIn == null || item.lengthIn == null) return true;
  return Number(item.lengthIn) >= Number(job.lengthIn);
}
