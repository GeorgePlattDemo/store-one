/**
 * Store One adapter — evaluates jobs against data/catalog.json + stock.json + envelope.
 * Executable reference implementation. No live dealer integration.
 */
import { catalogPin } from '../lib/catalog-pin.mjs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StorePort } from './store-port.mjs';
import { normalizeQty, stockCoversLength } from '../lib/job-guards.mjs';
import { substitutionRefusal } from '../lib/no-substitution.mjs';
import { evaluateServices } from '../lib/service-disposition.mjs';
import { createModel } from '../../14-manufacturing-core/core.mjs';
import { select } from '../../14-manufacturing-core/catalog.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function loadJson(rel) {
  return JSON.parse(readFileSync(join(root, rel), 'utf8'));
}

function sha256(obj) {
  return 'sha256:' + createHash('sha256').update(JSON.stringify(obj)).digest('hex');
}

function loadRefuseCodes() {
  return loadJson('contracts/refuse-codes-v1.json').codes;
}

export class StoreOneAdapter extends StorePort {
  constructor(options = {}) {
    super();
    this.dataDir = options.dataDir || join(root, 'data');
    this.selectStock = options.selectStock === true;
    this.capabilityLog = [];
    this._profileSkuOp = null;
    this.reload();
  }

  reload() {
    this.catalog = JSON.parse(readFileSync(join(this.dataDir, 'catalog.json'), 'utf8'));
    this.stockDoc = JSON.parse(readFileSync(join(this.dataDir, 'stock.json'), 'utf8'));
    this.envelope = loadJson('contracts/envelope-v1.json');
    // Preserve the base yard and its pins. Only a Store-selected edition can
    // attach this SKU-specific parent preparation to the envelope.
    if (this.selectStock) {
      const profile = loadJson('contracts/select-profile.json');
      this.envelope.operations.MILL_LONGITUDINAL_PROFILE = profile;
      const item = this.catalog.items.find(i => i.sku === profile.sku);
      if (item && profile.registered && !item.operations.includes('MILL_LONGITUDINAL_PROFILE'))
        item.operations.push('MILL_LONGITUDINAL_PROFILE');
    }
    this.serviceRegistry = loadJson('contracts/service-registry-v1.json');
    this.catalogHash = catalogPin(this.catalog);
    this.stockHash = sha256(this.stockDoc);
    this.envelopeHash = sha256(this.envelope);
    this.serviceRegistryHash = sha256(this.serviceRegistry);
    this.refuse = loadRefuseCodes();
  }

  setOnHand(sku, onHand) {
    const row = this.stockDoc.stock[sku];
    if (!row) {
      const error = new Error('STOCK_UNAVAILABLE');
      error.refuseCode = 'STOCK_UNAVAILABLE';
      throw error;
    }
    if (!Number.isInteger(onHand) || onHand < 0) {
      const error = new Error('INVALID_QUANTITY');
      error.refuseCode = 'INVALID_QUANTITY';
      throw error;
    }
    row.onHand = onHand;
    row.updatedAt = new Date().toISOString();
    this.stockDoc.catalogClock = row.updatedAt;
    this.stockHash = sha256(this.stockDoc);
    return this.stockHash;
  }

  // Register the existing SELECT-1 far-edge profile on this yard's envelope.
  // The record must match the approved profile and the declared router model.
  // physicalRelease cannot be turned on here. Disk catalogs are not rewritten.
  registerLongitudinalProfile(record) {
    const operation = 'MILL_LONGITUDINAL_PROFILE';
    const approved = loadJson('contracts/select-profile.json');
    const model = createModel().dimensional.router;
    const same = record && record.physicalRelease === false && record.registered === true
      && record.edition === select.edition && record.edition === approved.edition
      && record.basis === approved.basis && record.mode === approved.mode
      && record.sku === approved.sku
      && record.stockLengthIn === approved.stockLengthIn
      && record.stockWidthIn === approved.stockWidthIn
      && record.stockThicknessIn === approved.stockThicknessIn
      && record.maxRemovalIn === approved.maxRemovalIn
      && record.maxFeatureLengthIn === approved.maxFeatureLengthIn
      && record.toolDiameterIn === model.diameterIn
      && record.passDepthIn === model.axialPassDepthIn
      && record.feedInPerMin === model.longitudinalFeedInPerMin
      && record.maxRemovalIn <= model.maxRadialRemovalPerSideIn
      && record.maxFeatureLengthIn <= model.maxProfileLengthIn;
    if (!same) {
      const error = new Error('CAPABILITY_OUTSIDE_ENVELOPE');
      error.refuseCode = 'CAPABILITY_OUTSIDE_ENVELOPE';
      throw error;
    }
    const beforeEnvelopeHash = this.envelopeHash;
    const beforeCatalogHash = this.catalogHash;
    this.envelope.operations[operation] = { ...record, registered: true, physicalRelease: false };
    const item = this.catalog.items.find((row) => row.sku === record.sku);
    if (!item) {
      const error = new Error('MATERIAL_NOT_IN_CATALOG');
      error.refuseCode = 'MATERIAL_NOT_IN_CATALOG';
      throw error;
    }
    let addedToSku = false;
    if (!item.operations.includes(operation)) {
      item.operations.push(operation);
      addedToSku = true;
      this._profileSkuOp = record.sku;
    }
    this.catalogHash = catalogPin(this.catalog);
    this.envelopeHash = sha256(this.envelope);
    const entry = {
      action: 'register', operation, sku: record.sku, addedToSku, physicalRelease: false,
      beforeEnvelopeHash, envelopeHash: this.envelopeHash,
      beforeCatalogHash, catalogHash: this.catalogHash,
      source: 'contracts/select-profile.json', edition: record.edition,
    };
    this.capabilityLog.push(entry);
    return entry;
  }

