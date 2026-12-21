import {check} from '../22-data-model/domain.mjs';
export function delivery(method,s,request,parts){
  check(['pickup','courier'].includes(method),'METHOD_REQUIRED');
  if(method==='pickup')return {method,cents:0};
  // Local short-board route only. No inference about any commercial carrier.
  const fits=request.requestType==='USER_DEFINED_BOARD_V1'&&parts.length>0&&parts.length<=2&&
     parts.every(p=>p.lengthIn<=24)&&request.demand.materialDemand.nominalW===4;
  return {method,cents:s.courier&&fits?s.deliveryCents:null,
    status:!s.courier?'OFFLINE':fits?'SIMULATED_LOCAL_ZONE':'VEHICLE_REVIEW'};
}
