import {check,integer} from '../22-data-model/domain.mjs';
export function purchase(s,sku,qty){
  check(s.rows.some(r=>r.storeSku===sku)&&integer(qty,10000)&&qty>0,'CHECK_PURCHASE');
  return {sku,qty,supplier:'Training distributor',state:'INCOMING'};
}
export function receive(s,j){
  const r=s.rows.find(r=>r.storeSku===j.sku);
  check(r&&integer(r.onHand+j.qty),'RECEIPT_INVALID');
  r.onHand+=j.qty;
  // A receipt never renews the previous physical count.
  s.version++;
}
