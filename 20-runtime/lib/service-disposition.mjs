/**
 * Service disposition evaluation against service-registry-v1 (Increment 42).
 * Price rules and capacity consumption are separate fields.
 */

/**
 * @param {string[]} requested — service ids from job.services
 * @param {{ services: Record<string, object> }} registry
 * @param {{ codes: Record<string, string> } | Record<string, string>} refuse
 * @returns {
 *   ok: true,
 *   lines: object[],
 *   notes: string[],
 *   serviceTotalUsd: number,
 *   serviceMinutes: number
 * } | {
 *   ok: false,
 *   status: 'REFUSED' | 'UNRESOLVED',
 *   refuseCode: string,
 *   refuseMessage: string,
 *   notes?: string[]
 * }
 */
export function evaluateServices(requested, registry, refuseCodes) {
  const codes = refuseCodes.codes || refuseCodes;
  const list = Array.isArray(requested) ? requested : [];
  if (list.length === 0) {
    return { ok: true, lines: [], notes: [], serviceTotalUsd: 0, serviceMinutes: 0 };
  }

  const lines = [];
  const notes = [];
  let serviceTotalUsd = 0;
  let serviceMinutes = 0;

  for (const rawId of list) {
    const id = String(rawId || '').trim();
    if (!id) continue;

    const svc = registry.services?.[id];
    if (!svc) {
      return {
        ok: false,
        status: 'REFUSED',
        refuseCode: 'SERVICE_UNKNOWN',
        refuseMessage: codes.SERVICE_UNKNOWN || 'Requested service is not in the Store service registry.',
        notes: [`service=${id}`],
      };
    }

    const d = svc.disposition;
    if (d === 'unsupported') {
      return {
        ok: false,
        status: 'REFUSED',
        refuseCode: 'SERVICE_UNSUPPORTED',
        refuseMessage: codes.SERVICE_UNSUPPORTED || 'Store does not offer this service.',
        notes: [`service=${id}`, `label=${svc.label}`],
      };
    }

    if (d === 'requires_review') {
      return {
        ok: false,
        status: 'UNRESOLVED',
        refuseCode: 'SERVICE_REQUIRES_REVIEW',
        refuseMessage:
          codes.SERVICE_REQUIRES_REVIEW ||
          'Service requires individual review; not auto-answered on this path.',
        notes: [`service=${id}`, `label=${svc.label}`],
      };
    }

    const unit = Number(svc.unitPriceUsd) || 0;
    const minutes = Number(svc.modeledWorkMinutes) || 0;
    const qty = 1;
    const lineTotal = Math.round(unit * qty * 100) / 100;
    serviceTotalUsd = Math.round((serviceTotalUsd + lineTotal) * 100) / 100;
    serviceMinutes += minutes;

    lines.push({
      kind: 'service',
      serviceId: id,
      label: svc.label,
      disposition: d,
      qty,
      unitPriceUsd: unit,
      lineTotalUsd: lineTotal,
      modeledWorkMinutes: minutes,
      capacity: svc.capacity || null,
    });

    notes.push(`service=${id};disposition=${d};capacity=${svc.capacity || 'n/a'}`);
  }

  return { ok: true, lines, notes, serviceTotalUsd, serviceMinutes };
}
