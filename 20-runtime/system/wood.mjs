// Store-owned D1 budget. Section 09 evaluates machine eligibility only.
// A separate StorePort inquiry must cover the whole parent before quoting.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual as same } from 'node:util';
import { pathToFileURL } from 'node:url';
import { estimate } from '../../14-manufacturing-core/estimate.mjs';
import { select } from '../../14-manufacturing-core/catalog.mjs';
import { allocate } from './select-allocation.mjs';
import Store from '../adapters/store-one-adapter.mjs';
import { SystemStoreConsumer } from './store-consumer.mjs';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const bridge = JSON.parse(readFileSync(new URL('../data/manufacturing-bridge.json', import.meta.url)));
const miter = 'MITER_LIMITED', spot = 'SPOT_ON_LOCATION';

function problem(base, status, code, explanation, remedy, evidence = {}) {
  return { ...base, status, code, explanation, remedy, ...evidence };
}

export function matchesBraceGeometry(d) {
  return d?.parts?.length === 2 &&
    same(d.materialDemand, { form: 'board', species: 'spf', nominalT: 2, nominalW: 4 }) &&
    same(d.requiredOps, [miter, spot]) && d.sawAngleDeg > 0 &&
    d.parts.every(p => p.lengthIn === d.parts[0].lengthIn && p.features?.length === 1 &&
      same(p.features[0], { featureId: p.features[0].featureId, kind: spot, xIn: p.lengthIn / 2,
        locationRule: 'CENTERED_ON_PART', acrossWidthRule: 'CENTERED_ON_WIDE_FACE' }));
}

export function braceEligibility(d, { operations, limits }) {
  if (!matchesBraceGeometry(d) || !operations[miter]?.registered) return 'CAPABILITY_NOT_REGISTERED';
  if (d.sawAngleDeg > operations[miter].maxAngleDeg ||
      d.parts.some(p => p.lengthIn < limits.minFinishedLengthIn || p.lengthIn > limits.maxFinishedLengthIn))
    return 'DIMENSION_OUT_OF_ENVELOPE';
  return operations[spot]?.registered ? 'FULL' : 'CUT_ONLY';
}

