// Live node evaluation of a whole-of-home work package. Prices come from the
// yard quote engine or the declared StorePort adapters. No species substitution.
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { scenarios } from '../../22-data-model/domain.mjs';
import { quote } from '../../34-commercial/quote.mjs';
import { execute } from '../../36-api/workflow.mjs';
import { isDeepStrictEqual as same } from 'node:util';
import { profileEligible } from './select-allocation.mjs';
import { braceEligibility } from './wood.mjs';
import { levelOf } from './participation.mjs';
import { packageApprovalRevision, readAcceptBinding } from './accept-binding.mjs';
import { StoreOneAdapter } from '../adapters/store-one-adapter.mjs';
import { ServiceProviderAdapter } from '../adapters/service-provider-adapter.mjs';
import { SpecialtyManufacturerAdapter } from '../adapters/specialty-manufacturer-adapter.mjs';

const codes = JSON.parse(readFileSync(new URL('../contracts/refuse-codes-v1.json', import.meta.url), 'utf8')).codes;
const profile = JSON.parse(readFileSync(new URL('../contracts/select-profile.json', import.meta.url), 'utf8'));
const CUTS = new Set(['CROSSCUT', 'RIP', 'MITER_LIMITED']);
const terminal = new Set(['ADMIN_HOLD', 'OPERATION_NOT_REGISTERED', 'SERVICE_UNSUPPORTED', 'SERVICE_UNKNOWN', 'SPECIES_NOT_OFFERED', 'MATERIAL_NOT_IN_CATALOG', 'PRODUCT_FAMILY_UNKNOWN', 'LENGTH_EXCEEDS_ENVELOPE', 'WIDTH_EXCEEDS_ENVELOPE', 'INVALID_QUANTITY', 'STOCK_LENGTH_INSUFFICIENT', 'MISSING_REQUIRED_FACT', 'STOCK_UNAVAILABLE', 'SPECIALTY_SKU_NOT_FOUND', 'SPECIALTY_SCOPE_INVALID', 'SPECIALTY_SERVICE_NOT_APPLICABLE', 'SPECIALTY_OPTION_NOT_APPLICABLE', 'ENVELOPE_VERSION_MISMATCH', 'SPECIALTY_BASIS_CHANGED', 'GRADE_NOT_OFFERED', 'SERVICE_REQUIRES_REVIEW', 'PREVIEW_BINDING_MISSING', 'PREVIEW_REVISION_MISMATCH', 'PREVIEW_EXPIRED']);

// Registered service scopes for this modeled yard. No implied extras.
const scopes = new Map([
  ['wood-brace', [['crosscut','miter'], ['spot'], ['assembly','finish']]],
  ['wood-alcove', [['crosscut'], ['spot','profile'], ['install']]],
  ['outdoor', [['crosscut'], [], ['ledger attachment','flashing']]],
  ['window', [[], ['WINDOW_INSTALL'], ['interior casing']]],
  ['door', [[], ['DOOR_INSTALL'], ['storm door']]],
  ['service-referral', [[], ['ASSEMBLY'], ['material supply']]],
]);

function scoped(pkg) {
  const d = pkg?.definition;
  const expected = scopes.get(pkg?.kind);
  if (!expected || !d || !same(d.laborScope, {included: expected[0], requested: expected[1]}) ||
      !same(d.exclusions, expected[2])) return false;
  if (pkg.kind === 'service-referral' && !same(d.services, d.laborScope.requested)) return false;
  return true;
}

