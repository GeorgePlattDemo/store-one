#!/usr/bin/env node
/**
 * Specialty manufacturer StorePort adapter (sandbox).
 * Speaks manufacturer product language (series, style, glass, hardware)
 * while answering under the same store-answer-v1 contract as lumber.
 *
 * No live OEM API. MODELED prices only. No production authority.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StorePort } from './store-port.mjs';
import { normalizeQty } from '../lib/job-guards.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function loadJson(abs) {
  return JSON.parse(readFileSync(abs, 'utf8'));
}

function sha256Obj(obj) {
  return 'sha256:' + createHash('sha256').update(JSON.stringify(obj)).digest('hex');
}

// Legacy quantity-only budgets assume one opening per unit. Explicit allocations
// are required for assemblies or for options that cover only some units.
function billingScope(job, primary, qty) {
  const unique = ids => Array.isArray(ids) && ids.every(id =>
    typeof id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(id)) && new Set(ids).size === ids.length;
  const { services = [], optionSkus = [], units, optionUnits } = job;
  if (!unique(services) || !unique(optionSkus)) return null;
  for (const field of ['series', 'style', 'productFamily']) {
    if (job[field] !== undefined && job[field] !== primary[field]) return null;
  }
  if (services.includes('FIELD_MEASURE') && services.includes('FIELD_MEASURE_PER_OPENING')) return null;
  const standard = services.includes('STANDARD_INSTALL_WINDOW');
  const full = services.includes('FULL_FRAME_INSTALL_WINDOW');
  if (standard && full) return null;
  if (job.method !== undefined && (primary.productFamily !== 'window' ||
      !['insert', 'full-frame'].includes(job.method) ||
      (standard && job.method !== 'insert') || (full && job.method !== 'full-frame'))) return null;
  if (units === undefined) return optionUnits === undefined ? { openingCount: qty } : null;
  if (!Array.isArray(units) || units.length !== qty ||
      !unique(units.map(u => u?.unitId)) || !units.every(u => unique([u.openingId]))) return null;
  const ids = new Set(units.map(u => u.unitId));
  if (optionSkus.length && optionUnits === undefined) return null;
  if (optionUnits !== undefined) {
    if (!optionUnits || typeof optionUnits !== 'object' || Array.isArray(optionUnits) ||
        Object.keys(optionUnits).length !== optionSkus.length) return null;
    for (const sku of optionSkus) {
      const targets = optionUnits[sku];
      if (!Object.hasOwn(optionUnits, sku) || !unique(targets) || !targets.length ||
          !targets.every(id => ids.has(id))) return null;
    }
  }
  return { openingCount: new Set(units.map(u => u.openingId)).size };
}

export class SpecialtyManufacturerAdapter extends StorePort {
  /**
   * @param {{ connectionId?: string, dataDir?: string }} [options]
   */
  constructor(options = {}) {
    super();
    this.connectionId = options.connectionId || 'provia-sandbox';
    this.connectionsPath =
      options.connectionsPath || join(root, 'contracts', 'manufacturer-connections-v1.json');
    this.reload();
  }

  reload() {
    this.connectionsDoc = loadJson(this.connectionsPath);
    this.connection = this.connectionsDoc.connections.find(
      (c) => c.connectionId === this.connectionId
    );
    if (!this.connection) {
      throw new Error(`Unknown manufacturer connection: ${this.connectionId}`);
    }
    this.catalog = loadJson(join(root, this.connection.catalogRelativePath));
    this.servicesDoc = loadJson(join(root, this.connection.serviceRegistryRelativePath));
    this.refuse = loadJson(join(root, 'contracts', 'refuse-codes-v1.json')).codes;
    this.availability = Object.fromEntries(
      this.catalog.items.filter((i) => i.offered).map((i) => [i.sku, 1000])
    );
    this.stockTouched = false;
    this.envelope = {
      kind: 'specialty-manufacturer-sandbox',
      billingVersion: 'specialty-billing-v1',
      serviceHash: sha256Obj(this.servicesDoc),
      connectionId: this.connectionId,
      liveApi: false,
      productionAuthority: false,
    };

    this.catalogHash = sha256Obj(this.catalog);
    this.rehashStock();
    this.envelopeHash = sha256Obj(this.envelope);
  }

  rehashStock() {
    this.stockHash = sha256Obj(this.stockTouched
      ? {
        connectionId: this.connectionId,
        availability: this.availability,
        basis: 'SANDBOX_MODELED_ON_HAND',
      }
      : {
        connectionId: this.connectionId,
        availability: 'SANDBOX_ALWAYS_AVAILABLE',
        note: 'Sandbox specialty items are treated as orderable under MODELED terms only.',
      });
  }

  setOnHand(sku, onHand) {
    if (!Object.hasOwn(this.availability, sku)) {
      const error = new Error('SPECIALTY_SKU_NOT_FOUND');
      error.refuseCode = 'SPECIALTY_SKU_NOT_FOUND';
      throw error;
    }
    if (!Number.isInteger(onHand) || onHand < 0) {
      const error = new Error('INVALID_QUANTITY');
      error.refuseCode = 'INVALID_QUANTITY';
      throw error;
    }
    this.availability[sku] = onHand;
    this.stockTouched = true;
    this.rehashStock();
    return this.stockHash;
  }

  async getPins() {
    return {
      catalogHash: this.catalogHash,
      stockHash: this.stockHash,
      envelopeHash: this.envelopeHash,
      itemCount: this.catalog.items.length,
      source: 'specialty-manufacturer',
      connectionId: this.connectionId,
      liveApi: false,
    };
  }

  findPrimary(job) {
    if (job.sku) {
      return this.catalog.items.find((i) => i.sku === job.sku && i.offered) || null;
    }
    const family = job.productFamily;
    if (!family) return null;
    return (
      this.catalog.items.find(
        (i) =>
          i.offered &&
          i.productFamily === family &&
          (!job.series || i.series === job.series) &&
          (!job.style || i.style === job.style)
      ) || null
    );
  }

  resolveOptions(job, primary, qty) {
    const lines = [];
    let total = 0;
    const optionSkus = job.optionSkus || [];
    for (const sku of optionSkus) {
      const opt = this.catalog.items.find((i) => i.sku === sku && i.productFamily === 'option');
      if (!opt?.offered) {
        return { ok: false, code: 'SPECIALTY_SKU_NOT_FOUND', sku };
      }
      if (opt.billingUnit !== 'unit' || !opt.appliesToSkus?.includes(primary.sku)) {
        return { ok: false, code: 'SPECIALTY_OPTION_NOT_APPLICABLE' };
      }
      const targets = job.optionUnits?.[sku] ?? job.units?.map(u => u.unitId);
      const count = targets?.length ?? qty;
      const amount = Math.round(opt.unitPriceUsd * 100) * count / 100;
      lines.push({
        kind: 'option',
        billingUnit: opt.billingUnit,
        ...(targets && { unitIds: [...targets] }),
        sku: opt.sku,
        description: opt.description,
        qty: count,
        unitPriceUsd: opt.unitPriceUsd,
        lineTotalUsd: amount,
        modeledWorkMinutes: 0,
      });
      total += amount;
    }
    return { ok: true, lines, total };
  }

  resolveServices(job, productFamily, openingCount) {
    const requested = job.services || [];
    const lines = [];
    let total = 0;
    let minutes = 0;
    const notes = [];

    for (const id of requested) {
      const svc = this.servicesDoc.services.find((s) => s.id === id);
      if (!svc) {
        return {
          ok: false,
          status: 'REFUSED',
          refuseCode: 'SERVICE_UNKNOWN',
          refuseMessage: this.refuse.SERVICE_UNKNOWN,
        };
      }
      if (!['extra_charge', 'waived', 'included'].includes(svc.disposition) ||
          svc.offered === false || svc.available === false) {
        return {
          ok: false,
          status: 'UNRESOLVED',
          refuseCode: 'SERVICE_REQUIRES_REVIEW',
          refuseMessage: this.refuse.SERVICE_REQUIRES_REVIEW,
          notes: [`service=${id}`],
        };
      }
      if (svc.appliesTo && productFamily && !svc.appliesTo.includes(productFamily)) {
        return {
          ok: false,
          status: 'REFUSED',
          refuseCode: 'SPECIALTY_SERVICE_NOT_APPLICABLE',
          refuseMessage: this.refuse.SPECIALTY_SERVICE_NOT_APPLICABLE,
          notes: [`service=${id}`, `productFamily=${productFamily}`],
        };
      }
      if (!['opening', 'visit', 'delivery'].includes(svc.billingUnit)) {
        return { ok: false, status: 'UNRESOLVED', refuseCode: 'SERVICE_REQUIRES_REVIEW',
          refuseMessage: this.refuse.SERVICE_REQUIRES_REVIEW };
      }
      const count = svc.billingUnit === 'opening' ? openingCount : 1;
      const amount = Math.round(svc.unitPriceUsd * 100) * count / 100;
      const work = (svc.modeledWorkMinutes || 0) * count;
      lines.push({
        kind: 'service',
        billingUnit: svc.billingUnit,
        serviceId: svc.id,
        label: svc.label,
        disposition: svc.disposition,
        capacity: svc.capacity,
        qty: count,
        unitPriceUsd: svc.unitPriceUsd,
        lineTotalUsd: amount,
        modeledWorkMinutes: work,
      });
      total += amount;
      minutes += work;
      notes.push(`service=${id};disposition=${svc.disposition}`);
    }
    return { ok: true, lines, total, minutes, notes };
  }

  async evaluate(job) {
    const evaluatedAt = new Date().toISOString();
    const base = {
      contractVersion: 'store-answer-v1',
      jobId: job.jobId || 'unknown',
      revisionId: job.revisionId || 'unknown',
      catalogHash: this.catalogHash,
      stockHash: this.stockHash,
      envelopeHash: this.envelopeHash,
      evaluatedAt,
      priceBasis: 'MODELED',
      notes: [
        `Specialty manufacturer sandbox (${this.connectionId}).`,
        'MODELED prices only. No live OEM API. No production authority.',
      ],
    };

    const stop = (refuseCode, status = 'UNRESOLVED') => ({
      ...base, status, refuseCode, refuseMessage: this.refuse[refuseCode],
    });
    // A budget cannot prove that a field inspection passed or authorize an order.
    if ((job.purpose !== undefined && job.purpose !== 'budget') ||
        job.verification !== undefined || job.openingIds !== undefined) {
      return stop('SERVICE_REQUIRES_REVIEW');
    }
    if (job.envelopeHash !== undefined && job.envelopeHash !== this.envelopeHash) {
      return stop('ENVELOPE_VERSION_MISMATCH');
    }
    if ((job.catalogHash !== undefined && job.catalogHash !== this.catalogHash) ||
        (job.stockHash !== undefined && job.stockHash !== this.stockHash)) {
      return stop('SPECIALTY_BASIS_CHANGED');
    }
    if (!job.sku && job.productFamily === 'window' && (!job.series || !job.style)) {
      return stop('MISSING_REQUIRED_FACT');
    }

    if (!job.sku && !job.productFamily) {
      return {
        ...base,
        status: 'UNRESOLVED',
        refuseCode: 'MISSING_REQUIRED_FACT',
        refuseMessage: this.refuse.MISSING_REQUIRED_FACT,
      };
    }

    if (job.materialFamily) {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: 'SPECIES_NOT_OFFERED',
        refuseMessage: this.refuse.SPECIES_NOT_OFFERED,
        notes: [...base.notes, `requested=${job.materialFamily}`, 'substitution=refused'],
      };
    }

    if (
      job.productFamily &&
      !['entry_door', 'patio_door', 'storm_door', 'window', 'option'].includes(job.productFamily)
    ) {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: 'PRODUCT_FAMILY_UNKNOWN',
        refuseMessage: this.refuse.PRODUCT_FAMILY_UNKNOWN,
      };
    }

    const primary = this.findPrimary(job);
    if (!primary || primary.productFamily === 'option') {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: 'SPECIALTY_SKU_NOT_FOUND',
        refuseMessage: this.refuse.SPECIALTY_SKU_NOT_FOUND,
      };
    }
    if (job.productFamily && primary.productFamily !== job.productFamily) {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: 'PRODUCT_FAMILY_UNKNOWN',
        refuseMessage: this.refuse.PRODUCT_FAMILY_UNKNOWN,
        notes: [...base.notes, `requested=${job.productFamily}`, `sku=${primary.sku}`, `skuFamily=${primary.productFamily}`, 'substitution=refused'],
      };
    }

    const qtyNorm = normalizeQty(job.qty ?? 1);
    if (job.qty === null || !qtyNorm.ok || !Number.isSafeInteger(qtyNorm.qty)) {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: 'INVALID_QUANTITY',
        refuseMessage: this.refuse.INVALID_QUANTITY,
      };
    }
    const qty = qtyNorm.qty;
    const onHand = this.availability[primary.sku];
    if (onHand == null || onHand < qty) {
      return {
        ...base,
        status: 'UNAVAILABLE',
        refuseCode: 'STOCK_UNAVAILABLE',
        refuseMessage: this.refuse.STOCK_UNAVAILABLE,
        notes: [...base.notes, `sku=${primary.sku}`, `onHand=${onHand ?? 0}`, `requested=${qty}`],
      };
    }

    const scope = billingScope(job, primary, qty);
    if (!scope) return stop('SPECIALTY_SCOPE_INVALID', 'REFUSED');
    const materialLine = {
      billingUnit: 'unit',
      kind: 'specialty',
      sku: primary.sku,
      productFamily: primary.productFamily,
      series: primary.series || null,
      style: primary.style || null,
      description: primary.description,
      qty,
      unitPriceUsd: primary.unitPriceUsd,
      lineTotalUsd: Math.round(primary.unitPriceUsd * qty * 100) / 100,
      modeledWorkMinutes: 0,
    };

    const opts = this.resolveOptions(job, primary, qty);
    if (!opts.ok) {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: opts.code,
        refuseMessage: this.refuse[opts.code],
      };
    }

    const svc = this.resolveServices(job, primary.productFamily, scope.openingCount);
    if (!svc.ok) {
      return {
        ...base,
        status: svc.status,
        refuseCode: svc.refuseCode,
        refuseMessage: svc.refuseMessage,
        notes: [...base.notes, ...(svc.notes || [])],
      };
    }

    const lines = [materialLine, ...opts.lines, ...svc.lines];
    const totalUsd =
      Math.round((materialLine.lineTotalUsd + opts.total + svc.total) * 100) / 100;

    if (!Number.isSafeInteger(Math.round(totalUsd * 100)) ||
        !Number.isSafeInteger(svc.minutes)) return stop('INVALID_QUANTITY', 'REFUSED');
    return {
      ...base,
      status: 'SUPPORTABLE',
      purpose: 'budget',
      ...(job.units && { units: job.units.map(({ unitId, openingId }) => ({ unitId, openingId })) }),
      lines,
      totalUsd,
      modeledWorkMinutes: svc.minutes,
      notes: [
        ...base.notes,
        ...svc.notes,
        `publicDesignTool=${this.connection.publicDesignTools?.entryDoors || 'see connection registry'}`,
      ],
    };
  }
}

export default SpecialtyManufacturerAdapter;
