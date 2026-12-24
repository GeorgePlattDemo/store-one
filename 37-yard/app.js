'use strict';
const $=id=>document.getElementById(id);
const token=location.hash.slice(1)||sessionStorage.getItem('yard');
if(location.hash){sessionStorage.setItem('yard',token);history.replaceState(null,'','/')}
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const money=n=>n==null?'Pending':'$'+(n/100).toFixed(2);
const pretty=x=>'<pre>'+esc(JSON.stringify(x,null,2))+'</pre>';
const levels=['OFF','QUOTE_ONLY','STOCK_AND_CUT','FULL_CELL','SERVICE_PROVIDER'];
const names={B01:'Sand four cut ends · 120 grit',E01:'Two extra removable paper tags',E07:'Print one cut list',B08:'Vacuum both pieces',A01:'Counter pickup'};
const uuid=()=>crypto.randomUUID();
const tabs=['Job desk','Work orders','Inventory','Yard policy','Activity','Connections'];
let page=tabs[0],info,identity,selected,project=uuid(),rev=0,model='brace',services=['B01','E01','E07','B08'],delivery='pickup',precision='standard',batch='',preview=null,working=false;
const can=action=>info.permissions.includes(action);
const btn=(label,action,value='',cls='')=>'<button class="'+cls+'" data-action="'+action+'" data-value="'+esc(value)+'">'+esc(label)+'</button>';
const tag=s=>'<span class="status '+(['REVIEW','REWORK','SUPERSEDED','CANCELLED'].includes(s)?'warn':'')+'">'+esc(s.replaceAll('_',' '))+'</span>';
const row=(a,b)=>'<div class="row item"><div>'+a+'</div><b>'+b+'</b></div>';
const options=(map,val)=>Object.entries(map).map(([k,n])=>'<option value="'+esc(k)+'" '+(val===k?'selected':'')+'>'+esc(n)+'</option>').join('');
async function api(path,body){
  const req={headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}};
  if(body)Object.assign(req,{method:'POST',body:JSON.stringify({...identity,...body,key:uuid()})});
  const r=await fetch(path,req),v=await r.json();
  if(!r.ok)throw Error(v.error);
  if(identity&&(v.protocol!==identity.protocol||v.node!==identity.node||v.release!==identity.release))throw Error('Reload after a server change');
  identity={protocol:v.protocol,node:v.node,release:v.release};
  return v.data;
}
async function refresh(){info=await api('/v1/yard');render()}
function art(){
 const board=model==='brace';
 const path=board?'<path d="M10 17h130l24 29H34zM10 61h130l24 29H34z"/><g fill="#254f40"><circle cx="87" cy="31.5" r="3"/><circle cx="87" cy="75.5" r="3"/></g>':
 '<rect x="7" y="10" width="166" height="83"/>'+(model==='grid'?'<path d="M49 10V93M7 72H173"/>':'<path d="M38 10V93M142 10V93M59 82V42Q90 1 121 42V82ZM90 21V82" fill="#f2f5ec"/>');
 return '<div class="art"><svg aria-hidden="true" viewBox="0 0 180 102"><g stroke="#685030" stroke-width="1.6" fill="#eac48c">'+path+'</g></svg><div><b>'+({brace:'Two 16″ SPF braces',grid:'Four panel grid',playhouse:'Arched window'})[model]+'</b><small>'+(board?'30° ends · one spot per part':'96 × 48 × ½″ pine · schematic')+'</small></div></div>';
}
function form(){
 const brace=model==='brace';
 return '<section class="card"><h2>Customer request</h2><label for="model">Confirmed example</label><select id="model">'+options({brace:'Start your own · X-brace',playhouse:'Playhouse · sheet routing',grid:'Sheet · staged panel cuts'},model)+'</select>'+art()+
 (brace?'':'<label for="precision">'+(model==='grid'?'Saw sequence':'Finished outside edge tolerance')+'</label><select id="precision">'+options(model==='grid'?{standard:'Crosscut first',close:'Rip first'}:{standard:'Both ±1/16″',mixed:'Left ±1/16″ · right ±1/32″',close:'Both ±1/32″'},precision)+'</select>')+
 '<h3>Work requested from the yard</h3>'+(brace?['B01','E01','E07','B08']:['E07']).map(k=>'<label class="pick"><input type="checkbox" value="'+k+'" '+(services.includes(k)?'checked':'')+'>'+names[k]+'</label>').join('')+
 '<label for="method">Handoff</label><select id="method">'+options({pickup:'Collect at the counter',courier:'Local courier · small parts only'},delivery)+'</select><small>All selected work is required. Every revision replaces the previous unaccepted answer.</small><div class="actions">'+btn(rev?'Price revision '+(rev+1):'Ask the yard','ask','','primary')+btn('New project','new')+'</div></section>';
}
function detail(j){
 if(!j)return '<section class="card"><div class="kicker">Store response</div><h2>What will the yard supply?</h2><p>Ask for a fresh estimate. You can change the work without redrawing the parts.</p>'+row('Material','—')+row('Manufacturing','—')+row('Services and handoff','—')+'<div class="card tint">An inquiry consumes no stock. Acceptance rechecks the price, stock and staff time.</div></section>';
 let html='<section class="card"><div class="row"><span class="kicker">'+esc(j.id.slice(0,8))+' · v'+j.version+'</span>'+tag(j.state)+'</div>';
 if(j.kind==='purchase')html+='<h2>'+esc(j.sku)+'</h2><p>Simulated distributor · '+j.qty+' units</p>';
 else{
 const t=j.answer.totals;
 html+='<h2>Estimate · revision '+j.revision+'</h2><small>'+esc(j.input.inquiry.demand.configurationId)+' · '+esc(j.input.method)+'</small>';
 if(t)html+=row('Stock and hardware',money(Math.round((t.material+t.hardware)*100)))+
 row('Machine service',money(j.audit.hourlyCents))+row('Panel saw · '+t.manualCutCount+' passes',money(j.audit.sawCents))+
 j.lines.map(l=>row(names[l.id],l.cents===null?'Pending':l.policy==='included'?'Included':money(l.cents))).join('')+
 (j.route.method==='courier'?row('Simulated courier',money(j.route.cents)):'')+
 '<div class="card tint"><div class="row">Requested scope <strong class="total">'+money(j.total)+'</strong></div><small>'+j.labor.seconds+' staff seconds for extras'+(can('cost')?' · '+money(j.labor.cost)+' modeled labor':'')+' · before tax</small></div>';
 if(j.issues.length)html+='<p class="refusal" role="region" aria-label="Refusal">'+esc(j.issues.join(' · '))+'</p>';
 if(j.state==='QUOTED')html+='<small>Valid until '+new Date(j.expires).toLocaleTimeString()+' subject to recheck. Assembly remains with the buyer.</small>';
 if(j.binding)html+=row('Approval revision',esc(j.binding.approvalRevision))+
  row('Preview expiry',esc(j.binding.previewExpiresAt))+
  row('Target yard',esc(j.binding.targetYard));
 html+='<details><summary>Definition, terms and work record</summary>'+pretty(j)+'</details>';
 if(j.referral)html+='<p>Assembly referral · '+esc(j.referral.state)+' · outside this price</p>';
 }
 let moves=({QUOTED:['accept','cancel',...(!j.referral?['refer']:j.referral.state==='PENDING'?['reply']:[])],RESERVED:['start','cancel'],WORKING:['finish'],CHECK:['inspect','reject'],REWORK:['finish'],READY:['handoff'],IN_TRANSIT:['deliver'],INCOMING:['receipt']})[j.state]||[];
 const labels={accept:'Simulate acceptance',cancel:'Cancel',start:'Start virtual work',finish:'Send to inspection',inspect:'Pass inspection',reject:'Return for rework',handoff:j.route?.method==='courier'?'Dispatch':'Record pickup',deliver:'Confirm delivery',order:'Order',receipt:'Receive stock',refer:'Simulate referral with consent',reply:'Simulate provider review'};
 html+='<div class="actions">'+moves.filter(can).map(k=>btn(labels[k],k,j.id,k===moves[0]?'primary':'')+(k==='reply'?btn('Simulate decline','decline',j.id):'')).join('')+'</div>';
 if(can('evidence')&&j.answer?.complete)html+='<div class="actions">'+btn('Virtual machining record','evidence',j.id)+'</div><div id="evidence"></div>';
 return html+'</section>';
}
function inventory(){
 const s=info.settings;
 return '<section class="card scroll"><h2>Manufacturing stock</h2><p>Only the mapped manufacturing subset is listed. Incoming material remains separate until receipt.</p><table><thead><tr><th>SKU</th><th>Item</th><th>On hand</th><th>Blocked / allocated</th><th>Available</th><th>Price</th></tr></thead><tbody>'+s.rows.map(r=>'<tr><td>'+esc(r.storeSku)+'</td><td>'+esc(r.description)+'</td><td>'+r.onHand+'</td><td>'+r.allocated+'</td><td>'+(Date.now()-(r.countAt??s.stockAt)>=info.inventoryHours*3600000?'Expired':r.onHand-r.allocated)+'</td><td>'+money(Math.round(r.sellingPrice*100))+'</td></tr>').join('')+'</tbody></table></section>'+
 '<div class="grid">'+(can('publish')?'<section class="card"><h2>Stock update</h2><p>Paste branch counts and prices in cents. Only listed SKUs will change.</p><textarea id="batch" aria-label="CSV stock" rows="5" placeholder="sku,on_hand,price_cents&#10;SPF-2X4-8,12,430">'+esc(batch)+'</textarea>'+btn('Load current counts','counts')+' '+btn('Preview rows','previewStock')+previewBox()+'</section>':'')+
 (can('order')?'<section class="card"><h2>Special order</h2><p>Local simulation · no vendor contacted</p><select id="sku" aria-label="SKU">'+options(Object.fromEntries(s.rows.map(r=>[r.storeSku,r.storeSku])))+'</select><label for="qty">Quantity</label><input id="qty" type="number" min="1" value="1"> '+btn('Simulate order','order')+'</section>':'')+
 (can('publish')?'<section class="card"><h2>Live on-hand</h2><p>One SKU. Does not change price or species.</p><select id="liveSku" aria-label="Live SKU">'+options(Object.fromEntries(s.rows.map(r=>[r.storeSku,r.storeSku])))+'</select><label for="liveQty">On hand</label><input id="liveQty" type="number" min="0" value="0"> '+btn('Update on hand','live','','primary')+'</section>':'')+'</div>';
}
function previewBox(){return preview?'<div class="card tint"><h3>Draft · check before publishing</h3>'+pretty(preview.summary)+btn('Publish locally','publish','','primary')+' '+btn('Discard','discard')+'</div>':''}
function policy(){
 const s=info.settings;
 const level=s.participationLevel||'FULL_CELL';
 return '<div class="grid"><section class="card"><h2>What will this yard include?</h2><p>Courtesy work keeps its labor requirement. Changes retire existing prices at acceptance.</p>'+
 '<label for="participation">Participation</label><select id="participation">'+options(Object.fromEntries(levels.map(k=>[k,k.replaceAll('_',' ')])),level)+'</select>'+
 Object.entries(s.terms).map(([k,v])=>'<label for="'+k+'">'+names[k]+'</label><select id="'+k+'">'+options({...k==='B08'?{}:{priced:'Charge listed rate'},included:'Include with sale',off:'Unavailable'},v)+'</select>').join('')+
 '<label for="fee">Local delivery fee in cents</label><input id="fee" type="number" value="'+s.deliveryCents+'"><label class="pick"><input type="checkbox" id="courier" '+(s.courier?'checked':'')+'>Enable simulated courier</label>'+btn('Preview policy','previewPolicy','','primary')+(s.prior?' '+btn('Review prior policy','restore'):'')+'</section><section>'+previewBox()+'<div class="card"><h2>Publication '+s.version+'</h2><p>Participation '+esc(level)+'. Restoring terms never overwrites physical counts, work records or existing commitments.</p>'+pretty(s.terms)+capacityEditor()+'</div></section></div>';
}
function capacityEditor(){
 const slots=info.settings.serviceCapacity||{};
 const providers=Object.keys(slots);
 if(!providers.length||!can('publish'))return '';
 const provider=providers[0];
 const services=Object.keys(slots[provider]||{});
 const current=services[0];
 return '<div class="card"><h2>Service capacity</h2><p>Remaining crew slots for service providers. Accepting an offer decrements the slot. The next quote or acceptance past zero is refused.</p>'+
  '<label for="capProvider">Provider</label><select id="capProvider">'+options(Object.fromEntries(providers.map(id=>[id,id])),provider)+'</select>'+
  '<label for="capService">Service</label><select id="capService">'+options(Object.fromEntries(services.map(id=>[id,id])),current)+'</select>'+
  '<label for="capRemaining">Remaining</label><input id="capRemaining" type="number" min="0" value="'+(slots[provider]?.[current]?.remaining??0)+'"> '+
  btn('Update capacity','capacity','','primary')+pretty(slots)+'</div>';
}
function render(){
 $('branch').textContent=info.name;$('role').textContent=info.role;
 $('nav').innerHTML=tabs.filter(t=>t!=='Yard policy'||can('publish')).map(t=>btn(t,'tab',t,t===page?'active':'')).join('');
 const jobs=info.jobs,j=jobs.find(r=>r.id===selected),s=info.settings;
 let html='<div class="kicker">'+esc(identity.node)+' / publication '+s.version+'</div><h1>'+page+'</h1>';
 if(page==='Job desk'||page==='Work orders')html+='<div class="stats">'+[['Recent records',jobs.length],['Need review',jobs.filter(x=>['CHECK','REVIEW','REWORK'].includes(x.state)).length],['Staff time left',Math.floor(s.seconds/60)+' min'],['Ready',jobs.filter(x=>x.state==='READY').length]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>';
 if(page==='Job desk')html+='<div class="grid">'+(can('quote')?form():'<section class="card">Read access · select a work order.</section>')+detail(j)+'</div>';
 if(page==='Work orders')html+='<div class="grid"><section class="card"><h2>Latest 40 records</h2>'+jobs.map(x=>row(btn(x.id.slice(0,8),'pick',x.id)+' '+esc(x.sku||x.input?.inquiry.demand.configurationId),tag(x.state))).join('')+(!jobs.length?'No requests yet.':'')+'</section>'+detail(j)+'</div>';
 if(page==='Inventory')html+=inventory();
 if(page==='Yard policy')html+=policy();
 if(page==='Activity')html+='<div class="card"><h2>Internal updates · local only</h2>'+info.events.map(e=>row(esc(e.notification.text)+'<small>'+esc(e.role)+' · '+new Date(e.at).toLocaleString()+'</small>','#'+esc(e.notification.channel))).join('')+'</div>';
 if(page==='Connections')html+='<section class="card"><h2>Session permissions</h2><p>'+esc(info.permissions.join(' · '))+'</p><small>'+esc(identity.release)+'</small></section><p>Links open the provider’s own site. No live account is connected.</p><div class="grid">'+info.connections.map(c=>'<section class="card stack"><h2>'+esc(c.area)+'</h2><div>'+esc(c.local)+'</div><small>'+esc(c.permission)+'</small><div>'+c.systems.map(([name,url])=>'<a rel="noopener noreferrer" target="_blank" href="'+esc(url)+'">'+esc(name)+' ↗</a>').join(' · ')+'</div></section>').join('')+'</div>';
 $('screen').innerHTML=html;
}
function reset(){project=uuid();rev=0;selected=null;preview=null}
function demand(){
 const x=structuredClone(info.scenarios[model]);
 if(model!=='brace'){
  if(model==='grid')x.demand.sheet.panelSequence=precision==='close'?'RIP_FIRST':'CROSSCUT_FIRST';
  else x.demand.features.slice(2).forEach((f,i)=>f.toleranceIn=precision==='close'||(precision==='mixed'&&i)?1/32:1/16);
  x.manifest.revision=x.demand.configurationVersion=model+'-'+precision;
 }
 x.requestId=uuid();return x;
}
async function act(k,v){
 if(k==='tab'){page=v;preview=null;if(page==='Job desk')reset();return refresh()}
 if(k==='pick'){selected=v;return render()}
 if(k==='new'){reset();return render()}
 if(k==='discard'){preview=null;return render()}
 if(k==='counts'){preview=null;document.querySelector('.card.tint')?.remove();
  $('batch').value=['sku,on_hand,price_cents',...info.settings.rows.map(r=>[r.storeSku,r.onHand,Math.round(100*r.sellingPrice)].join(','))].join('\n');
  $('notice').textContent='Verify each count before publishing. Do not refresh stale stock without evidence.';
  return;
 }
 if(k==='ask'){
  const input={inquiry:demand(),services:services.filter(x=>model==='brace'||x==='E07'),method:delivery,revision:rev+1,project};
  const j=await api('/v1/requests',{input,action:'quote'});rev=j.revision;selected=j.id;
 }else if(['previewPolicy','previewStock','restore'].includes(k)){
  const changes=k==='restore'?{restore:true}:k==='previewStock'?{stock:batch=$('batch').value}:{
    terms:Object.fromEntries(Object.keys(info.settings.terms).map(id=>[id,$(id).value])),
    courier:$('courier').checked,deliveryCents:$('fee').valueAsNumber,
    participationLevel:$('participation').value};
  const version=info.settings.version;
  const draft=await api('/v1/publication',{version,changes,preview:true,action:'publish'});
  preview={changes,version,summary:changes.stock?changes.stock:{terms:draft.terms,courier:draft.courier,fee:money(draft.deliveryCents),participation:draft.participationLevel}};
  return render();
 }else if(k==='live'){
  await api('/v1/publication',{action:'publish',changes:{liveStock:{sku:$('liveSku').value,onHand:$('liveQty').valueAsNumber}},version:info.settings.version,preview:false});
  $('notice').textContent='On-hand updated. Request a new estimate before accepting.';
 }else if(k==='capacity'){
  await api('/v1/publication',{action:'publish',changes:{serviceCapacity:{providerId:$('capProvider').value,serviceId:$('capService').value,remaining:$('capRemaining').valueAsNumber}},version:info.settings.version,preview:false});
  $('notice').textContent='Service capacity updated. Quotes now use the remaining slots.';
 }else if(k==='publish'){
  await api('/v1/publication',{action:'publish',changes:preview.changes,version:preview.version,preview:false});
  preview=null;batch='';$('notice').textContent='Published. Request a new estimate for open inquiries.';
 }else if(k==='evidence'){
  $('evidence').innerHTML=pretty(await api('/v1/machine-evidence',{action:k,id:v}));return;
 }else{
  const j=info.jobs.find(x=>x.id===v);
  const body=k==='order'?{action:'order',sku:$('sku').value,qty:$('qty').valueAsNumber}:
    {action:k==='decline'?'reply':k,id:v,version:j.version};
  if(k==='accept')Object.assign(body,{definition:j.definition,scope:j.scope,consent:true});
  if(k==='refer')body.consent=true;
  if(k==='reply'||k==='decline')body.choice=k==='reply'?'ACCEPTED_FOR_REVIEW':'DECLINED';
  const updated=await api('/v1/commercial-events',body);
  selected=updated.id;page='Work orders';
  if(k==='accept'||k==='order'){rev=0;project=uuid()}
 }
 await refresh();
}
document.addEventListener('change',e=>{
 const t=e.target;
 if(preview&&['Inventory','Yard policy'].includes(page)){preview=null;document.querySelector('.card.tint')?.remove()}
 if(t.id==='model'){model=t.value;precision='standard';reset();render()}
 if(t.id==='method')delivery=t.value;
 if(t.id==='precision')precision=t.value;
 if(t.type==='checkbox'&&t.value in names)services=t.checked?[...services,t.value]:services.filter(x=>x!==t.value);
 if(['method','precision'].includes(t.id)||Object.hasOwn(names,t.value)){selected=null;render()}
});
async function work(fn){
 if(working)return;working=true;$('notice').textContent='';
 try{await fn()}catch(e){$('notice').textContent=e.message==='LOGIN_REQUIRED'?'Open the private session link printed by the local server.':e.message.replaceAll('_',' ')}
 finally{working=false}
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button');
 if(el?.id==='refresh')return work(refresh);
 if(el?.dataset.action)work(()=>act(el.dataset.action,el.dataset.value));
});
work(refresh);
