// Run against generated modeled Store data in a full checkout. No saved answer fixtures.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import Store from '../adapters/store-one-adapter.mjs';
import { select, catalog } from '../../14-manufacturing-core/catalog.mjs';
import { estimate } from '../../14-manufacturing-core/estimate.mjs';
import { evaluateDefinition } from '../../14-manufacturing-core/core.mjs';
import { allocate } from '../system/select-allocation.mjs';
import { evaluate } from '../system/wood.mjs';

const definition = JSON.parse(readFileSync(new URL('../../20-manufacturing-verification/inquiries.json',import.meta.url)))[2];
const {configurationId: jobId, configurationVersion: revision} = definition.demand;
const board = select.boards.find(b=>b.species==='pine');
const makeStore = () => new Store({selectStock:true});
const result = estimate(definition,select.edition);
const base = {jobId, revision, supplier:'store-one-reference'};
const profile = 'MILL_LONGITUDINAL_PROFILE';

test('modeled ten-foot parents cover the package, while an eight-foot parent loses retained control', () => {
  const {manifest,...request} = definition;
  const study = catalog(select.edition);
  const pine = study.offerings.find(o=>o.storeSku===board.storeSku);
  assert.equal(result.answer.complete,true);
  assert.equal(pine.stockL_in,120);
  // Independent counterexample using the existing 96-inch runtime dimensions.
  const short = makeStore().catalog.items.find(i=>i.materialFamily==='pine' &&
    i.grade==='select' && i.nominal==='1x8' && i.lengthIn===96);
  const smaller = { ...pine, storeSku: short.sku, stockL_in: short.lengthIn,
    sellingPrice:short.unitPriceUsd, description:short.description };
  const limited = { ...study, offerings:study.offerings.map(o=>o===pine ? smaller : o) };
  const refusal = evaluateDefinition(limited,request,manifest);
  assert.equal(refusal.Q,null);
  assert(refusal.reasonCodes.includes('RETAINED_CONTROL_LENGTH_TOO_SHORT'));
});

test('the existing modeled inquiry keeps parent allocation separate from runtime price', async () => {
  const store = makeStore();
  const offer = await allocate(base,store,definition,result);
  assert.equal(offer.status,'SUPPORTABLE');
  const [lumber,kit] = offer.allocations.map(a=>a.answer.lines[0]);
  assert.equal(lumber.qty,result.answer.packages.length);
  assert.equal(kit.qty,1);
  assert.equal(kit.sku,select.pack.runtimeSku);
  assert.equal(offer.budget.totalCents,Math.round((lumber.lineTotalUsd+kit.lineTotalUsd)*100)+result.audit.hourlyCents);
  assert.equal(offer.manufacturing.components.length,14);
});

for (const entry of [board,select.pack]) {
  test('insufficient runtime inventory blocks the whole budget for '+entry.runtimeSku, async () => {
    const store = makeStore();
    store.stockDoc.stock[entry.runtimeSku].onHand = 0;
    const hold = await allocate(base,store,definition,result);
    assert.equal(hold.receipt.refuseCode,'STOCK_UNAVAILABLE');
    assert.equal(hold.status,'UNAVAILABLE');
    assert(!hold.budget);
  });
}

test('base and select pins differ, neither accepts missing or excessive profile geometry', async () => {
  const normal = new Store(), service = makeStore();
  assert.notEqual(normal.envelopeHash,service.envelopeHash);
  const job = {sku:board.runtimeSku,operations:[profile],qty:1};
  assert.equal((await normal.evaluate(job)).refuseCode,'OPERATION_NOT_REGISTERED');
  assert.equal((await service.evaluate(job)).refuseCode,'SERVICE_UNSUPPORTED');
  const feature = {mode:'PARENT_FAR_EDGE_ONLY',removalIn:0.5,pathLengthIn:44,totalDepthIn:0.75};
  for (const change of [{removalIn:1.1},{totalDepthIn:1},{pathLengthIn:61},{mode:'FREEHAND'}]) {
    const reply = await service.evaluate({...job,parentProfiles:[{...feature,...change}]});
    assert.equal(reply.refuseCode,'SERVICE_UNSUPPORTED');
  }
  assert(!(await allocate(base,normal,definition,result)).budget);
});

test('a missing pack cannot be silently omitted from the complete hardware scope', async () => {
  const input = structuredClone(definition);
  input.demand.itemLines = [];
  input.manifest.items = [];
  const answer = await evaluate({schema:'user-1/wood/v1',definition:input,provenance:{
    source:'User-1',status:'Confirmed',date:new Date().toISOString(),confidence:'Illustrative test only',
    covers:['measurements','operations','material','datum'],
    definitionHash:createHash('sha256').update(JSON.stringify(input)).digest('hex'),
  }},{selectStock:true});
  assert.equal(answer.status,'REFUSED');
  assert.equal(answer.code,'INVENTORY_INSUFFICIENT');
  assert(!answer.budget);
});
