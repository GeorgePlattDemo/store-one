import {randomBytes} from 'node:crypto';
import {check} from '../22-data-model/domain.mjs';
export const participationLevels=['OFF','QUOTE_ONLY','STOCK_AND_CUT','FULL_CELL','SERVICE_PROVIDER'];
export const permissions={
  manager:['view','cost','publish','quote','accept','cancel','start','finish','inspect','reject','handoff','deliver','order','receipt','refer','reply','evidence'],
  counter:['view','quote','accept','cancel','order','receipt'],
  shop:['view','start','finish','inspect','reject','evidence'],
  dispatch:['view','handoff','deliver','refer','reply'],
  reviewer:['view','evidence'],
  system:['quote','evidence']
};
export function sessions(){
  const keys=Object.fromEntries(Object.keys(permissions).map(role=>[role,randomBytes(24).toString('hex')]));
  return {keys,identify(header){
    const user=Object.keys(keys).find(role=>header==='Bearer '+keys[role]);
    check(user,'LOGIN_REQUIRED',401);return user;
  }};
}
export function allow(role,action){
  check(permissions[role]?.includes(action),'PERMISSION_DENIED',403);
}
export function assertParticipation(role, level){
  check(participationLevels.includes(level),'INVALID_PROFILE');
  allow(role,'publish');
}
