/**
 * Service-provider StorePort.
 * Prices declared trade services from service-providers-v1.
 * Does not sell boards and does not substitute a material identity.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StorePort } from './store-port.mjs';
import { normalizeQty } from '../lib/job-guards.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

function loadJson(rel) {
  return JSON.parse(readFileSync(join(root, rel), 'utf8'));
}

function sha256(obj) {
  return 'sha256:' + createHash('sha256').update(JSON.stringify(obj)).digest('hex');
}

export class ServiceProviderAdapter extends StorePort {
  constructor(options = {}) {
    super();
    this.providersPath = options.providersPath || join(root, 'contracts', 'service-providers-v1.json');
    this.envelopePath = options.envelopePath || join(root, 'contracts', 'envelope-v1.json');
    this.refusePath = options.refusePath || join(root, 'contracts', 'refuse-codes-v1.json');
    this.reload();
  }

  reload() {
    this.doc = JSON.parse(readFileSync(this.providersPath, 'utf8'));
    this.envelope = JSON.parse(readFileSync(this.envelopePath, 'utf8'));
    this.refuse = JSON.parse(readFileSync(this.refusePath, 'utf8')).codes;
    this.capacity = {};
    for (const provider of this.doc.providers) {
      this.capacity[provider.providerId] = { ...provider.capacity };
    }
    this.catalogHash = sha256(this.doc);
    this.envelopeHash = sha256(this.envelope);
    this.rehashStock();
  }

  rehashStock() {
    this.stockHash = sha256({ capacity: this.capacity, contractVersion: this.doc.contractVersion });
  }

  provider(id) {
    return this.doc.providers.find((p) => p.providerId === id) || null;
  }

  setCapacity(providerId, serviceId, onHand) {
    const provider = this.provider(providerId);
    if (!provider || !Object.hasOwn(provider.services, serviceId)) {
      const error = new Error('SERVICE_UNKNOWN');
      error.refuseCode = 'SERVICE_UNKNOWN';
      throw error;
    }
    if (!Number.isInteger(onHand) || onHand < 0) {
      const error = new Error('INVALID_QUANTITY');
      error.refuseCode = 'INVALID_QUANTITY';
      throw error;
    }
    this.capacity[providerId][serviceId] = onHand;
    this.rehashStock();
    return this.stockHash;
  }

  async getPins() {
    return {
      catalogHash: this.catalogHash,
      stockHash: this.stockHash,
      envelopeHash: this.envelopeHash,
      itemCount: this.doc.providers.reduce((n, p) => n + Object.keys(p.services).length, 0),
      source: 'service-provider',
    };
  }

  async evaluate(job) {
    return this.answer(job);
  }

  answer(job) {
    const evaluatedAt = new Date().toISOString();
    const providerId = job.providerId || job.sku || '';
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
    const refuse = (status, code, notes = []) => ({
      ...base,
      status,
      refuseCode: code,
      refuseMessage: this.refuse[code],
      notes,
    });

    if (job.materialFamily || job.nominal || job.grade) {
      return refuse('REFUSED', 'SERVICE_UNSUPPORTED', [
        'substitution=refused',
        'service-provider does not fulfill board identities',
        job.materialFamily ? `requested=${job.materialFamily}` : 'requested=material',
      ]);
    }
    if (!providerId) return refuse('UNRESOLVED', 'MISSING_REQUIRED_FACT', ['providerId']);
    const provider = this.provider(providerId);
    if (!provider) return refuse('REFUSED', 'SERVICE_UNKNOWN', [`provider=${providerId}`]);

    const requested = Array.isArray(job.services) ? job.services : [];
    if (!requested.length) return refuse('UNRESOLVED', 'MISSING_REQUIRED_FACT', ['services']);

    const qtyNorm = normalizeQty(job.qty ?? 1);
    if (!qtyNorm.ok) return refuse('REFUSED', 'INVALID_QUANTITY');
    const qty = qtyNorm.qty;

    const lines = [];
    const notes = [`provider=${provider.providerId}`, `name=${provider.displayName}`];
    let total = 0;
    for (const id of requested) {
      if (!provider.trades.includes(id) || !provider.services[id]) {
        return refuse('REFUSED', 'SERVICE_UNSUPPORTED', [...notes, `service=${id}`, 'substitution=refused']);
      }
      const svc = provider.services[id];
      if (svc.disposition === 'unsupported') {
        return refuse('REFUSED', 'SERVICE_UNSUPPORTED', [...notes, `service=${id}`]);
      }
      if (svc.disposition === 'requires_review') {
        return refuse('UNRESOLVED', 'SERVICE_REQUIRES_REVIEW', [...notes, `service=${id}`]);
      }
      const onHand = this.capacity[provider.providerId]?.[id] ?? 0;
      if (onHand < qty) {
        return refuse('UNAVAILABLE', 'STOCK_UNAVAILABLE', [...notes, `service=${id}`, `onHand=${onHand}`, `requested=${qty}`]);
      }
      const unit = Number(svc.unitPriceUsd);
      const lineTotal = Math.round(unit * qty * 100) / 100;
      total = Math.round((total + lineTotal) * 100) / 100;
      lines.push({
        kind: 'service',
        sku: id,
        serviceId: id,
        label: svc.label,
        qty,
        unitPriceUsd: unit,
        lineTotalUsd: lineTotal,
        modeledWorkMinutes: (Number(svc.modeledWorkMinutes) || 0) * qty,
        providerId: provider.providerId,
      });
      notes.push(`service=${id};disposition=${svc.disposition};capacity=${svc.capacity}`);
    }

    return {
      ...base,
      status: 'SUPPORTABLE',
      lines,
      totalUsd: total,
      notes,
    };
  }
}

export function evaluateServiceJob(providerId, services, meta = {}, adapter = new ServiceProviderAdapter()) {
  const caps = meta.capacity;
  if (caps && typeof caps === 'object') {
    for (const [serviceId, onHand] of Object.entries(caps)) {
      if (adapter.provider(providerId)?.services?.[serviceId] && Number.isInteger(onHand)) {
        adapter.setCapacity(providerId, serviceId, onHand);
      }
    }
  }
  return adapter.answer({
    providerId,
    services,
    qty: meta.qty ?? 1,
    jobId: meta.jobId || 'service-job',
    revisionId: meta.revisionId || 'r1',
    materialFamily: meta.materialFamily,
  });
}

export default ServiceProviderAdapter;
