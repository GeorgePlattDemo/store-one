import {check} from '../22-data-model/domain.mjs';
export function post(j,direction){
  check(Number.isSafeInteger(j.total)&&j.total>=0,'NO_COMPLETE_AMOUNT');
  j.entries??=[];
  j.entries.push({debit:direction===1?'demo clearing':'demo order liability',
    credit:direction===1?'demo order liability':'demo clearing',cents:j.total,simulated:true});
}