export function validDisclosure(body) {
  const exact = (o, keys) => o && typeof o === 'object' && !Array.isArray(o) &&
    Object.keys(o).length === keys.length && keys.every(k => Object.hasOwn(o,k));
  const text = s => typeof s === 'string' && /^[A-Za-z0-9_:. -]{1,96}$/.test(s);
  const list = a => Array.isArray(a) && a.length <= 32 && a.every(text);
  const number = n => typeof n === 'number' && Number.isFinite(n) && n > 0;
  const packages = body?.packages;
  if (!exact(body,['schema','packages']) || body.schema !== 'authorized-work-v2' ||
      !Array.isArray(packages) || !packages.length || packages.length > 32 ||
      new Set(packages.map(p => p?.packageId)).size !== packages.length) return false;
  return packages.every(p => {
    if (!exact(p,['schema','packageId','revisionId','kind','definition']) || p.schema !== 'work-package-v2' ||
        !text(p.packageId) || !text(p.revisionId) || !scopes.has(p.kind)) return false;
    const d = p.definition;
    if (!exact(d,['geometry','machining','operations','species','requestedSpecies','grade','providerId','services','laborScope','exclusions']) ||
        !exact(d.geometry,['lengthIn','widthIn','thicknessIn','openingId']) ||
        !exact(d.laborScope,['included','requested']) ||
        ![d.operations,d.services,d.laborScope.included,d.laborScope.requested,d.exclusions].every(list) ||
        ![d.grade,d.species,d.requestedSpecies,d.providerId,d.geometry.openingId].every(v => v === null || text(v)) ||
        ![d.geometry.lengthIn,d.geometry.widthIn,d.geometry.thicknessIn].every(v => v === null || number(v))) return false;
    const m = d.machining;
    if (p.kind === 'wood-brace') return exact(m,['quantity','angle','plane','ends','datum','spotXIn']) &&
      [m.quantity,m.angle,m.spotXIn].every(number) && [m.plane,m.ends,m.datum].every(text);
    if (p.kind === 'wood-alcove') return exact(m,['mode','removalIn','pathLengthIn','totalDepthIn']) &&
      text(m.mode) && [m.removalIn,m.pathLengthIn,m.totalDepthIn].every(number);
    return m === null;
  });
}

function packagesOf(body) {
  if (!body || typeof body !== 'object') return [];
  if (['work-package-v1','work-package-v2'].includes(body.schema)) return [body];
  if (Array.isArray(body.packages)) return body.packages;
  if (['work-package-v1','work-package-v2'].includes(body.package?.schema)) return [body.package];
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
  if (!pkg) return 'r1';
  return String(pkg.revisionId ?? pkg.revision ?? packageApprovalRevision(pkg));
}

