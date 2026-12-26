// Live node evaluation of a whole-of-home work package. Prices come from the
// yard quote engine or the declared StorePort adapters. No species substitution.
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { scenarios } from '../../22-data-model/domain.mjs';
import { quote } from '../../34-commercial/quote.mjs';
import { execute } from '../../36-api/workflow.mjs';
import { isDeepStrictEqual as same } from 'node:util';
import { matchesBraceGeometry } from './wood.mjs';
import { levelOf } from './participation.mjs';
import { packageApprovalRevision, readAcceptBinding } from './accept-binding.mjs';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { ServiceProviderAdapter } from '../adapters/service-provider-adapter.mjs';
import { SpecialtyManufacturerAdapter } from '../adapters/specialty-manufacturer-adapter.mjs';

const codes = JSON.parse(readFileSync(new URL('../contracts/refuse-codes-v1.json', import.meta.url), 'utf8')).codes;
const profile = JSON.parse(readFileSync(new URL('../contracts/select-profile.json', import.meta.url), 'utf8'));
const CUTS = new Set(['CROSSCUT', 'RIP', 'MITER_LIMITED']);
const terminal = new Set(['ADMIN_HOLD', 'OPERATION_NOT_REGISTERED', 'SERVICE_UNSUPPORTED', 'SERVICE_UNKNOWN', 'SPECIES_NOT_OFFERED', 'MATERIAL_NOT_IN_CATALOG', 'PRODUCT_FAMILY_UNKNOWN', 'LENGTH_EXCEEDS_ENVELOPE', 'WIDTH_EXCEEDS_ENVELOPE', 'INVALID_QUANTITY', 'STOCK_LENGTH_INSUFFICIENT', 'MISSING_REQUIRED_FACT', 'STOCK_UNAVAILABLE', 'SPECIALTY_SKU_NOT_FOUND', 'SPECIALTY_SCOPE_INVALID', 'SPECIALTY_SERVICE_NOT_APPLICABLE', 'SPECIALTY_OPTION_NOT_APPLICABLE', 'ENVELOPE_VERSION_MISMATCH', 'SPECIALTY_BASIS_CHANGED', 'GRADE_NOT_OFFERED', 'SERVICE_REQUIRES_REVIEW', 'PREVIEW_BINDING_MISSING', 'PREVIEW_REVISION_MISMATCH', 'PREVIEW_EXPIRED']);

function packagesOf(body) {
  if (!body || typeof body !== 'object') return [];
  if (body.schema === 'work-package-v1') return [body];
  if (Array.isArray(body.packages)) return body.packages;
  if (body.package?.schema === 'work-package-v1') return [body.package];
  return [];
}

function nominalOf(geometry = {}) {
  const t = geometry.thicknessIn;
  const w = geometry.widthIn;
  if (t === 1.5 && w === 3.5) return '2x4';
  if (t === 1.5 && w === 5.5) return '2x6';
  if (t === 0.75 && w === 3.5) return '1x4';
  if (t === 0.75 && w === 5.5) return '1x6';
  if (t === 0.75 && w === 7.25) return '1x8';
  return null;
}

function gradeFor(species) {
  if (species === 'spf' || species === 'syp') return 'construction';
  return 'select';
}

export function selectProfileActive(flag) {
  return flag === true || process.env.SELECT_PROFILE === '1';
}

function projectAnswer(raw, extraNotes = []) {
  const notes = [...(raw.notes || []), ...extraNotes].map(String);
  const answer = {
    contractVersion: 'store-answer-v1',
    jobId: String(raw.jobId || 'unknown'),
    revisionId: String(raw.revisionId || 'r1'),
    status: raw.status,
    catalogHash: raw.catalogHash,
    stockHash: raw.stockHash,
    envelopeHash: raw.envelopeHash,
    evaluatedAt: raw.evaluatedAt || new Date().toISOString(),
    priceBasis: 'MODELED',
    notes,
  };
  if (raw.refuseCode) {
    answer.refuseCode = raw.refuseCode;
    answer.refuseMessage = raw.refuseMessage || codes[raw.refuseCode] || raw.refuseCode;
  }
  if (Array.isArray(raw.lines) && raw.lines.length) {
    answer.lines = raw.lines.map((line) => ({
      sku: String(line.sku || line.serviceId || 'UNKNOWN'),
      qty: Number(line.qty),
      unitPriceUsd: Number(line.unitPriceUsd),
      lineTotalUsd: Number(line.lineTotalUsd),
      ...(Number.isFinite(line.modeledWorkMinutes) ? { modeledWorkMinutes: Number(line.modeledWorkMinutes) } : {}),
    }));
  }
  if (Number.isFinite(raw.totalUsd)) answer.totalUsd = Number(raw.totalUsd);
  return answer;
}

