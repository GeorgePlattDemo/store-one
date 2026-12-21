import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {estimate} from '../14-manufacturing-core/estimate.mjs';
import {createModel,evaluateDefinition} from '../14-manufacturing-core/core.mjs';
import {catalog} from '../14-manufacturing-core/catalog.mjs';
import {compare} from '../18-accuracy-and-inspection/inspect.mjs';
import {reconcile} from '../19-manufacturing-economics/reconcile.mjs';
const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url)));
const house=()=>read('../16-sheet-machine/playhouse.json');
const grid=()=>read('../17-panel-saw/grid.json');
const brace=()=>read('../15-dimensional-machine/brace.json');
function answer(x){return estimate(x).answer}
function refused(x,code){
  const a=answer(x);
  assert.equal(a.Q,null);
  assert.equal(a.physicalRelease,false);
  assert.ok(a.reasonCodes.includes(code),JSON.stringify(a.reasonCodes));
}
const fixtures=read('./inquiries.json'),baseline=read('./reference.json');
for (const [i,q] of [8.62,9.13,372.19,1313.61,293.28,76.56].entries()) {
  test('reference pool / '+fixtures[i].requestId,()=>{
    const {manifest,...r}=structuredClone(fixtures[i]);
    // Historical positions were kerf centers. Explicitly test price parity at the new standard rate.
    if(i===5) {
      for(const f of r.demand.features.slice(2))Object.assign(f,{distanceBasis:'KERF_CENTER',toleranceIn:1/16});
      manifest.revision=r.demand.configurationVersion='regression-centerline-standard';
    }
    const a=evaluateDefinition(baseline,r,manifest);
    assert.equal(a.Q,q);
    assert.equal(a.physicalRelease,false);
    assert.equal(reconcile(a,createModel()).totalCents,Math.round(q*100));
    if(i===4)assert.equal(a.optimization.searchComplete,false);
  });
}
test('Store 1 independently selects the 96-inch board',()=>{
  const a=answer(brace());
  assert.equal(a.Q,10.31);
  assert.equal(a.selectedStock[0].storeSku,'SPF-2X4-8');
  assert.equal(a.manifestCoverage.featureIds.length,2);
  assert.equal(a.model.accuracyQualified,false);
});
test('over-angle demand cannot receive a price',()=>{
  const b=brace(); b.demand.sawAngleDeg=46;
  assert.equal(answer(b).Q,null);
});
test('stock exhaustion cannot borrow the reference sheet',()=>{
  const c=catalog(),{manifest,...r}=house();
  c.offerings.find(o=>o.actualT===0.5).allocated=3;
  assert.equal(evaluateDefinition(c,r,manifest).Q,null);
});
test('two independent saw choices and a stable router calculation',()=>{
  const x=house(), original=structuredClone(x);
  const a=answer(x);
  assert.deepEqual(x,original);
  assert.equal(a.Q,76.56);
  assert.equal(a.totals.machine_service,30.01);
  assert.equal(a.pieces.length,5);
  assert.deepEqual(a.pieces.slice(0,3).map(p=>p.nominalLengthIn),[18,59.75,18]);
  assert.equal(a.pieces[1].cutContributionIn.length,1/8);
  assert.equal(a.time.fixedPriceOccupiedSeconds.toFixed(1),'128.4');
  for(const [i,q] of [[2,86.56],[3,96.56]]) {
    x.demand.features[i].toleranceIn=1/32;
    x.manifest.revision=x.demand.configurationVersion='revision-'+i;
    const b=answer(x);
    assert.equal(b.Q,q);
    assert.equal(b.time.hourlyBilledSeconds,a.time.hourlyBilledSeconds);
    assert.equal(b.operations.find(e=>e.kind==='SHEET_PROFILE_PATH').profileTargetIn,1/32);
    assert.notEqual(b.calculationIdentity.inputHash,a.calculationIdentity.inputHash);
  }
});
test('request must name both tolerance and datum interpretation',()=>{
  const x=house(),f=x.demand.features[2];
  delete f.distanceBasis; refused(x,'PANEL_DISTANCE_BASIS_REQUIRED');
  f.distanceBasis='FINISHED_EDGE';delete f.toleranceIn; refused(x,'PANEL_TOLERANCE_REQUIRED');
  for(const t of [1/4,1/64,'0.0625',null]){f.toleranceIn=t;refused(x,'PANEL_TOLERANCE_NOT_OFFERED')}
});
test('aperture and minimum checks include saw uncertainty',()=>{
  const x=house(),f=x.demand.features[2];
  f.distanceIn=29;refused(x,'PANEL_CUT_INTERSECTS_ROUTED_FEATURE');
  f.distanceIn=6;refused(x,'PANEL_PIECE_BELOW_MINIMUM');
  f.distanceIn=6.0625;assert.equal(answer(x).status,'SUPPORTABLE');
});
test('routing field and stock ambiguity',()=>{
  const x=house();x.demand.features[0].widthIn=50;refused(x,'ROUTED_PROFILE_OUTSIDE_WORK_FIELD');
  const y=house();y.demand.sheet.thicknessIn=.75;refused(y,'SHEET_MATERIAL_CHOICE_REQUIRED');
  y.demand.sheet.species='birch';
  const a=answer(y);assert.equal(a.totals.material,119);
  assert.equal(a.operations.filter(e=>e.kind==='SHEET_PROFILE_PATH').length,4);
});
test('one horizontal cut measured from top',()=>{
  const x=grid();delete x.demand.sheet.panelSequence;
  x.demand.features.shift();x.manifest.featureIds.shift();x.demand.features[0].fromEdge='TOP';
  const a=answer(x);
  assert.equal(a.pieces[1].nominalWidthIn,12);
  assert.equal(a.totals.manual_cut_service,20);
  assert.equal(a.operations.find(e=>e.kind==='PANEL_SAW_CUT').pathLengthIn,96);
});
test('grid prices each strip and conserves parent area',()=>{
  const x=grid();
  for(const [sequence,fee] of [['CROSSCUT_FIRST',50],['RIP_FIRST',40]]) {
    x.demand.sheet.panelSequence=sequence;
    x.manifest.revision=x.demand.configurationVersion=sequence;
    const a=answer(x),passes=a.operations.filter(e=>e.kind==='PANEL_SAW_CUT');
    assert.equal(a.totals.manual_cut_service,fee);
    assert.equal(a.pieces.length,4);assert.equal(passes.length,3);
    assert.equal(a.pieces.reduce((s,p)=>s+p.nominalWidthIn*p.nominalLengthIn,0)+
      passes.reduce((s,e)=>s+e.pathLengthIn/8,0),96*48);
    assert.equal(a.manifestCoverage.featureIds.length,2);
  }
  delete x.demand.sheet.panelSequence;refused(x,'ORTHOGONAL_PANEL_STAGING_NOT_DEFINED');
});
test('no omitted feature or wrong revision',()=>{
  const x=house();x.manifest.featureIds.pop();refused(x,'MANIFEST_COVERAGE_MISMATCH');
  const y=house();y.manifest.revision='old';refused(y,'MANIFEST_REVISION_MISMATCH');
});
test('inspection boundaries account for uncertainty',()=>{
  assert.equal(compare(24,1/32,24+1/32,0).status,'WITHIN_MODEL');
  assert.equal(compare(24,1/32,24+1/32,.001).status,'REVIEW');
  assert.equal(compare(24,1/32,24.05,.001).status,'OUTSIDE_MODEL');
  assert.throws(()=>compare(24,1/32,null,.01));
});
test('refuse a tampered fee and double billing',()=>{
  const a=answer(house()),e=a.operations.find(e=>e.kind==='PANEL_SAW_CUT');
  e.fixedPrice=0;assert.throws(()=>reconcile(a,createModel()),/RATE/);
  e.fixedPrice=10;e.billing='HOURLY';assert.throws(()=>reconcile(a,createModel()),/BILLING/);
});