// Compact comparison requests identify only these two modeled scopes. A
// different or more detailed definition requires its own complete evaluation.
function scopeIssue(pkg, lumber) {
  const d = pkg.definition;
  const brace = pkg.kind === 'wood-brace';
  const demand = brace ? braceInquiry(pkg).demand : null;
  const expected = brace
    ? { lengthIn: demand.parts[0].lengthIn, widthIn: 3.5, thicknessIn: 1.5 }
    : { lengthIn: 72, widthIn: profile.stockWidthIn, thicknessIn: profile.stockThicknessIn };
  const ops = brace ? demand.requiredOps : ['CROSSCUT', 'SPOT_ON_LOCATION', 'MILL_LONGITUDINAL_PROFILE'];
  if (!['work-package-v1','work-package-v2'].includes(pkg.schema) || typeof pkg.packageId !== 'string' || !pkg.packageId.trim() ||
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
  if (brace && braceEligibility(demand, lumber.envelope) !== 'FULL')
    return ['SERVICE_UNSUPPORTED', 'brace geometry mismatch'];
  if (pkg.schema === 'work-package-v2') {
    const features = brace ? { quantity: demand.parts.length, angle: demand.sawAngleDeg, plane: demand.cutPlane,
      ends: demand.endRelation, datum: demand.lengthDatum, spotXIn: demand.parts[0].features[0].xIn }
      : { mode: 'PARENT_FAR_EDGE_ONLY', removalIn: 0.5, pathLengthIn: 44, totalDepthIn: 0.75 };
    if (!same(d.machining, features) || d.grade !== gradeFor(d.species))
      return ['SERVICE_UNSUPPORTED', 'machining or grade outside scope'];
  }
  if (pkg.unresolved != null && !same(pkg.unresolved, [])) return ['MISSING_REQUIRED_FACT', 'unresolved facts'];
  if (Object.keys(pkg).some(k => !['schema','packageId','kind','definition','revisionId','revision','unresolved'].includes(k)) ||
      Object.keys(d).some(k => !(pkg.schema === 'work-package-v2' && k === 'machining') && !['geometry','species','requestedSpecies','grade','operations','providerId','services','laborScope','exclusions'].includes(k)) ||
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
  const local = opts.desk ? db.settings() : null;
  const selectOn = local ? local.profileEnabled : pkg?.kind === 'wood-alcove' && config.woodService === 'select' &&
    selectProfileActive(opts.selectProfile);
  const lumber = local ? opts.desk.adapter(local) : new StoreOneAdapter({ selectStock: selectOn });
  const pin = await pinsOf(lumber);
  const notes = [`participation=${level}`];
  if (level === 'OFF') return refuse(jobId, revisionId, pin, 'ADMIN_HOLD', notes);
  if (pkg?.schema === 'work-package-v2' && (typeof pkg.packageId !== 'string' || !pkg.packageId.trim() || typeof pkg.revisionId !== 'string' ||
      !pkg.revisionId.trim() || Object.keys(pkg).some(k => !['schema','packageId','kind','revisionId','definition'].includes(k))))
    return refuse(jobId, revisionId, pin, 'MISSING_REQUIRED_FACT', notes);
  if (pkg?.schema === 'work-package-v2' && !scoped(pkg))
    return refuse(jobId, revisionId, pin, 'SERVICE_UNSUPPORTED', ['scope or exclusions not supported']);
  if (!pkg?.definition) return refuse(jobId, revisionId, pin, 'MISSING_REQUIRED_FACT', [...notes, 'definition']);

  if (local && !opts.desk.kinds.includes(pkg.kind))
    return refuse(jobId, revisionId, pin, 'SERVICE_UNSUPPORTED', [...notes, 'outside published scope']);
  if (pkg.kind === 'wood-brace' || pkg.kind === 'wood-alcove') {
    const d = pkg.definition;
    if (config.stock === 'empty' && pkg.kind === 'wood-alcove')
      return refuse(jobId, revisionId, pin, 'STOCK_UNAVAILABLE', notes);
    const brace = pkg.kind === 'wood-brace';
    if (!brace) notes.push(selectOn ? 'routing=select-profile' : 'routing=reference-cell');
    if (level === 'SERVICE_PROVIDER') return refuse(jobId, revisionId, pin, 'SERVICE_UNSUPPORTED', [...notes, 'substitution=refused']);
    if (level === 'STOCK_AND_CUT' || config.woodService === 'cut-only')
      return refuse(jobId, revisionId, pin, 'OPERATION_NOT_REGISTERED', [...notes, 'cut-only']);
    if (local && !local.operations.CROSSCUT)
      return refuse(jobId, revisionId, pin, 'OPERATION_NOT_REGISTERED', ['crosscut unavailable']);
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
      if (local && priced.total != null && priced.total < local.minimumCents)
        return refuse(jobId, revisionId, pin, 'ADMIN_HOLD', ['below pickup minimum in cents=' + local.minimumCents]);
      const answer = fromQuote(pkg, priced, pin, level);
      if (answer.status === 'SUPPORTABLE') {
        const row = settings.rows.find(r => r.storeSku === answer.lines[0].sku);
        if (row?.grade !== gradeFor(d.species) || row.species !== d.species ||
            row.actualW !== d.geometry.widthIn || row.actualT !== d.geometry.thicknessIn)
          return refuse(jobId, revisionId, pin, 'MATERIAL_NOT_IN_CATALOG', notes);
        if (local || opts.explain) {
          answer.notes.push('service cents=' + priced.extras, 'parent unit USD=' + row.sellingPrice);
          if (local) answer.notes.push('pickup lead days=' + local.leadDays);
        }
        answer.notes.push('scope=two SPF construction braces, parallel 30-degree face miters, centered spots');
      }
      return answer;
    }
    if (!profileEligible(lumber.envelope.operations.MILL_LONGITUDINAL_PROFILE))
      return refuse(jobId, revisionId, pin, 'OPERATION_NOT_REGISTERED', notes);
    if (local && (local.seconds <= 0 || Date.now()-local.parent.countAt >= config.inventoryHours*3600000))
      return refuse(jobId, revisionId, pin, 'SERVICE_REQUIRES_REVIEW', ['verify staffing and parent stock count']);
    const parent = await lumber.evaluate({
      jobId, revisionId, sku: profile.sku, materialFamily: d.species, grade: gradeFor(d.species),
      nominal: nominalOf(d.geometry), lengthIn: d.geometry.lengthIn, qty: 1, operations: d.operations,
      parentProfiles: [d.machining ?? { mode: 'PARENT_FAR_EDGE_ONLY', removalIn: 0.5, pathLengthIn: 44, totalDepthIn: 0.75 }],
    });
    return projectAnswer(parent, [...notes, 'scope=one select pine parent, far edge 0.5 x 44 x 0.75 in',
      'acceptance=blocked', 'sku=' + profile.sku]);
  }

  if (pkg.kind === 'outdoor') {
    if (level === 'SERVICE_PROVIDER') {
      return refuse(jobId, revisionId, pin, 'SERVICE_UNSUPPORTED', [...notes, 'substitution=refused', `requested=${pkg.definition.species}`]);
    }
    if (config.stock === 'empty') return refuse(jobId, revisionId, pin, 'STOCK_UNAVAILABLE', notes);
    const d = pkg.definition;
    if (pkg.schema === 'work-package-v2' && (!d.species || d.species !== d.requestedSpecies ||
        (d.grade != null && d.grade !== gradeFor(d.species)) || !nominalOf(d.geometry || {}) ||
        !Number.isFinite(d.geometry?.lengthIn) || d.geometry.lengthIn <= 0 ||
        !Array.isArray(d.operations) || !d.operations.length || d.machining || d.services?.length))
      return refuse(jobId, revisionId, pin, 'SERVICE_UNSUPPORTED', notes);
    const ops = d.operations || [];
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
    const d = pkg.definition;
    const window = pkg.kind === 'window';
    if (pkg.schema === 'work-package-v2' && (!(window ? /^W-0(0[1-9]|1[0-4])$/ : /^D-001$/).test(d.geometry?.openingId) ||
        Object.entries(d.geometry).some(([k,v]) => k !== 'openingId' && v != null) ||
        d.operations?.length || d.species || d.requestedSpecies || d.machining || d.grade ||
        d.providerId !== 'gate-city-install' || !same(d.services, [window ? 'WINDOW_INSTALL' : 'DOOR_INSTALL'])))
      return refuse(jobId, revisionId, pin, 'SPECIALTY_SCOPE_INVALID', notes);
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

  if (pkg.kind === 'service-referral') {
    if (level !== 'SERVICE_PROVIDER') return refuse(jobId, revisionId, pin, 'SERVICE_UNSUPPORTED', [...notes, 'not-a-service-node']);
    const d = pkg.definition;
    if (d.species != null || d.requestedSpecies != null || d.grade != null || d.machining != null || ('operations' in d && !same(d.operations, [])) ||
        Object.keys(d).some(k => !['geometry','species','requestedSpecies','operations','providerId','services','grade','machining','laborScope','exclusions'].includes(k)) ||
        Object.values(d.geometry || {}).some(v => v != null) || !Array.isArray(d.services) || !d.services.length ||
        !/^[a-z0-9-]{1,40}$/.test(d.providerId || '') || new Set(d.services).size !== d.services.length ||
        d.services.some(id => typeof id !== 'string' || !/^[A-Z0-9_]{1,40}$/.test(id)))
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
  if (pkg.kind === 'service-referral' && services.some(id => !Number.isInteger(live[id]?.remaining)))
    return refuse(pkg.packageId, revisionOf(pkg), fallbackPin, 'SERVICE_UNKNOWN', notes);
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
  const offers = [];
  const nodeId = opts.nodeId || config.location;
  for (const pkg of packages) {
    const settings = db.settings();
    const basis = packageApprovalRevision(settings);
    const now = opts.now ?? Date.now();
    const answer = await answerPackage(db, config, pkg, opts);
    answers.push(answer);
    if (!opts.actor || pkg?.schema !== 'work-package-v2' || answer.status !== 'SUPPORTABLE' ||
        !['wood-brace', 'service-referral'].includes(pkg.kind) || levelOf(db.settings()) === 'QUOTE_ONLY' ||
        basis !== packageApprovalRevision(db.settings())) continue;
    const brace = pkg.kind === 'wood-brace';
    const row = brace && settings.rows.find(r => r.storeSku === answer.lines[0].sku);
    const expiry = Math.min(now + config.minutesValid * 60000,
      brace ? (row.countAt ?? settings.stockAt) + config.inventoryHours * 3600000 : Infinity);
    if (expiry <= now) continue;
    const offer = {
      schema: 'store-offer-v2', id: randomUUID(), nodeId, location: config.location, packageId: pkg.packageId,
      approvalRevision: packageApprovalRevision(pkg), totalCents: Math.round(answer.totalUsd * 100),
      revisionId: answer.revisionId, expiresAt: new Date(expiry).toISOString(),
      publication: settings.version, method: brace ? 'pickup' : 'service', physicalRelease: false,
      terms: brace ? settings.terms : { providerId: pkg.definition.providerId, services: pkg.definition.services },
    };
    db.run('INSERT INTO offers(id,actor,data) VALUES(?,?,?)', offer.id, opts.actor,
      JSON.stringify({ offer, basis, answer, release: opts.release || 'local-test' }));
    offers.push(offer);
  }
  return {
    contractVersion: 'store-node-reply-v1',
    ...(body?.schema === 'authorized-work-v2' ? { storePort: 'StorePort-v2',
      revisions: packages.map(packageApprovalRevision) } : {}),
    nodeId, offers,
    displayName: config.name,
    participationLevel: levelOf(db.settings()),
    answers,
  };
}

// The legacy compact request identifies the reference pair only. In v2 the
// yard retains its process template, while the owner sets the finished length.
function braceInquiry(pkg) {
  const input = structuredClone(scenarios.brace);
  const { demand, manifest } = input;
  manifest.jobId = demand.configurationId = pkg.packageId;
  manifest.revision = demand.configurationVersion = revisionOf(pkg);
  input.requestId = packageApprovalRevision(pkg);
  if (pkg.schema === 'work-package-v2') {
    for (const part of demand.parts) {
      part.lengthIn = pkg.definition.geometry?.lengthIn;
      part.features[0].xIn = part.lengthIn / 2;
    }
  }
  return input;
}

function yardInput(pkg) {
  const project = ('p' + randomUUID()).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 60);
  if (pkg.kind === 'wood-brace') {
    return { project, revision: 1, inquiry: braceInquiry(pkg), services: ['B01', 'E01', 'E07', 'B08'], method: 'pickup' };
  }
  if (pkg.kind === 'service-referral') {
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
  const pkg = structuredClone(body?.package);
  const now = opts.now ?? Date.now();
  const pin = await pinsOf(opts.desk ? opts.desk.adapter(db.settings()) : new StoreOneAdapter());
  const reject = (code, reason) => refuse(pkg?.packageId || 'accept', revisionOf(pkg), pin, code, [reason, 'reserved=false']);
  if (!pkg) return reject('MISSING_REQUIRED_FACT', 'package');
  const binding = readAcceptBinding(body, pkg, now);
  if (!binding.ok && binding.code !== 'PREVIEW_EXPIRED') return reject(binding.code, 'binding');
  const level = levelOf(db.settings());
  const row = typeof body.offer?.id === 'string' && db.get('SELECT * FROM offers WHERE id=?', body.offer.id);
  if (!row && !binding.ok) return reject(binding.code, 'binding');
  if (!row && ['OFF','QUOTE_ONLY'].includes(level)) return stampBinding(reject('ADMIN_HOLD', level), binding);
  if (!row || !opts.actor || row.actor !== opts.actor || body.schema !== 'store-accept-v2' ||
      body.consent !== true || pkg.schema !== 'work-package-v2') return reject('SERVICE_UNSUPPORTED', 'offer required');
  const { offer, basis, answer, release } = JSON.parse(row.data);
  if (!same(offer, body.offer) || offer.nodeId !== (opts.nodeId || config.location) ||
      offer.location !== config.location || body.approvalRevision !== offer.approvalRevision)
    return reject('PREVIEW_REVISION_MISMATCH', 'offer changed');
  if (Object.keys(body).some(k => !['schema','package','offer','consent','approvalRevision','previewExpiresAt','previewTokenDigest','lookupOnly'].includes(k)))
    return reject('PREVIEW_REVISION_MISMATCH', 'unexpected decision fields');
  if ('lookupOnly' in body && typeof body.lookupOnly !== 'boolean') return reject('PREVIEW_BINDING_MISSING','lookupOnly');
  const { lookupOnly, ...request } = body;
  const decision = packageApprovalRevision(request);
  function replay(data) {
    const saved = JSON.parse(data);
    return saved.decision === decision ? saved.receipt : reject('PREVIEW_REVISION_MISMATCH', 'decision changed');
  }
  if (row.receipt) return replay(row.receipt);
  if (lookupOnly) return reject('SERVICE_REQUIRES_REVIEW', 'no committed receipt');
  if (!binding.ok || now >= Date.parse(offer.expiresAt)) return reject('PREVIEW_EXPIRED', 'renew approval');
  const current = await answerPackage(db, config, pkg, opts);
  try {
    return db.transaction(() => {
      const prior = db.get('SELECT receipt FROM offers WHERE id=?', offer.id);
      if (prior.receipt) return replay(prior.receipt);
      const clock = opts.now ?? Date.now();
      if (clock >= Math.min(Date.parse(offer.expiresAt), Date.parse(binding.previewExpiresAt)))
        return reject('PREVIEW_EXPIRED', 'renew approval');
      if (basis !== packageApprovalRevision(db.settings()) || release !== (opts.release || 'local-test') ||
          current.status !== 'SUPPORTABLE' || !same({ ...current, evaluatedAt: answer.evaluatedAt }, answer))
        return reject('SERVICE_REQUIRES_REVIEW', 'renew approval');
      const quoted = execute(db, config, 'manager', {
        key: randomUUID(), action: 'quote', release, input: yardInput(pkg),
      }, clock);
      if (quoted.state !== 'QUOTED' || quoted.total !== offer.totalCents) throw Error('REQUOTE_REQUIRED');
      const accepted = execute(db, config, 'manager', {
        key: offer.id, action: 'accept', release, id: quoted.id, version: quoted.version,
        scope: quoted.scope, definition: quoted.definition, consent: true,
      }, clock);
      const saved = db.job(accepted.id);
      saved.binding = { packageId: pkg.packageId, revisionId: answer.revisionId, definition: pkg.definition,
        approvalRevision: offer.approvalRevision, previewExpiresAt: binding.previewExpiresAt,
        targetYard: offer.nodeId, offerId: offer.id };
      db.save(saved);
      const receipt = stampBinding({ ...answer, offer, receiptId: accepted.id, physicalRelease: false,
        notes: [...answer.notes, 'accepted=true', 'state=RESERVED',
          'remaining=' + (JSON.stringify(accepted.serviceReservation?.remaining) || 'na')] }, binding);
      db.run('UPDATE offers SET receipt=? WHERE id=?', JSON.stringify({ decision, receipt }), offer.id);
      return receipt;
    });
  } catch (error) {
    return reject(terminal.has(error.message) ? error.message : 'SERVICE_REQUIRES_REVIEW', 'renew approval');
  }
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
