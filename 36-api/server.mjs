import {createServer} from 'node:http';
import {readFileSync,mkdirSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {protocol,configuration,check,scenarios,read} from '../22-data-model/domain.mjs';
import {database} from '../23-persistence/db.mjs';
import {sessions} from '../24-permissions/access.mjs';
import {initial,inventory} from '../26-inventory/stock.mjs';
import {snapshot,execute} from './workflow.mjs';
import {answerEnvelope,acceptPackage,nodeStatus,validDisclosure} from '../20-runtime/system/node-answer.mjs';
import {createHash} from 'node:crypto';
import {readdirSync} from 'node:fs';
export function releaseFor(root) {
  const hash=createHash('sha256');
  for(const dir of readdirSync(root).filter(d=>/^(0[89]|[1-3][0-9])-/.test(d)).sort()){
    const sources=readdirSync(new URL(dir+'/',root),{recursive:true,encoding:'utf8'});
    for(const name of sources.sort()){
      if(/(^|\/)(node_modules|tests|examples|__pycache__)(\/|$)/.test(name) ||
         !/\.(json|csv|mjs|js|py|css|html)$/.test(name) || name==='data/CI-PINS.json')continue;
      hash.update(dir+'/'+name+'\0').update(readFileSync(new URL(dir+'/'+name,root)));
    }
  }
  return 'local-'+hash.digest('hex').slice(0,24);
}
export const release=releaseFor(new URL('../',import.meta.url));
const connections=read("../21-interoperability/connectors.json");
const files=new Map([['/',['index.html','text/html']],['/app.js',['app.js','application/javascript']],['/app.css',['app.css','text/css']]]);
const routes=new Map([
  ['/v1/requests',['quote']],['/v1/machine-evidence',['evidence']],
  ['/v1/commercial-events',['accept','cancel','start','finish','inspect','reject','handoff','deliver','refer','reply','order','receipt']],
  ['/v1/publication',['publish']]
]);
export async function launch(config,path,port=0,extras={}){
  const c=configuration(config);
  const db=database(path,c,initial(c,Date.now())), auth=sessions();
  // Optional supplier-owned desk. Only the adopted v2 routes cross this boundary.
  const desk=extras.desk?.(db,c);
  const identity={node:c.location,release:desk?.release ?? release,protocol};
  let base;
  const server=createServer(async(req,res)=>{
    const send=(status,data,type='application/json')=>{
      res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
        'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'"});
      res.end(type==='application/json'?JSON.stringify(data):data);
    };
    try{
      check('http://'+req.headers.host===base&&(!req.headers.origin||req.headers.origin===base),'LOCAL_ONLY',403);
      const route=req.url;
      if(desk && !['/health','/v1/store-node','/v1/store-answer','/v1/store-accept'].includes(route))
        return await desk.route(req,send,auth.identify);
      if(req.method==='GET'&&files.has(route)){
        const [file,type]=files.get(route);
        return send(200,readFileSync(new URL('../37-yard/'+file,import.meta.url)),type);
      }
      if(req.method==='GET'&&route==='/health')return send(200,{...identity,data:{simulation:true,physicalAuthority:false,publication:db.settings().version,paths:[...(desk?['/desk']:routes.keys()),'/v1/store-answer','/v1/store-accept','/v1/store-node']}});
      if(req.method==='GET'&&route==='/v1/store-node')return send(200,{...nodeStatus(db,c,extras),release:identity.release,physicalRelease:false});
      if(req.method==='POST'&&(route==='/v1/store-answer'||route==='/v1/store-accept'||route==='/v1/home-1/wood-budget'||route==='/v1/home-1/window-budget')){
        check(req.headers['content-type']?.split(';')[0]==='application/json','JSON_REQUIRED',415);
        let chunks=[],size=0;
        for await(const chunk of req){size+=chunk.length;check(size<=262144,'REQUEST_TOO_LARGE',413);chunks.push(chunk)}
        const raw=Buffer.concat(chunks);
        const selectProfile=req.headers['x-select-profile']==='1';
        if(route==='/v1/home-1/wood-budget'){
          const {woodBudget}=await import('../20-runtime/system/wood-http.mjs');
          const proxy={headers:req.headers,async *[Symbol.asyncIterator](){yield raw}};
          const woodService=c.woodService==='select'||c.woodService==='cut-only'?c.woodService:'base';
          const settings=db.settings();
          return woodBudget(proxy,(status,data)=>send(status,data??{}),woodService,{
            nodeId:extras.nodeId||c.location, level:settings.participationLevel,
            empty:c.stock==='empty', inventory:inventory(settings,c,Date.now()),
          });
        }
        if(route==='/v1/home-1/window-budget'){
          const {quoteWindow}=await import('../20-runtime/system/window-http.mjs');
          let body;try{body=JSON.parse(raw.toString())}catch{return send(400,{error:'INVALID_JSON'})}
          const receipt=await quoteWindow(body);
          if(!receipt)return send(400,{error:'INVALID_WINDOW'});
          return send(200,receipt);
        }
        let body;try{body=JSON.parse(raw.toString())}catch{return send(400,{error:'INVALID_JSON'})}
        if(!body||typeof body!=='object'||Array.isArray(body))return send(400,{error:'INVALID_REQUEST'});
        if(route==='/v1/store-answer'){
          const wire=body.schema==='work-package-v2'?{schema:'authorized-work-v2',packages:[body]}:body;
          const legacy=body.schema==='work-package-v1'||(body.schema==='authorized-work-v1'&&
            Array.isArray(body.packages)&&body.packages.every(p=>p?.schema==='work-package-v1'));
          if(desk ? !validDisclosure(body) : !legacy&&!validDisclosure(wire))return send(400,{error:'INVALID_DISCLOSURE'});
        }
        if(route==='/v1/store-accept' && (!body.package||typeof body.package!=='object'||Array.isArray(body.package)||
            (body.offer != null && (typeof body.offer!=='object'||Array.isArray(body.offer)))))return send(400,{error:'INVALID_REQUEST'});
        const opts={specialty:extras.specialty||null,nodeId:extras.nodeId||c.location,selectProfile,desk,explain:extras.explain,release:identity.release,
          actor:/^Bearer [a-f0-9]{64}$/.test(req.headers.authorization||'')
            ?createHash('sha256').update(req.headers.authorization).digest('hex'):null};
        if(route==='/v1/store-accept')return send(200,await acceptPackage(db,c,body,opts));
        const reply=await answerEnvelope(db,c,body,opts);
        desk?.record(body,reply,opts.actor);
        return send(200,reply);
      }
      const role=auth.identify(req.headers.authorization);
      if(req.method==='GET'&&route==='/v1/yard')return send(200,{...identity,data:{...snapshot(db,c,role),inventoryHours:c.inventoryHours,connections,scenarios}});
      check(req.method==='POST'&&routes.has(route),'NO_ROUTE',404);
      check(req.headers['content-type']?.split(';')[0]==='application/json','JSON_REQUIRED',415);
      let chunks=[],size=0;
      for await(const chunk of req){size+=chunk.length;check(size<=65536,'REQUEST_TOO_LARGE',413);chunks.push(chunk)}
      let b;
      try{b=JSON.parse(Buffer.concat(chunks).toString())}catch{check(false,'INVALID_JSON',400)}
      check(b?.node===identity.node&&b.protocol===protocol&&b.release===release,'WRONG_SUPPLIER_OR_RELEASE',409);
      check(routes.get(route).includes(b.action),'WRONG_PATH',400);
      const data=execute(db,c,role,b);
      send(200,{...identity,key:b.key,data});
    }catch(e){send(e.status??500,{error:e.status?e.message:'LOCAL_EVALUATION_FAILED'})}
  });
  await new Promise((ok,fail)=>server.once('error',fail).listen(port,'127.0.0.1',()=>ok(undefined)));
  const addr=server.address();
  if (!addr || typeof addr==='string') throw Error('Missing yard port');
  base='http://127.0.0.1:'+addr.port;
  return {base,keys:auth.keys,close:()=>new Promise(ok=>server.close(()=>{db.db.close();ok()}))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  process.umask(0o077);
  const cfg=configuration(process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):read('../21-interoperability/store.json'));
  const folder=process.env.YARD_HOME||join(homedir(),'.stb-yard-local');
  mkdirSync(folder,{recursive:true,mode:0o700});
  const app=await launch(cfg,join(folder,cfg.location+'.sqlite'),Number(process.env.PORT??0),{
    specialty:process.env.YARD_SPECIALTY||null,
    nodeId:process.env.YARD_NODE_ID||null,
  });
  if(process.env.YARD_JSON==='1'){
    console.log(JSON.stringify({base:app.base,keys:app.keys,location:cfg.location,release}));
  }else{
    console.log('Local simulation only. Private session links expire at shutdown. Do not share the manager link.');
    for(const [role,key] of Object.entries(app.keys)){
      if(role==='manager'||process.env.SHOW_ROLES==='yes')
        console.log(role,role==='system'?key:app.base+'/#'+key);
    }
    console.log('Location',cfg.location,'release',release);
  }
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await app.close();process.exit(0)});
}
