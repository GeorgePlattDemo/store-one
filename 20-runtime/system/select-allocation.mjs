// One real StorePort evaluation per distinct runtime SKU. The study material
// total is diagnostic only. Never issue a budget for a subset of this demand.
import { select } from '../../14-manufacturing-core/catalog.mjs';
import { createModel } from '../../14-manufacturing-core/core.mjs';
import { SystemStoreConsumer } from './store-consumer.mjs';

const profile = 'MILL_LONGITUDINAL_PROFILE';
const cents = usd => Math.round(usd * 100);

export function profileEligible(reg) {
  const model = createModel().dimensional.router;
  return reg?.registered === true && reg.edition === select.edition && reg.physicalRelease === false &&
      reg.toolDiameterIn === model.diameterIn && reg.passDepthIn === model.axialPassDepthIn &&
      reg.feedInPerMin === model.longitudinalFeedInPerMin &&
      Number.isFinite(reg.maxRemovalIn) && Number.isFinite(reg.maxFeatureLengthIn) &&
      reg.maxRemovalIn <= model.maxRadialRemovalPerSideIn && reg.maxFeatureLengthIn <= model.maxProfileLengthIn;
}

export async function allocate(base, store, definition, { answer: plan, audit }) {
  const hold = (code, explanation, receipt) => ({
    ...base, status: receipt?.status ?? 'REFUSED', code, explanation,
    remedy: 'Review stock, machining eligibility and the complete hardware requirement before resubmission.',
    manufacturing: { coverage: plan.manifestCoverage, identity: plan.calculationIdentity },
    ...(receipt ? { receipt } : {}),
  });
  const unsupported = reason => hold('CAPABILITY_NOT_REGISTERED', reason);
  const missing = reason => hold('INVENTORY_INSUFFICIENT', reason);
  const { cutPackages, itemLines } = definition.demand;
  const reg = store.envelope.operations[profile];
  if (!profileEligible(reg))
    return unsupported('Longitudinal profiling is outside this modeled edition.');
  if (plan.physicalRelease !== false || plan.model.measured !== false || !audit || audit.sawCents !== 0 ||
      !Number.isSafeInteger(audit.hourlyCents) || !plan.optimization.searchComplete)
    return unsupported('Incomplete modeled calculation or unallocated service.');
  if (itemLines?.length !== 1 || itemLines[0].requirementId !== select.pack.requirementId ||
      itemLines[0].qty !== 1 || plan.selectedStock.length !== 2)
    return missing('This edition requires one complete pins and screws pack and one board class.');

  const board = plan.selectedStock.find(row => row.stockL_in !== null);
  const pack = plan.selectedStock.find(row => row.storeSku === select.pack.storeSku);
  const offering = select.boards.find(row => row.storeSku === board?.storeSku);
  if (!offering?.offered || !pack || pack.qty !== itemLines[0].qty || board.qty !== plan.packages.length)
    return missing('The manufacturing allocation cannot cover all parents and hardware.');
  const { limits } = store.envelope;
  const parentProfiles = [];
  const operations = new Set(['CROSSCUT']);
  for (const group of cutPackages) {
    if (group.endCut.angleDeg !== 0 || group.edgePreparation || group.material.species !== offering.species ||
        group.material.grade !== 'select' || !Number.isFinite(group.finishedWidthIn))
      return unsupported('Only square ends and declared far-edge preparation are covered.');
    const removalIn = board.actualW - group.finishedWidthIn;
    for (const part of group.parts) {
      if (part.lengthIn < limits.minFinishedLengthIn || part.lengthIn > limits.maxFinishedLengthIn)
        return hold('DIMENSION_OUT_OF_ENVELOPE', 'A finished length exceeds D-001 limits.');
      if (part.spots?.length) operations.add('SPOT_ON_LOCATION');
      if ((part.edgeProfiles?.length ?? 0) !== (removalIn > 0 ? 1 : 0))
        return unsupported('Each reduced strip requires one explicit full-length edge profile.');
      for (const f of part.edgeProfiles ?? []) {
        operations.add(profile);
        parentProfiles.push({ ...f, mode: 'PARENT_FAR_EDGE_ONLY', removalIn });
      }
    }
  }
  const consumer = new SystemStoreConsumer().registerStore(base.supplier, store);
  const allocations = [];
  for (const [row, entry, kind] of [[board, offering, 'boards'], [pack, select.pack, 'hardware']]) {
    const sku = entry.runtimeSku;
    const matching = store.catalog.items.filter(i => i.sku === sku);
    const item = matching[0];
    const ops = kind === 'boards' ? [...operations] : [];
    if (matching.length !== 1 || !item.offered || item.sellUnit !== 'each' || item.priceBasis !== 'MODELED' ||
        !Number.isFinite(item.unitPriceUsd) || item.unitPriceUsd <= 0)
      return missing('Missing or ambiguous modeled runtime offering for ' + row.storeSku);
    if (kind === 'boards') {
      if (item.materialFamily !== offering.species || item.grade !== 'select' || item.nominal !== '1x8' ||
          item.actualWidthIn !== board.actualW || item.actualThicknessIn !== board.actualT ||
          item.lengthIn !== board.stockL_in || item.lengthIn > limits.maxStockLengthIn ||
          !limits.supportedSpecies.includes(item.materialFamily) || item.actualWidthIn > limits.maxWidthIn ||
          item.actualThicknessIn > limits.maxThicknessIn || !item.cells.includes(store.envelope.cellId) ||
          ops.some(op => !item.operations.includes(op) || !store.envelope.operations[op]?.registered))
        return unsupported('Runtime board and required operations do not match the manufacturing plan.');
    } else if (item.materialFamily !== 'hardware' || item.grade !== 'kit') {
      return missing('The selected pins and screws pack is unavailable.');
    }
    const inventory = store.stockDoc.stock[sku];
    if (!inventory || inventory.sku !== sku || !Number.isSafeInteger(inventory.onHand) || inventory.onHand < 0)
      return missing('Missing or invalid runtime stock evidence for ' + sku);
    const { answer } = await consumer.askOne(base.supplier, {
      jobId: base.jobId, revisionId: base.revision, sku, qty: row.qty, operations: ops,
      ...(ops.includes(profile) ? { parentProfiles } : {}),
    });
    if (answer.status !== 'SUPPORTABLE')
      return hold(answer.refuseCode === 'SERVICE_UNSUPPORTED' ? 'CAPABILITY_NOT_REGISTERED' :
        'INVENTORY_INSUFFICIENT', answer.refuseMessage, answer);
    const [line] = answer.lines;
    if (answer.priceBasis !== 'MODELED' || answer.jobId !== base.jobId ||
        answer.revisionId !== base.revision || answer.lines.length !== 1 || line.sku !== sku || line.qty !== row.qty ||
        cents(answer.totalUsd) !== cents(line.lineTotalUsd) ||
        cents(answer.totalUsd) !== cents(item.unitPriceUsd) * row.qty)
      return missing('Inconsistent StorePort allocation for ' + sku);
    allocations.push({ kind, studySku: row.storeSku, answer });
  }
  const [materialCents, hardwareCents] = allocations.map(a => cents(a.answer.totalUsd));
  return { ...base, status: 'SUPPORTABLE', allocations, offeredOps: [...operations],
    manufacturing: { studyOnly: audit, coverage: plan.manifestCoverage, seconds: plan.time.totalSeconds,
      time: plan.time, model: plan.model, identity: plan.calculationIdentity, physicalGaps: plan.physicalGaps,
      optimization: plan.optimization, components: plan.components, operations: plan.operations,
      parents: plan.packages.map(({parentId,storeSku,partIds,preparedWidthIn}) =>
        ({parentId,storeSku,partIds,preparedWidthIn})) },
    budget: { materialCents, hardwareCents, machineCents: audit.hourlyCents,
      totalCents: materialCents + hardwareCents + audit.hourlyCents },
    unfinished: [], limitations: ['Simulated supplier. Modeled budget only. No release or reservation.',
      'Spots require final drilling. Verify fit, fasteners and hardware pack contents before assembly.',
      'Physical admission blocked. See manufacturing.physicalGaps.'] };
}
