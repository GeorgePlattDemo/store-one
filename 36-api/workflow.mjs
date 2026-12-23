import {randomUUID} from 'node:crypto';
import {calculationHash as hash} from '../14-manufacturing-core/core.mjs';
import {check,integer} from '../22-data-model/domain.mjs';
import {permissions,allow,assertParticipation} from '../24-permissions/access.mjs';
import {publication,allocate,applyServiceSlots} from '../26-inventory/stock.mjs';
import {purchase,receive} from '../28-procurement/order.mjs';
import {referral,reply} from '../29-providers/referral.mjs';
import {post} from '../31-accounting/ledger.mjs';
import {append} from '../33-events/history.mjs';
import {quote} from '../34-commercial/quote.mjs';
import {evidence} from '../35-equipment/virtual.mjs';

export function visible(j,role){
  const {answer,labor,lines,...data}=j;
  const costs=permissions[role].includes('cost');
  return {...data,answer:answer&&{Q:answer.Q,totals:answer.totals,physicalRelease:false,
    identity:answer.calculationIdentity,complete:answer.complete,time:answer.time,reasonCodes:answer.reasonCodes},
    labor:costs?labor:labor&&{seconds:labor.seconds,available:labor.available},
    lines:costs?lines:lines?.map(({laborCents,...line})=>line)};
}
export function snapshot(db,c,role){
  allow(role,'view');
  const s=db.settings();
  return {name:c.name,role,permissions:permissions[role],settings:s,
    jobs:db.list('SELECT data FROM jobs ORDER BY updated DESC,rowid DESC LIMIT 40').map(j=>visible(j,role)),
    events:db.list('SELECT data FROM events ORDER BY seq DESC LIMIT 80')};
}
export function execute(db,c,role,b,now=Date.now()){
  const {key,action}=b;
  check(typeof key==='string'&&/^[a-zA-Z0-9-]{6,100}$/.test(key),'REQUEST_KEY_REQUIRED');
  allow(role,action);
  check(typeof action==='string','INVALID_ACTION');
  const gate=b.release+':'+role+':'+key, digest=hash(b);
  return db.transaction(()=>{
    const retry=db.get('SELECT digest,result FROM retries WHERE id=?',gate);
    if(retry){check(retry.digest===digest,'RETRY_CONFLICT',409);return JSON.parse(retry.result)}
    const s=db.settings();
    let j,result;
    if(action==='evidence')return evidence(db.job(b.id));
    if(action==='publish'){
      if(b.changes && Object.hasOwn(b.changes,'participationLevel')) assertParticipation(role,b.changes.participationLevel);
      check(b.version===s.version,'PUBLICATION_CHANGED',409);
      publication(s,b.changes);
      if(b.preview===true)return s;
      check(b.preview===false,'EXPLICIT_PUBLICATION_REQUIRED');
      db.update(s);result=s;
      append(db,{id:'policy',version:s.version,state:'PUBLISHED'},role,action);
    }else if(action==='quote'){
      const {project,revision}=b.input??{};
      check(typeof project==='string'&&integer(revision),'PROJECT_REQUIRED');
      const last=db.get('SELECT * FROM revisions WHERE id=?',project);
      check(revision===(last?.seq??0)+1,'STALE_REVISION',409);
      if(last){
        const prior=db.job(last.job);
        check(['QUOTED','REVIEW','CANCELLED'].includes(prior.state),'PROJECT_ALREADY_COMMITTED',409);
        if(prior.state!=='CANCELLED'){
          prior.state='SUPERSEDED';prior.version++;db.save(prior);append(db,prior,role,'supersede');
        }
      }
      j={id:randomUUID(),version:1,release:b.release,...quote(c,s,b.input,now)};
      db.run('INSERT OR REPLACE INTO revisions VALUES(?,?,?,?)',project,revision,j.scope,j.id);
    }else if(action==='order'){
      j={id:randomUUID(),version:1,kind:'purchase',...purchase(s,b.sku,b.qty)};
    }else{
      check(typeof b.id==='string','JOB_ID_REQUIRED');
      j=db.job(b.id);
      check((action==='receipt')===(j.kind==='purchase'),'WRONG_JOB_TYPE',409);
      check(j.version===b.version,'STALE_JOB',409);
      const transition=(from,to)=>{
        check(from.includes(j.state),'WRONG_STAGE',409);j.state=to;
      };
      switch(action){
        case 'accept':{
          const level=s.participationLevel||'FULL_CELL';
          if(level==='OFF'||level==='QUOTE_ONLY')check(false,'ADMIN_HOLD',409);
          if(level==='SERVICE_PROVIDER'&&j.picks?.length)check(false,'SERVICE_UNSUPPORTED',409);
          transition(['QUOTED'],'RESERVED');
          check(b.scope===j.scope&&b.definition===j.definition&&b.consent===true,'CONFIRM_EXACT_SCOPE',409);
          check(j.release===b.release&&now<j.expires&&s.version===j.publication,'REQUOTE_REQUIRED',409);
          if(level==='SERVICE_PROVIDER'&&j.input?.referral){
            const slots=s.serviceCapacity?.[j.input.referral.providerId];
            for(const id of j.input.referral.services){
              const slot=slots?.[id];
              check(slot,'SERVICE_UNKNOWN',409);
              check(slot.remaining>=1,'STOCK_UNAVAILABLE',409);
            }
          }
          const fresh=quote(c,s,j.input,now);
          check(fresh.total===j.total&&hash(fresh.picks)===hash(j.picks)&&fresh.state==='QUOTED','AVAILABILITY_CHANGED',409);
          allocate(s,j,1);
          if(level==='SERVICE_PROVIDER'&&j.input?.referral){
            const remaining=applyServiceSlots(s,j.input.referral.providerId,j.input.referral.services,1);
            j.serviceReservation={providerId:j.input.referral.providerId,services:[...j.input.referral.services],qty:1,remaining};
          }
          post(j,1);break;
        }
        case 'cancel':
          if(j.state==='RESERVED'){
            allocate(s,j,-1);
            if(j.serviceReservation)applyServiceSlots(s,j.serviceReservation.providerId,j.serviceReservation.services,-1);
            post(j,-1);
          }
          transition(['QUOTED','RESERVED','REVIEW'],'CANCELLED');break;
        case 'start':transition(['RESERVED'],'WORKING');break;
        case 'finish':transition(['WORKING','REWORK'],'CHECK');break;
        case 'reject':transition(['CHECK'],'REWORK');break;
        case 'inspect':transition(['CHECK'],'READY');break;
        case 'handoff':
          transition(['READY'],j.route.method==='courier'?'IN_TRANSIT':'CLOSED');break;
        case 'deliver':transition(['IN_TRANSIT'],'CLOSED');break;
        case 'receipt':transition(['INCOMING'],'RECEIVED');receive(s,j);break;
        case 'refer':referral(j,b.consent);break;
        case 'reply':reply(j,b.choice);break;
        default:check(false,'INVALID_TRANSITION');
      }
      if(j.state==='CLOSED'){
        for (const x of j.picks){
          const r=s.rows.find(o=>o.storeSku===x.sku);r.allocated-=x.qty;r.onHand-=x.qty;
        }
        j.entries.push({debit:'demo order liability',credit:'demo sales',cents:j.total,simulated:true});
      }
      j.version++;db.update(s);
    }
    if(j){db.save(j);append(db,j,role,action);result=visible(j,role)}
    db.run('INSERT INTO retries VALUES(?,?,?)',gate,digest,JSON.stringify(result));
    return result;
  });
}