export async function evaluate(input, { cutOnly = false, selectStock = false, yard } = {}) {
  const { definition, provenance } = input;
  const { demand: d, requestType } = definition;
  const store = new Store({ selectStock });
  const base = {
    schema: 'store-one/wood-budget/v1', supplier: 'store-one-reference',
    ...(yard ? { nodeId: yard.nodeId, publication: yard.inventory.clock } : {}),
    priceBasis: 'MODELED', simulated: true, physicalRelease: false,
    jobId: d.configurationId, revision: d.configurationVersion, requestHash: hash(input),
    pins: await store.getPins(), evaluatedAt: new Date().toISOString(),
  };
  if (input.schema !== 'user-1/wood/v1' || !same(Object.keys(input).sort(), ['definition','provenance','schema']) ||
      provenance?.source !== 'User-1' || provenance.status !== 'Confirmed' ||
      typeof provenance.confidence !== 'string' || !provenance.confidence.trim() ||
      typeof provenance.date !== 'string' || !Number.isFinite(Date.parse(provenance.date)) || provenance.definitionHash !== hash(definition) ||
      !same(provenance.covers, ['measurements', 'operations', 'material', 'datum'])) {
    return problem(base, 'UNRESOLVED', 'PROVENANCE_INCOMPLETE',
      'The definition has no matching owner confirmation.', 'Confirm the source, date and complete definition.');
  }
  if (yard && ['OFF','SERVICE_PROVIDER'].includes(yard.level))
    return problem(base, 'REFUSED', 'CAPABILITY_NOT_REGISTERED', 'Wood service is disabled.', 'Choose another yard.');
  if (yard?.empty)
    return problem(base, 'UNAVAILABLE', 'INVENTORY_INSUFFICIENT', 'The yard has no stock.', 'Request a new budget.');
  if (requestType === 'CUT_PACKAGE_V1') {
    const result = estimate(definition, selectStock ? select.edition : 'base');
    const { answer } = result;
    if (selectStock) base.manufacturingEdition = { name: select.edition, hash: hash(select) };
    const evidence = { manufacturing: answer };
    if (!answer.complete) {
      const missing = answer.reasonCodes.includes('NO_MATCHING_BOARD_OFFERING');
      const requested = Array.isArray(d.cutPackages) && d.cutPackages.find(g => g?.packageId === answer.reasonRecords[0]?.subject);
      const restricted = selectStock && select.boards.find(row =>
        row.species === requested?.material?.species && !row.offered);
      if (restricted && answer.reasonCodes.includes('NOT_OFFERED'))
        return problem(base, answer.status, 'INVENTORY_INSUFFICIENT', restricted.reason,
          'Obtain a new yard determination or choose an eligible species.',
          { ...evidence, restrictedSku: restricted.storeSku });
      const description = requested?.material ? requested.material.species + ' ' + requested.material.nominalT +
        '×' + requested.material.nominalW + ' ' + requested.material.grade : 'requested board';
      return problem(base, answer.status, missing ? 'INVENTORY_INSUFFICIENT' : 'CONTRADICTION_UNRESOLVED',
        missing ? 'No eligible ' + description + ' in the section 09 manufacturing subset. ' +
          'A runtime listing alone cannot qualify it.' : answer.reasonMessage,
        missing ? 'Qualify the required boards, milling and hardware or revise the scope.' :
          'Review the reported requirements before resubmission.', evidence);
    }
    if (selectStock) return allocate(base, store, definition, result);
    return problem(base, 'UNRESOLVED', 'CAPABILITY_NOT_REGISTERED',
      'No complete StorePort allocation for this cut package.',
      'Qualify each material and operation before pricing.');
  }
  const eligibility = requestType === 'USER_DEFINED_BOARD_V1' && d?.classId === 'user_defined_board'
    ? braceEligibility(d, store.envelope) : 'CAPABILITY_NOT_REGISTERED';
  if (eligibility === 'CAPABILITY_NOT_REGISTERED') {
    return problem(base, 'REFUSED', 'CAPABILITY_NOT_REGISTERED',
      'This service covers two SPF braces with parallel face miters and centered spots.',
      'Request a separate evaluation for other work.');
  }
  if (eligibility === 'DIMENSION_OUT_OF_ENVELOPE') {
    return problem(base, 'REFUSED', 'DIMENSION_OUT_OF_ENVELOPE',
      'Finished length or miter exceeds the declared D-001 limits.', 'Review the angle and finished lengths.');
  }
  if (cutOnly || eligibility === 'CUT_ONLY') {
    // Validate the complete original before making a separately scoped offer.
    const full = estimate(definition);
    if (!full.answer.complete) return price(base, store, definition, yard);
    const proposed = structuredClone(definition);
    const unfinished = proposed.demand.parts.map(part => ({
      partId: part.partId, feature: part.features[0], responsible: 'Customer',
      task: 'Complete the centered spot. A spot is not a finished hole.',
    }));
    for (const part of proposed.demand.parts) part.features = [];
    proposed.demand.declaredSpotCount = 0;
    proposed.demand.requiredOps = [miter];
    proposed.manifest.featureIds = [];
    const offer = await price(base, store, proposed, yard);
    if (offer.status !== 'SUPPORTABLE') return offer;
    return { ...offer, status: 'PARTIAL_OFFER', proposed, unfinished,
      code: 'PARTIAL_OFFER_REQUIRES_AGREEMENT',
      explanation: 'Simulated cut-only service. Both centered spots remain customer work.',
      remedy: 'Agree to both outstanding spots or decline the offer.',
      limitations: ['No spots included. No physical release or reservation.'] };
  }
  return price(base, store, definition, yard);
}