async function pinsOf(adapter) {
  const pins = await adapter.getPins();
  return { catalogHash: pins.catalogHash, stockHash: pins.stockHash, envelopeHash: pins.envelopeHash };
}

function refuse(jobId, revisionId, pin, code, notes) {
  const status = code === 'STOCK_UNAVAILABLE' ? 'UNAVAILABLE' : code === 'MISSING_REQUIRED_FACT' || code === 'SERVICE_REQUIRES_REVIEW' ? 'UNRESOLVED' : 'REFUSED';
  return projectAnswer({
    jobId, revisionId, status, refuseCode: terminal.has(code) ? code : 'SERVICE_UNSUPPORTED',
    refuseMessage: codes[code] || codes.SERVICE_UNSUPPORTED,
    ...pin, notes,
  });
}

function dollars(cents) {
  return Number((cents / 100).toFixed(2));
}

// The yard project sequence is separate from the customer's disclosed revision.
function revisionOf(pkg) {
  if (!['wood-brace', 'wood-alcove', 'service-referral'].includes(pkg?.kind)) return 'r1';
  return String(pkg.revisionId ?? pkg.revision ?? packageApprovalRevision(pkg));
}

// Compact comparison requests identify only these two modeled scopes. A
// different or more detailed definition requires its own complete evaluation.
function scopeIssue(pkg, lumber) {
  const d = pkg.definition;
  const brace = pkg.kind === 'wood-brace';
  const demand = scenarios.brace.demand;
  const expected = brace
    ? { lengthIn: demand.parts[0].lengthIn, widthIn: 3.5, thicknessIn: 1.5 }
    : { lengthIn: 72, widthIn: profile.stockWidthIn, thicknessIn: profile.stockThicknessIn };
  const ops = brace ? demand.requiredOps : ['CROSSCUT', 'SPOT_ON_LOCATION', 'MILL_LONGITUDINAL_PROFILE'];
  if (pkg.schema !== 'work-package-v1' || typeof pkg.packageId !== 'string' || !pkg.packageId.trim() ||
      !d.species || !d.requestedSpecies || !Array.isArray(d.operations) || !d.operations.length ||
      !Object.keys(expected).every(k => Number.isFinite(d.geometry?.[k]) && d.geometry[k] > 0))
    return ['MISSING_REQUIRED_FACT', 'identity/material/dimensions/operations'];
  if (d.species !== d.requestedSpecies || d.species !== (brace ? demand.materialDemand.species : 'pine'))
    return ['SERVICE_UNSUPPORTED', 'species mismatch; substitution=refused'];
  if ('grade' in d && d.grade !== gradeFor(d.species)) return ['SERVICE_UNSUPPORTED', 'grade mismatch'];
  if (d.operations.some(op => !lumber.envelope.operations[op]?.registered))
    return ['OPERATION_NOT_REGISTERED', 'operation outside yard registration'];
  if (!same(d.operations, ops)) return ['SERVICE_UNSUPPORTED', 'operation scope mismatch'];
  if (!same({ openingId: null, ...d.geometry }, { openingId: null, ...expected }))
    return ['SERVICE_UNSUPPORTED', 'geometry outside comparison scope'];
  if (brace && (!matchesBraceGeometry(demand) || demand.sawAngleDeg !== 30 || demand.endRelation !== 'parallel'))
    return ['SERVICE_UNSUPPORTED', 'brace geometry mismatch'];
  if (pkg.unresolved != null && !same(pkg.unresolved, [])) return ['MISSING_REQUIRED_FACT', 'unresolved facts'];
  if (Object.keys(pkg).some(k => !['schema','packageId','kind','definition','revisionId','revision','unresolved'].includes(k)) ||
      Object.keys(d).some(k => !['geometry','species','requestedSpecies','grade','operations','providerId','services'].includes(k)) ||
      d.providerId != null || ('services' in d && !same(d.services, [])) ||
      (pkg.revisionId != null && pkg.revision != null && pkg.revisionId !== pkg.revision) ||
      [pkg.revisionId, pkg.revision].some(r => r !== undefined &&
        !(typeof r === 'string' && r.trim()) && !Number.isSafeInteger(r)))
    return ['SERVICE_UNSUPPORTED', 'additional or conflicting requirements'];
}

