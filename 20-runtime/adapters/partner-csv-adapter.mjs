#!/usr/bin/env node
/**
 * Partner CSV Store adapter — same StorePort as StoreOneAdapter.
 * Reads catalog.csv + stock.csv declared by a yard (or synthetic partner fixture).
 */
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StorePort } from './store-port.mjs';
import { normalizeQty, stockCoversLength } from '../lib/job-guards.mjs';
import { substitutionRefusal } from '../lib/no-substitution.mjs';
import { evaluateServices } from '../lib/service-disposition.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function loadJson(rel) {
  return JSON.parse(readFileSync(join(root, rel), 'utf8'));
}

function sha256Text(text) {
  return 'sha256:' + createHash('sha256').update(text).digest('hex');
}

function sha256Obj(obj) {
  return 'sha256:' + createHash('sha256').update(JSON.stringify(obj)).digest('hex');
}

export function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim().length);
  if (lines.length < 1) return { headers: [], rows: [] };
  const headers = lines[0].split(',').map((h) => h.trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',');
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = (cols[idx] ?? '').trim();
    });
    rows.push(row);
  }
  return { headers, rows };
}

function num(v) {
  if (v === '' || v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export class PartnerCsvAdapter extends StorePort {
  constructor(options = {}) {
    super();
    this.catalogCsvPath =
      options.catalogCsvPath || join(root, 'fixtures', 'partner-csv', 'catalog.csv');
    this.stockCsvPath =
      options.stockCsvPath || join(root, 'fixtures', 'partner-csv', 'stock.csv');
    this.envelopePath = options.envelopePath || join(root, 'contracts', 'envelope-v1.json');
    this.reload();
  }

  reload() {
    if (!existsSync(this.catalogCsvPath) || !existsSync(this.stockCsvPath)) {
      throw new Error(
        `Partner CSV missing. Expected catalog at ${this.catalogCsvPath} and stock at ${this.stockCsvPath}`
      );
    }
    this.catalogText = readFileSync(this.catalogCsvPath, 'utf8');
    this.stockText = readFileSync(this.stockCsvPath, 'utf8');
    this.catalogParsed = parseCsv(this.catalogText);
    this.stockParsed = parseCsv(this.stockText);
    this.envelope = JSON.parse(readFileSync(this.envelopePath, 'utf8'));
    this.serviceRegistry = loadJson('contracts/service-registry-v1.json');
    this.refuse = loadJson('contracts/refuse-codes-v1.json').codes;

    this.items = this.catalogParsed.rows.map((r) => ({
      sku: r.sku,
      materialFamily: r.materialFamily || r.species,
      grade: r.grade || '',
      nominal: r.nominal || '',
      lengthIn: num(r.lengthIn),
      unitPriceUsd: num(r.unitPriceUsd),
      offered: (r.offered || 'true').toLowerCase() !== 'false',
      description: r.description || '',
    }));

    this.stock = {};
    for (const r of this.stockParsed.rows) {
      this.stock[r.sku] = {
        sku: r.sku,
        onHand: num(r.onHand) ?? 0,
        unit: r.unit || 'each',
      };
    }

    this.catalogHash = sha256Text(this.catalogText);
    this.stockHash = sha256Text(this.stockText);
    this.envelopeHash = sha256Obj(this.envelope);
    this.serviceRegistryHash = sha256Obj(this.serviceRegistry);
  }

  setOnHand(sku, onHand) {
    if (!this.stock[sku]) {
      const error = new Error('STOCK_UNAVAILABLE');
      error.refuseCode = 'STOCK_UNAVAILABLE';
      throw error;
    }
    if (!Number.isInteger(onHand) || onHand < 0) {
      const error = new Error('INVALID_QUANTITY');
      error.refuseCode = 'INVALID_QUANTITY';
      throw error;
    }
    this.stock[sku].onHand = onHand;
    this.stockHash = sha256Obj(this.stock);
    return this.stockHash;
  }

  async getPins() {
    return {
      catalogHash: this.catalogHash,
      stockHash: this.stockHash,
      envelopeHash: this.envelopeHash,
      serviceRegistryHash: this.serviceRegistryHash,
      itemCount: this.items.length,
      source: 'partner-csv',
    };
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
      notes: ['Partner CSV adapter. Synthetic or partner-declared rows only.'],
    };

    if (!job.materialFamily && !job.sku) {
      return {
        ...base,
        status: 'UNRESOLVED',
        refuseCode: 'MISSING_REQUIRED_FACT',
        refuseMessage: this.refuse.MISSING_REQUIRED_FACT,
      };
    }

    if (job.materialFamily && this.envelope.limits.unsupportedSpecies?.includes(job.materialFamily)) {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: 'SPECIES_NOT_OFFERED',
        refuseMessage: this.refuse.SPECIES_NOT_OFFERED,
      };
    }

    if (job.lengthIn != null && job.lengthIn > this.envelope.limits.maxFinishedLengthIn) {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: 'LENGTH_EXCEEDS_ENVELOPE',
        refuseMessage: this.refuse.LENGTH_EXCEEDS_ENVELOPE,
      };
    }

    if (job.operations) {
      for (const op of job.operations) {
        const reg = this.envelope.operations[op];
        if (!reg || !reg.registered) {
          return {
            ...base,
            status: 'REFUSED',
            refuseCode: 'OPERATION_NOT_REGISTERED',
            refuseMessage: this.refuse.OPERATION_NOT_REGISTERED,
          };
        }
      }
    }

    let item = null;
    if (job.sku) {
      item = this.items.find((i) => i.sku === job.sku && i.offered);
    } else {
      const candidates = this.items
        .filter(
          (i) =>
            i.offered &&
            i.materialFamily === job.materialFamily &&
            (!job.grade || i.grade === job.grade) &&
            (!job.nominal || i.nominal === job.nominal) &&
            (job.lengthIn == null || (i.lengthIn != null && i.lengthIn >= job.lengthIn))
        )
        .sort((a, b) => (a.lengthIn ?? 0) - (b.lengthIn ?? 0));
      item = candidates[0] || null;
    }

    if (!item) {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: 'MATERIAL_NOT_IN_CATALOG',
        refuseMessage: this.refuse.MATERIAL_NOT_IN_CATALOG,
      };
    }

    const clash = substitutionRefusal(job, item, this.refuse);
    if (clash) {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: clash.refuseCode,
        refuseMessage: clash.refuseMessage,
        notes: [...base.notes, ...clash.notes],
      };
    }

    const qtyNorm = normalizeQty(job.qty);
    if (!qtyNorm.ok) {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: 'INVALID_QUANTITY',
        refuseMessage: this.refuse.INVALID_QUANTITY,
      };
    }
    const qty = qtyNorm.qty;

    if (!stockCoversLength(item, job)) {
      return {
        ...base,
        status: 'REFUSED',
        refuseCode: 'STOCK_LENGTH_INSUFFICIENT',
        refuseMessage: this.refuse.STOCK_LENGTH_INSUFFICIENT,
        notes: [
          ...base.notes,
          `sku=${item.sku}`,
          `stockLengthIn=${item.lengthIn}`,
          `requiredLengthIn=${job.lengthIn}`,
        ],
      };
    }

    const st = this.stock[item.sku];
    if (!st || st.onHand < qty) {
      return {
        ...base,
        status: 'UNAVAILABLE',
        refuseCode: 'STOCK_UNAVAILABLE',
        refuseMessage: this.refuse.STOCK_UNAVAILABLE,
        notes: [...base.notes, `sku=${item.sku}`, `onHand=${st?.onHand ?? 0}`, `requested=${qty}`],
      };
    }

    const svc = evaluateServices(job.services, this.serviceRegistry, this.refuse);
    if (!svc.ok) {
      return {
        ...base,
        status: svc.status,
        refuseCode: svc.refuseCode,
        refuseMessage: svc.refuseMessage,
        notes: [...base.notes, ...(svc.notes || [])],
      };
    }

    const unit = item.unitPriceUsd ?? 0;
    const materialLine = {
      kind: 'material',
      sku: item.sku,
      qty,
      unitPriceUsd: unit,
      lineTotalUsd: Math.round(unit * qty * 100) / 100,
      modeledWorkMinutes: 0,
    };
    const lines = [materialLine, ...svc.lines];
    const totalUsd = Math.round((materialLine.lineTotalUsd + svc.serviceTotalUsd) * 100) / 100;

    return {
      ...base,
      status: 'SUPPORTABLE',
      lines,
      totalUsd,
      modeledWorkMinutes: svc.serviceMinutes,
      notes: [...base.notes, ...svc.notes],
    };
  }
}

export default PartnerCsvAdapter;
