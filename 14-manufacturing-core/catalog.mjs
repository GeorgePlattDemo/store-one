// Pinned local, simulated manufacturing subset of the section 09 edition.
// Row attributes, the comparison sheet and the select shape live in
// 09-inventory/offering-attributes.json. This file checks the stock rows and applies them.
import {readFileSync} from 'node:fs';
const file = new URL('../09-inventory/stock.csv', import.meta.url);
const rules = JSON.parse(readFileSync(new URL('../09-inventory/offering-attributes.json', import.meta.url)));
const boardSku = new RegExp(rules.boardSku);
export const select = JSON.parse(readFileSync(new URL('../09-inventory/select.json', import.meta.url)));

export function catalog(edition = 'base') {
  const [header,...lines]=readFileSync(file,'utf8').trim().split(/\r?\n/);
  if(header!=='sku,description,purchase_size,unit,USD_cents,source,on_hand,reserved,unavailable,incoming,lot_origin,worksheet')
    throw Error('STOCK_SCHEMA_CHANGED');
  const offerings=[];
  for(const line of lines) {
    const [sku,description,size,unit,cents,,count,held,unavailable]=line.split(',');
    const board=boardSku.exec(sku);
    if(!board && !rules.sheetSkus.includes(sku)) continue;
    if(line.includes('"') || line.split(',').length!==12 || ![cents,count,held,unavailable].every(x=>/^\d+$/.test(x))
       || +cents<=0 || unit!==(board?'piece':'sheet')) throw Error('REVIEW_STOCK_ROW '+sku);
    const w=board && Number(board[1]);
    const expected=board
      ? rules.boardSize.replace('{width}', String(w)).replace('{feet}', board[2])
      : rules.sheetSize;
    if(size!==expected) throw Error('REVIEW_SIZE '+sku);
    const shape=board?rules.board:rules.sheet;
    offerings.push({storeSku:sku,description,offered:true,sellingPrice:Number(cents)/100,onHand:Number(count),
      allocated:Number(held)+Number(unavailable),priceBasis:'S1_SECTION_09_'+unit,
      ...(board?{form:shape.form,species:shape.species,grade:shape.grade,nominalW:w,nominalT:shape.nominalT,actualT:shape.actualT,
        actualW:w+shape.widthDressedOffset,stockL_in:Number(board[2])*12,cellFamily:shape.cellFamily,
        supportedOps:shape.supportedOps}:
        {form:shape.form,species:shape.speciesBySku[sku].species,grade:shape.speciesBySku[sku].grade,
        actualT:shape.actualT,sheetL_in:shape.sheetL_in,sheetW_in:shape.sheetW_in,cellFamily:shape.cellFamily,
        supportedOps:shape.supportedOps})});
  }
  offerings.push({...rules.comparisonSheet});
  if (edition === select.edition) offerings.push(...selectOfferings());
  else if (edition !== 'base') throw Error('Unknown manufacturing edition');
  return {store:rules.store,clock:rules.clock,scenarioOnly:rules.scenarioOnly,offerings};
}

function selectOfferings() {
  const shape = rules.selectBoard;
  const pack = rules.selectPack;
  const row = item => {
    if (select.basis !== 'MODELED' || !Number.isSafeInteger(item.cents) || item.cents <= 0 ||
        !Number.isSafeInteger(item.onHand) || item.onHand < 0 || typeof item.offered !== 'boolean')
      throw Error('Invalid select edition');
    return { storeSku: item.storeSku, offered: item.offered, onHand: item.onHand, allocated: 0,
      sellingPrice: item.cents / 100, priceBasis: select.basis, restriction: item.reason ?? null };
  };
  return [...select.boards.map(item => ({
    ...row(item), description: shape.description.replace('{species}', item.species), form: shape.form,
    species: item.species, grade: shape.grade, nominalW: shape.nominalW, nominalT: shape.nominalT, actualT: shape.actualT,
    actualW: shape.actualW, stockL_in: shape.stockL_in, cellFamily: shape.cellFamily,
    supportedOps: shape.supportedOps,
  })), { ...row(select.pack), form: pack.form, cellFamily: pack.cellFamily, supportedOps: pack.supportedOps,
    uom: pack.uom, description: pack.description, satisfiesRequirementIds: [select.pack.requirementId] }];
}