function fromQuote(pkg, quoted, pin, level) {
  const jobId = pkg.packageId || pkg.kind || 'job';
  const revisionId = revisionOf(pkg);
  const issue = quoted.issues?.[0] || null;
  if (quoted.total == null || quoted.state !== 'QUOTED') {
    const code = terminal.has(issue) ? issue : 'SERVICE_UNSUPPORTED';
    return refuse(jobId, revisionId, pin, code, [`participation=${level}`, `issue=${issue || 'none'}`]);
  }
  const totalUsd = dollars(quoted.total);
  const sku = quoted.picks?.[0]?.sku || quoted.lines?.[0]?.id || 'MODELED-JOB';
  const notes = [`participation=${level}`, `basis=manufacturing-quote`, `cents=${quoted.total}`];
  if (level === 'QUOTE_ONLY') notes.push('acceptance=blocked', 'code=ADMIN_HOLD');
  return projectAnswer({
    jobId, revisionId, status: 'SUPPORTABLE', ...pin,
    lines: [{
      sku, qty: quoted.picks?.[0]?.qty || 1, unitPriceUsd: totalUsd, lineTotalUsd: totalUsd,
      modeledWorkMinutes: Math.round((quoted.labor?.seconds || 0) / 60),
    }],
    totalUsd, notes,
  });
}

