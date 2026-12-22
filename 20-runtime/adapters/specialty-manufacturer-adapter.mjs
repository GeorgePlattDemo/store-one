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
    this.envelope = {
      kind: 'specialty-manufacturer-sandbox',
      connectionId: this.connectionId,
      liveApi: false,
      productionAuthority: false,
    };

    this.catalogHash = sha256Obj(this.catalog);
    this.stockHash = sha256Obj({
      connectionId: this.connectionId,
      availability: 'SANDBOX_ALWAYS_AVAILABLE',
      note: 'Sandbox specialty items are treated as orderable under MODELED terms only.',
    });
    this.envelopeHash = sha256Obj(this.envelope);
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

  resolveOptions(job) {
    const lines = [];
    let total = 0;
    const optionSkus = job.optionSkus || [];
    for (const sku of optionSkus) {
      const opt = this.catalog.items.find((i) => i.sku === sku && i.productFamily === 'option');
      if (!opt) {
        return { ok: false, code: 'SPECIALTY_SKU_NOT_FOUND', sku };
      }
      lines.push({
        kind: 'option',
        sku: opt.sku,
        description: opt.description,
        qty: 1,
        unitPriceUsd: opt.unitPriceUsd,
        lineTotalUsd: opt.unitPriceUsd,
        modeledWorkMinutes: 0,
      });
      total += opt.unitPriceUsd;
    }
    return { ok: true, lines, total };
  }

  resolveServices(job, productFamily) {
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
      if (svc.disposition === 'requires_review') {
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
      lines.push({
        kind: 'service',
        serviceId: svc.id,
        label: svc.label,
        disposition: svc.disposition,
        capacity: svc.capacity,
        qty: 1,
        unitPriceUsd: svc.unitPriceUsd,
        lineTotalUsd: svc.unitPriceUsd,
        modeledWorkMinutes: svc.modeledWorkMinutes || 0,
      });
      total += svc.unitPriceUsd;
      minutes += svc.modeledWorkMinutes || 0;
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

    if (job.dealerAccessCode) {
      base.notes.push(`ownerDealerAccessCodeRef=${String(job.dealerAccessCode)}`);
    }

    if (!job.sku && !job.productFamily) {
      return {
        ...base,
        status: 'UNRESOLVED',
        refuseCode: 'MISSING_REQUIRED_FACT',
        refuseMessage: this.refuse.MISSING_REQUIRED_FACT,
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

    const qtyNorm = normalizeQty(job.qty ?? 1);
    if (!qtyNorm.ok) {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: 'INVALID_QUANTITY',
        refuseMessage: this.refuse.INVALID_QUANTITY,
      };
    }
    const qty = qtyNorm.qty;

    const materialLine = {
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

    const opts = this.resolveOptions(job);
    if (!opts.ok) {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: opts.code,
        refuseMessage: this.refuse[opts.code],
        notes: [...base.notes, `optionSku=${opts.sku}`],
      };
    }

    const svc = this.resolveServices(job, primary.productFamily);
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

    return {
      ...base,
      status: 'SUPPORTABLE',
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
