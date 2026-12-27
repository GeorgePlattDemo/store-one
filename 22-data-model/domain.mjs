import {readFileSync} from 'node:fs';
export const read=url=> JSON.parse(readFileSync(new URL(url,import.meta.url),'utf8'));
export function check(ok,code,status=422){
  if(!ok)throw Object.assign(Error(code),{status});
}
export const integer=(n,max=1e7)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export const exact=(v,keys)=>check(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.includes(k)),'UNDECLARED_FIELD');
export const protocol='STB-YARD-LOCAL-1';
export const scenarios={
  brace:read('../38-integration/system-brace.json'),
  playhouse:read('../16-sheet-machine/playhouse.json'),
  grid:read('../17-panel-saw/grid.json')
};
export const modes=['B01','E01','E07','B08'];
export function configuration(c){
  exact(c,['location','name','stock','origin','laborMinutes','deliveryCents','courierEnabled','minutesValid','inventoryHours','woodService','publication']);
  check(/^[A-Z][A-Z0-9-]{1,30}$/.test(c.location)&&typeof c.name==='string'&&typeof c.origin==='string'&&
    ['section09','empty'].includes(c.stock)&&integer(c.laborMinutes,1440)&&integer(c.deliveryCents)&&
    typeof c.courierEnabled==='boolean'&&integer(c.minutesValid,1440)&&c.minutesValid>0&&integer(c.inventoryHours,720)&&c.inventoryHours>0&&
    (c.woodService===undefined||['base','select','cut-only'].includes(c.woodService)),'INVALID_PROFILE');
  return c;
}
