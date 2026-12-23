// Pinned local, simulated manufacturing subset of the section 09 edition.
import {readFileSync} from 'node:fs';
const file = new URL('../09-inventory/stock.csv',import.meta.url);
export function catalog(edition = 'base') {
  const [header,...lines]=readFileSync(file,'utf8').trim().split(/\r?\n/);
  if(header!=='sku,description,purchase_size,unit,USD_cents,source,on_hand,reserved,unavailable,incoming,lot_origin,worksheet')
    throw Error('STOCK_SCHEMA_CHANGED');
  const offerings=[];
  for(const line of lines) {
    const [sku,description,size,unit,cents,,count,held,unavailable]=line.split(',');
    const board=/^SPF-2X([46])-(8|10|12|16)$/.exec(sku);
    if(!board && !['DOMB-PLY34','MAP-PLY34'].includes(sku)) continue;
    if(line.includes('"') || line.split(',').length!==12 || ![cents,count,held,unavailable].every(x=>/^\d+$/.test(x))
       || +cents<=0 || unit!==(board?'piece':'sheet')) throw Error('REVIEW_STOCK_ROW '+sku);
    const w=board && Number(board[1]);
    if(size!==(board?'nominal 2x'+w+' in x '+board[2]+' ft':'nominal 3/4 in x 48 x 96 in'))
      throw Error('REVIEW_SIZE '+sku);
    offerings.push({storeSku:sku,description,offered:true,sellingPrice:Number(cents)/100,onHand:Number(count),
      allocated:Number(held)+Number(unavailable),priceBasis:'S1_SECTION_09_'+unit,
      ...(board?{form:'board',species:'spf',grade:'construction',nominalW:w,nominalT:2,actualT:1.5,
        actualW:w-0.5,stockL_in:Number(board[2])*12,cellFamily:['D-001'],
        supportedOps:['CROSSCUT','MITER_LIMITED','SPOT_ON_LOCATION','MILL_LONGITUDINAL_PROFILE','MILL_END_PROFILE']}:
        {form:'sheet',species:sku==='DOMB-PLY34'?'birch':'maple',grade:sku==='DOMB-PLY34'?'domestic-veneer':'C2-white',
        actualT:0.75,sheetL_in:96,sheetW_in:48,cellFamily:['S-001'],supportedOps:['CROSSCUT','RIP','ROUTE_PROFILE']})});
  }
  // Separate local scenario for the half-inch Playhouse. No count pulled from Zero.
  offerings.push({storeSku:'S1-PINE-048096-050',form:'sheet',description:'Modeled half-inch pine sheet',
    priceBasis:'S1_COMPARISON_ASSUMPTION',sellingPrice:26.55,onHand:3,allocated:0,offered:true,
    species:'pine',grade:'sheathing-4ply',actualT:0.5,sheetL_in:96,sheetW_in:48,
    cellFamily:['S-001'],supportedOps:['CROSSCUT','RIP','ROUTE_PROFILE']});
  if (edition === select.edition) offerings.push(...selectOfferings());
  else if (edition !== 'base') throw Error('Unknown manufacturing edition');
  return {store:'STORE-1',clock:'2026-12-21',scenarioOnly:true,offerings};
}

export const select = JSON.parse(readFileSync(new URL('../09-inventory/select.json', import.meta.url)));
function selectOfferings() {
  const row = item => {
    if (select.basis !== 'MODELED' || !Number.isSafeInteger(item.cents) || item.cents <= 0 ||
        !Number.isSafeInteger(item.onHand) || item.onHand < 0 || typeof item.offered !== 'boolean')
      throw Error('Invalid select edition');
    return { storeSku: item.storeSku, offered: item.offered, onHand: item.onHand, allocated: 0,
      sellingPrice: item.cents / 100, priceBasis: select.basis, restriction: item.reason ?? null };
  };
  return [...select.boards.map(item => ({
    ...row(item), description: item.species + ' select 1x8 x 10 ft', form: 'board',
    species: item.species, grade: 'select', nominalW: 8, nominalT: 1, actualT: 0.75,
    actualW: 7.25, stockL_in: 120, cellFamily: ['D-001'],
    supportedOps: ['CROSSCUT','SPOT_ON_LOCATION','MILL_LONGITUDINAL_PROFILE'],
  })), { ...row(select.pack), form: 'hardware', cellFamily: [], supportedOps: [], uom: 'kit', description: 'Alcove hardware pack — pins + screws',
    satisfiesRequirementIds: [select.pack.requirementId] }];
}