  disableLongitudinalProfile() {
    const operation = 'MILL_LONGITUDINAL_PROFILE';
    const beforeEnvelopeHash = this.envelopeHash;
    const beforeCatalogHash = this.catalogHash;
    this.envelope.operations[operation] = { registered: false };
    if (this._profileSkuOp) {
      const item = this.catalog.items.find((row) => row.sku === this._profileSkuOp);
      if (item) item.operations = item.operations.filter((op) => op !== operation);
      this._profileSkuOp = null;
    }
    this.catalogHash = catalogPin(this.catalog);
    this.envelopeHash = sha256(this.envelope);
    const entry = {
      action: 'disable', operation, physicalRelease: false,
      beforeEnvelopeHash, envelopeHash: this.envelopeHash,
      beforeCatalogHash, catalogHash: this.catalogHash,
    };
    this.capabilityLog.push(entry);
    return entry;
  }

  async getPins() {
    return {
      catalogHash: this.catalogHash,
      stockHash: this.stockHash,
      envelopeHash: this.envelopeHash,
      serviceRegistryHash: this.serviceRegistryHash,
      itemCount: this.catalog.itemCount,
      catalogClock: this.stockDoc.catalogClock,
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
    };

    if (!job.materialFamily && !job.sku) {
      return {
        ...base,
        status: 'UNRESOLVED',
        refuseCode: 'MISSING_REQUIRED_FACT',
        refuseMessage: this.refuse.MISSING_REQUIRED_FACT,
      };
    }

    const family = job.materialFamily;
    if (family && this.envelope.limits.unsupportedSpecies?.includes(family)) {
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
      item = this.catalog.items.find((i) => i.sku === job.sku);
    } else {
      const candidates = this.catalog.items
        .filter(
          (i) =>
            i.materialFamily === job.materialFamily &&
            (!job.grade || i.grade === job.grade) &&
            (!job.nominal || i.nominal === job.nominal) &&
            (job.lengthIn == null || i.lengthIn >= job.lengthIn) &&
            i.offered
        )
        .sort((a, b) => a.lengthIn - b.lengthIn);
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
        notes: clash.notes,
      };
    }

    if (job.operations?.includes('MILL_LONGITUDINAL_PROFILE')) {
      const reg = this.envelope.operations.MILL_LONGITUDINAL_PROFILE;
      const features = job.parentProfiles;
      if (reg.mode !== 'PARENT_FAR_EDGE_ONLY' || reg.physicalRelease !== false ||
          !Number.isFinite(reg.maxRemovalIn) || !Number.isFinite(reg.maxFeatureLengthIn) ||
          item.sku !== reg.sku || !item.offered || !item.operations.includes('MILL_LONGITUDINAL_PROFILE') ||
          item.lengthIn !== reg.stockLengthIn || item.actualWidthIn !== reg.stockWidthIn ||
          item.actualThicknessIn !== reg.stockThicknessIn || !Array.isArray(features) || !features.length ||
          features.some(f => !f || f.mode !== reg.mode || !Number.isFinite(f.removalIn) ||
            f.removalIn <= 0 || f.removalIn > reg.maxRemovalIn ||
            !Number.isFinite(f.pathLengthIn) || f.pathLengthIn <= 0 || f.pathLengthIn > reg.maxFeatureLengthIn ||
            f.totalDepthIn !== reg.stockThicknessIn)) {
        return { ...base, status: 'REFUSED', refuseCode: 'SERVICE_UNSUPPORTED',
          refuseMessage: 'Select profiling requires a qualified parent and explicit far-edge geometry within the modeled envelope.' };
      }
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
        notes: [`sku=${item.sku}`, `stockLengthIn=${item.lengthIn}`, `requiredLengthIn=${job.lengthIn}`],
      };
    }

    const st = this.stockDoc.stock[item.sku];
    if (!st || st.onHand < qty) {
      return {
        ...base,
        status: 'UNAVAILABLE',
        refuseCode: 'STOCK_UNAVAILABLE',
        refuseMessage: this.refuse.STOCK_UNAVAILABLE,
        notes: [`sku=${item.sku}`, `onHand=${st?.onHand ?? 0}`, `requested=${qty}`],
      };
    }

    const svc = evaluateServices(job.services, this.serviceRegistry, this.refuse);
    if (!svc.ok) {
      return {
        ...base,
        status: svc.status,
        refuseCode: svc.refuseCode,
        refuseMessage: svc.refuseMessage,
        notes: svc.notes || [],
      };
    }

    const materialLine = {
      kind: 'material',
      sku: item.sku,
      qty,
      unitPriceUsd: item.unitPriceUsd,
      lineTotalUsd: Math.round(item.unitPriceUsd * qty * 100) / 100,
      modeledWorkMinutes: 0,
    };
    const lines = [materialLine, ...svc.lines];
    const totalUsd =
      Math.round((materialLine.lineTotalUsd + svc.serviceTotalUsd) * 100) / 100;

    return {
      ...base,
      status: 'SUPPORTABLE',
      lines,
      totalUsd,
      modeledWorkMinutes: svc.serviceMinutes,
      notes: [
        'Modeled price. Reference Store One. No production authority.',
        ...svc.notes,
      ],
    };
  }
}

export default StoreOneAdapter;