export async function answerPackage(db, config, pkg, opts = {}) {
  const level = levelOf(db.settings());
  const jobId = pkg?.packageId || pkg?.kind || 'job';
  const revisionId = revisionOf(pkg);
  const selectOn = pkg?.kind === 'wood-alcove' && config.woodService === 'select' &&
    selectProfileActive(opts.selectProfile);
  const lumber = new StoreOneAdapter({ selectStock: selectOn });
  const pin = await pinsOf(lumber);
  const notes = [`participation=${level}`];
  if (level === 'OFF') return refuse(jobId, revisionId, pin, 'ADMIN_HOLD', notes);
  if (!pkg?.definition) return refuse(jobId, revisionId, pin, 'MISSING_REQUIRED_FACT', [...notes, 'definition']);

  if (pkg.kind === 'wood-brace' || pkg.kind === 'wood-alcove') {
    const d = pkg.definition;
    const brace = pkg.kind === 'wood-brace';
    if (!brace) notes.push(selectOn ? 'routing=select-profile' : 'routing=reference-cell');
    if (level === 'SERVICE_PROVIDER') return refuse(jobId, revisionId, pin, 'SERVICE_UNSUPPORTED', [...notes, 'substitution=refused']);
    if (level === 'STOCK_AND_CUT' || config.woodService === 'cut-only')
      return refuse(jobId, revisionId, pin, 'OPERATION_NOT_REGISTERED', [...notes, 'cut-only']);
    const issue = scopeIssue(pkg, lumber);
    if (issue) return refuse(jobId, revisionId, pin, issue[0], [...notes, issue[1]]);
    if (brace) {
      const settings = db.settings();
      let priced;
      try {
        priced = quote(config, settings, yardInput(pkg), opts.now || Date.now());
      } catch (error) {
        if (!error.message.startsWith('REFRESH_COUNTS_')) throw error;
        return refuse(jobId, revisionId, pin, 'SERVICE_REQUIRES_REVIEW', [...notes, 'refresh stock counts']);
      }
      const answer = fromQuote(pkg, priced, pin, level);
      if (answer.status === 'SUPPORTABLE') {
        const row = settings.rows.find(r => r.storeSku === answer.lines[0].sku);
        if (row?.grade !== gradeFor(d.species) || row.species !== d.species ||
            row.actualW !== d.geometry.widthIn || row.actualT !== d.geometry.thicknessIn)
          return refuse(jobId, revisionId, pin, 'MATERIAL_NOT_IN_CATALOG', notes);
        answer.notes.push('scope=two SPF construction braces, parallel 30-degree face miters, centered spots');
      }
      return answer;
    }
    const parent = await lumber.evaluate({
      jobId, revisionId, sku: profile.sku, materialFamily: d.species, grade: gradeFor(d.species),
      nominal: nominalOf(d.geometry), lengthIn: d.geometry.lengthIn, qty: 1, operations: d.operations,
      parentProfiles: [{ mode: 'PARENT_FAR_EDGE_ONLY', removalIn: 0.5, pathLengthIn: 44, totalDepthIn: 0.75 }],
    });
    return projectAnswer(parent, [...notes, 'scope=one select pine parent, far edge 0.5 x 44 x 0.75 in',
      'acceptance=blocked', 'sku=' + profile.sku]);
  }

  if (pkg.kind === 'outdoor') {
    if (level === 'SERVICE_PROVIDER') {
      return refuse(jobId, revisionId, pin, 'SERVICE_UNSUPPORTED', [...notes, 'substitution=refused', `requested=${pkg.definition.species}`]);
    }
    const ops = pkg.definition.operations || [];
    if (level === 'STOCK_AND_CUT' && ops.some((op) => !CUTS.has(op))) {
      return refuse(jobId, revisionId, pin, 'OPERATION_NOT_REGISTERED', [...notes, `op=${ops.find((op) => !CUTS.has(op))}`]);
    }
    const species = pkg.definition.species;
    const nominal = nominalOf(pkg.definition.geometry);
    const answer = await lumber.evaluate({
      jobId, revisionId, materialFamily: species, grade: gradeFor(species),
      ...(nominal ? { nominal } : {}),
      lengthIn: pkg.definition.geometry?.lengthIn, qty: 1, operations: ops,
    });
    const tagged = projectAnswer(answer, [...notes, nominal ? `nominal=${nominal}` : 'nominal=unspecified']);
    if (level === 'QUOTE_ONLY' && tagged.status === 'SUPPORTABLE') tagged.notes.push('acceptance=blocked', 'code=ADMIN_HOLD');
    return tagged;
  }

  if (pkg.kind === 'window' || pkg.kind === 'door') {
    if (opts.specialty) {
      const specialty = new SpecialtyManufacturerAdapter({ connectionId: opts.specialty });
      const spin = await pinsOf(specialty);
      if (pkg.kind === 'window') {
        const openingId = pkg.definition.geometry?.openingId || 'W-001';
        const answer = await specialty.evaluate({
          jobId, revisionId, purpose: 'budget', sku: 'PV-SB-WIN-DH-ENDURE', method: 'insert', qty: 1,
          units: [{ openingId, unitId: openingId.replace('W-', 'U-') }],
          optionSkus: [], optionUnits: {}, services: ['STANDARD_INSTALL_WINDOW'],
        });
        return projectAnswer({ ...answer, ...spin }, [...notes, 'routing=provia-sandbox']);
      }
      const answer = await specialty.evaluate({
        jobId, revisionId, purpose: 'budget', sku: 'PV-SB-ENTRY-FIBER-3680', productFamily: 'entry_door', qty: 1,
      });
      return projectAnswer({ ...answer, ...spin }, [...notes, 'routing=provia-sandbox']);
    }
    if (level === 'SERVICE_PROVIDER' && pkg.definition.providerId && pkg.definition.services?.length) {
      return serviceAnswer(db, pkg, pin, notes, level);
    }
    return refuse(jobId, revisionId, pin, 'PRODUCT_FAMILY_UNKNOWN', notes);
  }

  if (pkg.kind === 'service-referral' || pkg.definition.providerId) {
    if (level !== 'SERVICE_PROVIDER') return refuse(jobId, revisionId, pin, 'SERVICE_UNSUPPORTED', [...notes, 'not-a-service-node']);
    const d = pkg.definition;
    if (d.species || d.requestedSpecies || d.grade || ('operations' in d && !same(d.operations, [])) ||
        Object.keys(d).some(k => !['geometry','species','requestedSpecies','operations','providerId','services'].includes(k)) ||
        Object.values(d.geometry || {}).some(v => v != null) || !Array.isArray(d.services) || !d.services.length)
      return refuse(jobId, revisionId, pin, 'SERVICE_UNSUPPORTED', [...notes, 'substitution=refused', `requested=${pkg.definition.species}`]);
    return serviceAnswer(db, pkg, pin, notes, level);
  }

  return refuse(jobId, revisionId, pin, 'MISSING_REQUIRED_FACT', [...notes, 'kind']);
}

