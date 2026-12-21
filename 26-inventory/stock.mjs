import {catalog} from '../14-manufacturing-core/catalog.mjs';
import {check,integer,exact,modes} from '../22-data-model/domain.mjs';
export function initial(c,now){
  const rows=catalog().offerings;
  if(c.stock==='empty')for(const r of rows){r.onHand=0;r.allocated=0}
  return {version:1,rows,stockAt:now,seconds:c.laborMinutes*60,deliveryCents:c.deliveryCents,courier:c.courierEnabled,
    terms:{B01:'priced',E01:'priced',E07:'priced',B08:'included'},prior:null};
}
export function publication(s,changes){
  exact(changes,['stock','terms','courier','deliveryCents','restore']);
  check(Object.keys(changes).length,'EMPTY_UPDATE');
  const current={terms:s.terms,courier:s.courier,deliveryCents:s.deliveryCents};
  if(changes.restore){
    check(changes.restore===true&&s.prior&&Object.keys(changes).length===1,'NO_PREVIOUS_TERMS');
    Object.assign(s,s.prior);
  }
  if('terms' in changes){
    exact(changes.terms,modes);
    for(const [id,mode] of Object.entries(changes.terms))
      check(['included','off',...(id==='B08'?[]:['priced'])].includes(mode),'UNKNOWN_SERVICE_POLICY');
    s.terms={...s.terms,...changes.terms};
  }
  if('courier' in changes){check(typeof changes.courier==='boolean','BAD_COURIER');s.courier=changes.courier}
  if('deliveryCents' in changes){check(integer(changes.deliveryCents),'INVALID_FEE');s.deliveryCents=changes.deliveryCents}
  if('stock' in changes){
    check(typeof changes.stock==='string','CSV_REQUIRED');
    const [header,...lines]=changes.stock.trim().split(/\r?\n/);
    check(header==='sku,on_hand,price_cents'&&lines.length,'CSV_HEADER');
    const ids=new Set();
    lines.forEach((l,i)=>{
      const [sku,q,p]=l.split(','),r=s.rows.find(o=>o.storeSku===sku);
      check(/^[A-Z0-9-]+,\d+,\d+$/.test(l)&&r&&!ids.has(sku)&&integer(+q)&&integer(+p)&&+p>0&&+q>=r.allocated,'INVALID_STOCK_ROW_'+(i+2));
      ids.add(sku);r.onHand=+q;r.sellingPrice=+p/100;r.priceBasis='LOCAL_SIMULATED_IMPORT';r.countAt=Date.now();
    });
  }
  if(Object.keys(changes).some(k=>k!=='stock'))s.prior=current;
  s.version++;
  return s;
}
export function inventory(s,c,now){
  return {store:c.location,clock:String(s.version),scenarioOnly:true,offerings:s.rows.map(r=>({
    ...r,offered:r.offered&&now-(r.countAt??s.stockAt)<c.inventoryHours*3600000
  }))};
}
export function allocate(s,j,direction){
  for(const x of j.picks){
    const row=s.rows.find(r=>r.storeSku===x.sku);
    check(row&&row.onHand-row.allocated>= (direction===1?x.qty:0),'STOCK_CONFLICT',409);
    row.allocated+=direction*x.qty;
    check(row.allocated>=0,'INVALID_ALLOCATION',409);
  }
  s.seconds-=direction*j.labor.seconds;
  check(s.seconds>=0,'LABOR_CONFLICT',409);
}
