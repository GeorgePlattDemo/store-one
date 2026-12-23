import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createModel,evaluateDefinition,calculationHash as hash} from '../14-manufacturing-core/core.mjs';
import {reconcile} from '../19-manufacturing-economics/reconcile.mjs';
import {inspectionPlan} from '../18-accuracy-and-inspection/inspect.mjs';
import {integer,check,exact,modes} from '../22-data-model/domain.mjs';
import {inventory} from '../26-inventory/stock.mjs';
import {workload} from '../27-workforce/schedule.mjs';
import {delivery} from '../30-delivery/fulfillment.mjs';
import {evaluateServiceJob} from '../20-runtime/adapters/service-provider-adapter.mjs';
import {blockedCutOp,levelOf,participationLevels} from '../20-runtime/system/participation.mjs';

function held(input,s,now,def,scope,manifest,code){
  const parts=manifest.boardPartIds||[];
  return {kind:'job',project:input.project,revision:input.revision,definition:def,scope,publication:s.version,
    expires:now+60000,answer:{complete:false,reasonCodes:[code],Q:null,totals:null,physicalRelease:false,
      calculationIdentity:null,time:null},
    input,inspection:null,total:null,state:'REVIEW',parts,partCount:parts.length,
    issues:[code],picks:[],lines:[],extras:0,labor:{seconds:0,available:false,cost:0},
    route:{method:input.method,cents:null,status:code},audit:{totalCents:0,hourlyCents:0,sawCents:0}};
}
function serviceQuote(c,s,input,now,def,scope,manifest){
  const referral=input.referral;
  if(!referral)return held(input,s,now,def,scope,manifest,'SERVICE_UNSUPPORTED');
  const live=s.serviceCapacity?.[referral.providerId]||{};
  const capacity=Object.fromEntries(Object.entries(live).map(([id,slot])=>[id,slot.remaining]));
  const offer=evaluateServiceJob(referral.providerId,referral.services,{
    jobId:input.project,revisionId:'r'+input.revision,qty:1,capacity});
  if(offer.status!=='SUPPORTABLE')return held(input,s,now,def,scope,manifest,offer.refuseCode||'SERVICE_UNSUPPORTED');
  const cents=Math.round(offer.totalUsd*100);
  const seconds=offer.lines.reduce((n,line)=>n+Math.round((line.modeledWorkMinutes||0)*60),0);
  const parts=manifest.boardPartIds||[];
  return {kind:'job',project:input.project,revision:input.revision,definition:def,scope,publication:s.version,
    expires:now+c.minutesValid*60000,
    answer:{complete:true,reasonCodes:[],Q:null,totals:null,physicalRelease:false,
      calculationIdentity:offer.catalogHash,time:{totalSeconds:seconds}},
    input,inspection:null,total:cents,state:'QUOTED',parts,partCount:parts.length,issues:[],picks:[],
    lines:offer.lines.map(line=>({id:line.sku,cents:Math.round(line.lineTotalUsd*100),status:'AVAILABLE',policy:'priced'})),
    extras:cents,labor:{seconds,available:true,cost:0},
    route:{method:input.method,cents:0,status:'SERVICE'},
    audit:{totalCents:cents,hourlyCents:0,sawCents:0},
    serviceOffer:{status:offer.status,totalUsd:offer.totalUsd,catalogHash:offer.catalogHash,notes:offer.notes}};
}