async function serviceAnswer(db, pkg, fallbackPin, notes, level) {
  const adapter = new ServiceProviderAdapter();
  const providerId = pkg.definition.providerId;
  const services = pkg.definition.services || [];
  const live = db.settings().serviceCapacity?.[providerId] || {};
  for (const id of services) {
    if (Number.isInteger(live[id]?.remaining)) adapter.setCapacity(providerId, id, live[id].remaining);
  }
  const answer = await adapter.evaluate({
    jobId: pkg.packageId || 'service', revisionId: revisionOf(pkg), providerId, services, qty: 1,
    ...(pkg.definition.species ? { materialFamily: pkg.definition.species } : {}),
  });
  const pin = await pinsOf(adapter);
  const tagged = projectAnswer({ ...answer, ...pin }, [...notes, `provider=${providerId}`, `remaining=${services.map((id) => live[id]?.remaining ?? 'na').join(',')}`]);
  if (!tagged.catalogHash) Object.assign(tagged, fallbackPin);
  if (level === 'QUOTE_ONLY' && tagged.status === 'SUPPORTABLE') tagged.notes.push('acceptance=blocked', 'code=ADMIN_HOLD');
  return tagged;
}

export async function answerEnvelope(db, config, body, opts = {}) {
  const packages = packagesOf(body);
  const answers = [];
  for (const pkg of packages) answers.push(await answerPackage(db, config, pkg, opts));
  return {
    contractVersion: 'store-node-reply-v1',
    nodeId: opts.nodeId || config.location,
    displayName: config.name,
    participationLevel: levelOf(db.settings()),
    answers,
  };
}

function yardInput(pkg) {
  const project = ('p' + randomUUID()).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);
  if (pkg.kind === 'wood-brace') {
    return { project, revision: 1, inquiry: scenarios.brace, services: ['B01', 'E01', 'E07', 'B08'], method: 'pickup' };
  }
  if ((pkg.kind === 'service-referral' || pkg.definition?.providerId) && !pkg.definition?.species) {
    const referral = { providerId: pkg.definition.providerId, services: pkg.definition.services };
    const inquiry = { requestType: pkg.kind, demand: referral,
      manifest: { jobId: pkg.packageId, revision: revisionOf(pkg), boardPartIds: [] } };
    return { project, revision: 1, inquiry, services: [], method: 'pickup', referral };
  }
  return null;
}

export { packageApprovalRevision };

function stampBinding(answer, binding) {
  return {
    ...answer,
    approvalRevision: binding.approvalRevision,
    previewExpiresAt: binding.previewExpiresAt,
    ...(binding.previewTokenDigest ? { previewTokenDigest: binding.previewTokenDigest } : {}),
  };
}