async function price(base, store, definition, yard) {
  const { answer: a, audit } = estimate(definition);
  if (!a.complete) {
    const code = a.status === 'UNAVAILABLE' || a.reasonCodes.includes('NO_MATCHING_BOARD_OFFERING')
      ? 'INVENTORY_INSUFFICIENT'
      : a.reasonCodes.some(c => /LENGTH|ANGLE|WIDTH|THICKNESS/.test(c))
        ? 'DIMENSION_OUT_OF_ENVELOPE' : 'CONTRADICTION_UNRESOLVED';
    return problem(base, a.status, code, a.reasonMessage,
      'Check the listed machine constraints, manifest and available stock.', { manufacturing: a });
  }
  const stock = a.selectedStock[0];
  // The yard must also cover the exact parent. The separate budget keeps its own rates.
  if (yard && !yard.inventory.offerings.some(r => r.storeSku === stock.storeSku &&
      r.offered && r.onHand - r.allocated >= stock.qty))
    return problem(base, 'UNAVAILABLE', 'INVENTORY_INSUFFICIENT',
      'The selected parent is unavailable at this yard.', 'Refresh the yard stock and request another budget.');
  const { limits } = store.envelope;
  const ops = definition.demand.requiredOps;
  const match = bridge.entries.find(e => e.manufacturingSku === stock.storeSku)?.runtimeMatch;
  // A conceptual match cannot authorize a substitution. Require independently
  // declared dimensions, operations, availability and price for a runtime SKU.
  const candidates = store.catalog.items.filter(i => match &&
    Object.entries(match).every(([k, v]) => i[k] === v) &&
    i.lengthIn === stock.stockL_in && i.lengthIn <= limits.maxStockLengthIn &&
    i.actualThicknessIn === stock.actualT && i.actualWidthIn === stock.actualW &&
    i.actualThicknessIn <= limits.maxThicknessIn && i.actualWidthIn <= limits.maxWidthIn &&
    limits.supportedSpecies.includes(i.materialFamily) && i.cells.includes(store.envelope.cellId) &&
    i.sellUnit === 'each' && i.offered && ops.every(op => i.operations.includes(op)));
  if (a.selectedStock.length !== 1 || stock.qty !== 1 || candidates.length !== 1) {
    return problem(base, 'UNRESOLVED', 'INVENTORY_INSUFFICIENT',
      'The selected machine parent has no unique eligible runtime offering.',
      'Review the runtime catalog, parent dimensions and capabilities.');
  }
  const sku = candidates[0].sku;
  const consumer = new SystemStoreConsumer().registerStore(base.supplier, store);
  const { answer: material } = await consumer.askOne(base.supplier, {
    jobId: base.jobId, revisionId: base.revision, sku, qty: stock.qty,
    lengthIn: definition.demand.definedWorkpieceLengthIn, operations: ops,
  });
  if (material.status !== 'SUPPORTABLE') {
    return problem(base, material.status, 'INVENTORY_INSUFFICIENT', material.refuseMessage,
      'Review the Store stock and request a new budget.', { material });
  }
  const materialCents = Math.round(material.totalUsd * 100);
  if (material.lines.length !== 1 || material.lines[0].sku !== sku ||
      material.lines[0].qty !== stock.qty || material.lines[0].lineTotalUsd !== material.totalUsd ||
      material.priceBasis !== 'MODELED' || !Number.isSafeInteger(materialCents) || materialCents < 0 ||
      a.physicalRelease !== false || audit.sawCents !== 0) throw Error('Invalid pricing evidence');
  return { ...base, status: 'SUPPORTABLE', material,
    manufacturing: { studySku: stock.storeSku, studyOnly: audit, seconds: a.time.totalSeconds,
      model: a.model, coverage: a.manifestCoverage, operations: a.operations, components: a.components,
      identity: a.calculationIdentity, physicalGaps: a.physicalGaps },
    budget: { materialCents, machineCents: audit.hourlyCents, totalCents: materialCents + audit.hourlyCents },
    unfinished: [], limitations: ['Spot only, not a finished hole.', 'No physical release or reservation.'] };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const input = JSON.parse(readFileSync(0, 'utf8'));
  if (process.argv.length !== 2) throw Error('Unexpected arguments');
  console.log(JSON.stringify(await evaluate(input)));
}