export function quote(c,s,input,now){
  exact(input,['inquiry','services','method','project','revision','referral']);
  const {inquiry,services,method,project,revision}=input;
  check(typeof project==='string'&&/^[a-zA-Z0-9_-]{1,60}$/.test(project)&&integer(revision)&&revision>0,'REVISION_REQUIRED');
  check(Array.isArray(services)&&services.every(k=>modes.includes(k))&&new Set(services).size===services.length,'INVALID_SERVICE_SCOPE');
  if('referral' in input){
    const r=input.referral;
    check(r&&typeof r==='object'&&typeof r.providerId==='string'&&/^[a-z0-9-]{1,40}$/.test(r.providerId)&&
      Array.isArray(r.services)&&r.services.length>0&&new Set(r.services).size===r.services.length&&
      r.services.every(id=>typeof id==='string'&&/^[A-Z0-9_]{1,40}$/.test(id)),'INVALID_SERVICE_SCOPE');
  }
  check(inquiry?.manifest&&inquiry?.demand,'MISSING_MANIFEST');
  const {manifest,...request}=inquiry;
  const def=hash({demand:request.demand,manifest,type:request.requestType});
  const scope=hash({def,services,method,revision});
  const level=levelOf(s);
  check(participationLevels.includes(level),'INVALID_PROFILE');
  if(level==='OFF')return held(input,s,now,def,scope,manifest,'ADMIN_HOLD');
  if(level==='SERVICE_PROVIDER')return serviceQuote(c,s,input,now,def,scope,manifest);
  if(level==='STOCK_AND_CUT'&&blockedCutOp(request))return held(input,s,now,def,scope,manifest,'OPERATION_NOT_REGISTERED');
  const model=createModel();
  const stock=inventory(s,c,now);
  // Expired counts may not silently steer selection toward a different SKU.
  const expired=stock.offerings.filter(r=>!r.offered&&(
    (r.form==='sheet'&&request.demand.sheet?.thicknessIn===r.actualT)||
    (r.form==='board'&&[request.demand.materialDemand,...(request.demand.cutPackages??[]).map(p=>p.material)]
      .some(m=>m?.species===r.species&&m.nominalW===r.nominalW&&m.nominalT===r.nominalT))));
  check(!expired.length,'REFRESH_COUNTS_'+expired.map(r=>r.storeSku).join('_'),409);
  const answer=evaluateDefinition(stock,request,manifest,model);
  const parts=request.demand.parts??[];
  const base={kind:'job',project,revision,definition:def,scope,publication:s.version,
    expires:now+c.minutesValid*60000,answer,input,inspection:inspectionPlan(answer),total:null,
    state:'REVIEW',parts:manifest.boardPartIds,partCount:manifest.boardPartIds.length};
  if(!answer.complete)return {...base,issues:answer.reasonCodes};
  const audit=reconcile(answer,model);
  const picks=answer.selectedStock.map(x=>({sku:x.storeSku,qty:x.qty}));
  for(const x of picks){
    const row=s.rows.find(o=>o.storeSku===x.sku);
    base.expires=Math.min(base.expires,(row.countAt??s.stockAt)+c.inventoryHours*3600000);
  }
  const route=delivery(method,s,request,parts);
  const ids=method==='pickup'?[...services,'A01']:services;
  // Only the bounded two-part SPF review has advance simulated approval.
  const eligible=request.requestType==='USER_DEFINED_BOARD_V1'&&parts.length===2&&
    request.demand.materialDemand.species==='spf'&&request.demand.materialDemand.nominalW===4&&
    request.demand.sawAngleDeg===30&&parts.every(p=>p.lengthIn===16&&p.features.length===1&&
      p.features[0].kind==='SPOT_ON_LOCATION'&&p.features[0].xIn===8);
  const data={ids,parts:manifest.boardPartIds,definition:def,scope,node:c.location,
    edition:c.location+'-'+s.version,terms:s.terms,eligible};
  const result=JSON.parse(execFileSync(process.env.PYTHON||'python3',
    ['-B',fileURLToPath(new URL('./services.py',import.meta.url))],{input:JSON.stringify(data),timeout:5000}));
  const labor=workload(result.lines,s.seconds);
  const issues=result.lines.filter(l=>l.status!=='AVAILABLE').map(l=>l.id+' '+l.status);
  if(!labor.available)issues.push('INSUFFICIENT_STAFF_TIME');
  if(route.cents===null)issues.push(route.status);
  const total=issues.length?null:audit.totalCents+result.knownExtrasCents+route.cents;
  return {...base,picks,route,audit,labor,lines:result.lines,extras:result.knownExtrasCents,
    issues,total,partCount:base.partCount||answer.pieces.length,state:issues.length?'REVIEW':'QUOTED'};
}