export async function acceptPackage(db, config, body, opts = {}) {
  const pkg = body?.package?.schema === 'work-package-v1'
    ? structuredClone(body.package)
    : body?.schema === 'work-package-v1' ? structuredClone(body) : null;
  const now = opts.now || Date.now();
  const pin = await pinsOf(new StoreOneAdapter());
  if (!pkg) return refuse('accept', 'r1', pin, 'MISSING_REQUIRED_FACT', ['binding=package']);
  const binding = readAcceptBinding(body, pkg, now);
  if (!binding.ok) {
    return refuse(pkg.packageId || pkg.kind || 'accept', revisionOf(pkg), pin, binding.code, ['binding=refused', 'reserved=false']);
  }
  const preview = await answerPackage(db, config, pkg, opts);
  const level = levelOf(db.settings());
  if (level === 'OFF' || level === 'QUOTE_ONLY') {
    return stampBinding(projectAnswer({
      ...preview, status: 'REFUSED', refuseCode: 'ADMIN_HOLD', refuseMessage: codes.ADMIN_HOLD, lines: undefined, totalUsd: undefined,
    }, ['acceptance=blocked']), binding);
  }
  if (preview.status !== 'SUPPORTABLE') return stampBinding(preview, binding);
  if (pkg.kind === 'wood-alcove')
    return stampBinding(refuse(pkg.packageId, preview.revisionId, pin, 'SERVICE_UNSUPPORTED', ['reason=no-yard-reservation']), binding);
  const input = yardInput(pkg);
  if (!input) {
    return stampBinding(projectAnswer(preview, ['accepted=false', 'reason=no-yard-reservation']), binding);
  }
  const release = opts.release || 'local-test';
  let quoted;
  try {
    quoted = execute(db, config, 'manager', { key: randomUUID(), action: 'quote', release, input }, now);
  } catch (error) {
    const code = terminal.has(error.message) ? error.message : 'SERVICE_UNSUPPORTED';
    return stampBinding(refuse(pkg.packageId || pkg.kind, preview.revisionId, { catalogHash: preview.catalogHash, stockHash: preview.stockHash, envelopeHash: preview.envelopeHash }, code, [`participation=${level}`, error.message]), binding);
  }
  if (quoted.state !== 'QUOTED') {
    const code = terminal.has(quoted.issues?.[0]) ? quoted.issues[0] : 'SERVICE_UNSUPPORTED';
    return stampBinding(refuse(pkg.packageId || pkg.kind, preview.revisionId, { catalogHash: preview.catalogHash, stockHash: preview.stockHash, envelopeHash: preview.envelopeHash }, code, [`participation=${level}`]), binding);
  }
  let accepted;
  try {
    accepted = execute(db, config, 'manager', {
      key: randomUUID(), action: 'accept', release, id: quoted.id, version: quoted.version,
      scope: quoted.scope, definition: quoted.definition, consent: true,
    }, now);
  } catch (error) {
    const code = terminal.has(error.message) ? error.message : 'SERVICE_UNSUPPORTED';
    return stampBinding(refuse(pkg.packageId || pkg.kind, preview.revisionId, { catalogHash: preview.catalogHash, stockHash: preview.stockHash, envelopeHash: preview.envelopeHash }, code, [`participation=${level}`, error.message]), binding);
  }
  const slots = accepted.serviceReservation?.remaining || null;
  const saved = db.job(accepted.id);
  saved.binding = {
    packageId: pkg.packageId, revisionId: preview.revisionId,
    ...(pkg.kind === 'wood-brace' ? { definition: pkg.definition } : {}),
    approvalRevision: binding.approvalRevision,
    previewExpiresAt: binding.previewExpiresAt,
    targetYard: opts.nodeId || config.location,
  };
  db.save(saved);
  return stampBinding(projectAnswer({
    ...preview,
    status: 'SUPPORTABLE',
    notes: [...(preview.notes || []), 'accepted=true', `state=${accepted.state}`, slots ? `remaining=${JSON.stringify(slots)}` : 'remaining=na'],
  }), binding);
}

export function nodeStatus(db, config, extras = {}) {
  const settings = db.settings();
  return {
    nodeId: extras.nodeId || config.location,
    location: config.location,
    name: config.name,
    participationLevel: levelOf(settings),
    specialty: extras.specialty || null,
    serviceCapacity: settings.serviceCapacity || {},
  };
}
