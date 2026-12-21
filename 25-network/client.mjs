import {protocol,check} from '../22-data-model/domain.mjs';
export function client(base,node,token,release,timeout=5000){
  const url=new URL(base);
  check(url.protocol==='http:'&&url.hostname==='127.0.0.1'&&url.pathname==='/', 'LOCAL_ENDPOINT_ONLY');
  return async function call(path,body){
    check(['/health','/v1/requests','/v1/machine-evidence','/v1/commercial-events','/v1/publication','/v1/yard'].includes(path),'UNREGISTERED_PATH');
    const res=await fetch(new URL(path,url.origin),{method:body?'POST':'GET',redirect:'error',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:body?JSON.stringify({...body,protocol,node,release}):undefined,signal:AbortSignal.timeout(timeout)});
    const result=await res.json();
    if(!res.ok)throw Error(result.error||'BAD_RESPONSE');
    check(result.protocol===protocol&&result.node===node&&result.release===release,'WRONG_SUPPLIER_OR_RELEASE');
    if(body){
      check(result.key===body.key&&result.data&&typeof result.data==='object','WRONG_CORRELATION');
      if(path==='/v1/requests'){
        const j=result.data;
        check(j.input?.inquiry?.requestId===body.input.inquiry.requestId&&j.scope&&j.definition&&j.project===body.input.project&&j.revision===body.input.revision&&
          JSON.stringify(j.input)===JSON.stringify(body.input)&&
          j.expires>Date.now()&&j.answer?.physicalRelease===false,'INVALID_OR_EXPIRED_ANSWER');
      }
    }
    return result.data;
  };
}
