import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID as key} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createServer} from 'node:http';
import {launch,release} from '../36-api/server.mjs';
import {client} from '../25-network/client.mjs';
import {read,scenarios,protocol} from '../22-data-model/domain.mjs';
import {quote} from '../34-commercial/quote.mjs';
import {initial} from '../26-inventory/stock.mjs';
const home=read('../21-interoperability/store.json'),blank=read('../21-interoperability/blank.json');
const csv=readFileSync(new URL('../26-inventory/example.csv',import.meta.url),'utf8');
const input=(over={})=>({project:key(),revision:1,inquiry:scenarios.brace,services:['B01','E01','E07','B08'],method:'pickup',...over});
const ask=(call,i=input(),k=key())=>call('/v1/requests',{action:'quote',input:i,key:k});
const event=(call,j,action,more={})=>call('/v1/commercial-events',{id:j.id,version:j.version,action,key:key(),...more});
const accept=(call,j,more={})=>event(call,j,'accept',{scope:j.scope,definition:j.definition,consent:true,...more});
const publish=(call,changes,version=1,preview=false)=>call('/v1/publication',{key:key(),action:'publish',version,changes,preview});
const view=call=>call('/v1/yard');
async function yard(t,c=home){
  const a=await launch(c,':memory:');t.after(()=>a.close());
  const role=r=>client(a.base,c.location,a.keys[r],release);
  return {a,role,m:role('manager')};
}
test('an inquiry takes nothing and the customer total follows approved scope',async t=>{
  const {m}=await yard(t);
  const before=(await view(m)).settings;
  const j=await ask(m);
  assert.equal(j.total,1431);assert.equal(j.audit.totalCents,1031);
  assert.equal(j.labor.seconds,324);assert.equal(j.labor.cost,267);
  assert.deepEqual((await view(m)).settings,before);
  assert.equal((await m('/v1/machine-evidence',{action:'evidence',key:key(),id:j.id})).physicalAuthority,false);
});
test('role grants, cross-site request denial and private costs',async t=>{
  const {a,role}=await yard(t);
  const viewer=role('reviewer');
  await assert.rejects(ask(viewer),/PERMISSION_DENIED/);
  await assert.rejects(publish(role('counter'),{terms:{E01:'off'}}),/PERMISSION_DENIED/);
  const j=await ask(role('system'));
  assert.equal(j.labor.cost,undefined);assert.equal(j.lines[0].laborCents,undefined);
  await assert.rejects(accept(role('system'),j),/PERMISSION_DENIED/);
  assert.equal((await fetch(a.base+'/v1/yard')).status,401);
  assert.equal((await fetch(a.base+'/v1/yard',{headers:{origin:'https://example.org',authorization:'Bearer '+a.keys.manager}})).status,403);
});
test('preview, publish, version conflict, restore, offline and stale price',async t=>{
  const {m}=await yard(t);const j=await ask(m);
  const patch={terms:{E01:'included'}};
  await publish(m,patch,1,true);assert.equal((await view(m)).settings.version,1);
  await publish(m,patch);await assert.rejects(publish(m,patch),/PUBLICATION_CHANGED/);
  await assert.rejects(accept(m,j),/REQUOTE_REQUIRED/);
  const j2=await ask(m);assert.equal(j2.total,1381);assert.equal(j2.labor.seconds,324);
  await publish(m,{restore:true},2);assert.equal((await ask(m)).total,1431);
  await publish(m,{terms:{B01:'off'}},3);
  const j3=await ask(m);assert.equal(j3.total,null);assert.match(j3.issues[0],/NOT_OFFERED/);
});
test('retry and equal price revision cannot replace a confirmed identity',async t=>{
  const {m}=await yard(t);const i=input(),k=key();
  const a=await ask(m,i,k);assert.deepEqual(await ask(m,i,k),a);
  await assert.rejects(ask(m,input(),k),/RETRY_CONFLICT/);
  const b=await ask(m,{...i,revision:2});assert.equal(a.total,b.total);assert.notEqual(a.scope,b.scope);
  await assert.rejects(accept(m,a),/STALE_JOB/);
  await assert.rejects(accept(m,b,{scope:a.scope}),/CONFIRM_EXACT_SCOPE/);
  await assert.rejects(accept(m,b,{consent:false}),/CONFIRM_EXACT_SCOPE/);
  const retry=key();
  assert.deepEqual(await accept(m,b,{key:retry}),await accept(m,b,{key:retry}));
  assert.equal((await view(m)).jobs.length,2);
});
test('second branch joins from configuration and cannot borrow a job, stock or key',async t=>{
  const x=await yard(t),y=await yard(t,blank);
  const j=await ask(x.m);assert.equal((await ask(y.m)).total,null);
  await assert.rejects(accept(y.m,j),/UNKNOWN_JOB/);
  await assert.rejects(view(client(y.a.base,blank.location,x.a.keys.manager,release)),/LOGIN_REQUIRED/);
  await assert.rejects(ask(client(y.a.base,home.location,y.a.keys.manager,release)),/WRONG_SUPPLIER/);
  await assert.rejects(ask(client(x.a.base,home.location,x.a.keys.manager,'old')),/WRONG_SUPPLIER/);
  await publish(y.m,{stock:csv});
  const b=await ask(y.m);assert.equal(b.total,1476);assert.equal(b.definition,j.definition);
  assert.equal((await ask(x.m)).total,1431);
});
test('invalid batch is atomic, concurrent buyers for the last board, release and refund',async t=>{
  const {m}=await yard(t,blank);
  await assert.rejects(publish(m,{stock:csv+'UNKNOWN,1,10'}),/INVALID_STOCK_ROW_6/);
  assert.equal((await view(m)).settings.version,1);
  await publish(m,{stock:csv});
  const a=await ask(m),b=await ask(m);
  const results=await Promise.allSettled([accept(m,a),accept(m,b)]);
  const ok=results.filter(r=>r.status==='fulfilled');assert.equal(ok.length,1);
  const back=await event(m,ok[0].value,'cancel');
  assert.equal(back.entries[0].cents,back.entries[1].cents);
  assert.equal((await ask(m)).total,1476);
});
test('purchase never increments stock before receipt',async t=>{
  const {m}=await yard(t,blank);
  const j=await m('/v1/commercial-events',{action:'order',key:key(),sku:'SPF-2X4-8',qty:2});
  assert.equal((await ask(m)).total,null);
  await event(m,j,'receipt');assert.equal((await ask(m)).total,1431);
  await assert.rejects(event(m,j,'receipt'),/STALE_JOB/);
});
test('courier, provider consent, staff permissions, rework and closeout',async t=>{
  const {m,role}=await yard(t);let j=await ask(m,input({method:'courier'}));
  assert.equal(j.total,2681);assert.equal(j.labor.seconds,264);
  await assert.rejects(event(m,j,'refer'),/CONSENT/);
  j=await event(m,j,'refer',{consent:true});
  j=await event(m,j,'reply',{choice:'DECLINED'});
  assert.equal(j.referral.state,'DECLINED');
  j=await accept(m,j);
  await assert.rejects(event(role('dispatch'),j,'start'),/PERMISSION/);
  await assert.rejects(event(m,j,'handoff'),/WRONG_STAGE/);
  for(const action of ['start','finish','reject','finish','inspect'])j=await event(role('shop'),j,action);
  for(const action of ['handoff','deliver'])j=await event(role('dispatch'),j,action);
  assert.equal(j.state,'CLOSED');assert.equal(j.entries.length,2);
  assert.ok((await view(m)).events.every(e=>e.notification.destination==='LOCAL_ONLY'));
});
test('sheet tiers and out-of-scope delivery or labor stay visible',async t=>{
  const {m}=await yard(t);
  const i=input({inquiry:scenarios.playhouse,services:[]});
  assert.equal((await ask(m,i)).total,7656);
  const b=await ask(m,{...i,revision:2,method:'courier'});
  assert.equal(b.total,null);assert.ok(b.issues.includes('VEHICLE_REVIEW'));
  const y=await yard(t,{...home,laborMinutes:1});
  assert.equal((await ask(y.m)).total,null);
});
test('stale snapshots require fresh evidence',()=>{
  assert.throws(()=>quote(home,initial(home,0),input(),90000000),/REFRESH_COUNTS/);
});
test('persistent history, key rotation and no fallback after disconnect',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'yard-')),file=join(dir,'test.sqlite');
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const a=await launch(home,file);const m=client(a.base,home.location,a.keys.manager,release);
  const j=await ask(m);await a.close();await assert.rejects(view(m));
  const b=await launch(home,file);t.after(()=>b.close());
  assert.equal((await view(client(b.base,home.location,b.keys.manager,release))).jobs[0].id,j.id);
  await assert.rejects(view(client(b.base,home.location,a.keys.manager,release)),/LOGIN/);
});
test('timeout and malformed replies do not become estimates',async t=>{
  const server=createServer((req,res)=>{if(req.url==='/health')res.end('{}')});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  t.after(()=>{server.closeAllConnections();server.close()});
  const c=client('http://127.0.0.1:'+server.address().port,'X','token','r',200);
  await assert.rejects(c('/health'),/WRONG_SUPPLIER/);await assert.rejects(ask(c),e=>e.name==='TimeoutError');
});
test('separate Node client uses System session and manifest',{skip:!process.env.SYSTEM_ROOT},async t=>{
  const {a}=await yard(t);
  const {stdout}=await promisify(execFile)(process.execPath,['25-network/system-bridge.mjs'],{env:{...process.env,YARD_URL:a.base,YARD_NODE:home.location,YARD_TOKEN:a.keys.system,YARD_RELEASE:release}});
  assert.equal(JSON.parse(stdout).totalCents,1431);
});
