import {check} from '../22-data-model/domain.mjs';
export function post(j,direction){
  check(Number.isSafeInteger(j.total)&&j.total>=0,'NO_COMPLETE_AMOUNT');
  j.entries??=[];
  j.entries.push({debit:direction===1?'demo clearing':'demo order liability',
    credit:direction===1?'demo order liability':'demo clearing',cents:j.total,simulated:true});
  if(j.input?.referral){
    j.entries.push({
      debit:direction===1?'service capacity':'service capacity release',
      credit:direction===1?'reserved slots':'service capacity',
      cents:0,
      providerId:j.input.referral.providerId,
      services:[...j.input.referral.services],
      slots:direction,
      simulated:true,
    });
  }
}

