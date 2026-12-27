import { catalog } from '../14-manufacturing-core/catalog.mjs';
import { check, integer, exact, modes } from '../22-data-model/domain.mjs';
import { participationLevels } from '../24-permissions/access.mjs';
import { defaultServiceCapacity } from '../23-persistence/capacity.mjs';
import { readFileSync } from 'node:fs';
const defaultTerms = JSON.parse(readFileSync(new URL('./default-terms.json', import.meta.url)));
export function initial(c, now) {
  const rows = catalog().offerings;
  if (c.stock === 'empty') for (const r of rows) { r.onHand = 0; r.allocated = 0; }
  const settings = {
    version: 1, rows, stockAt: now, seconds: c.laborMinutes * 60, deliveryCents: c.deliveryCents, courier: c.courierEnabled,
    participationLevel: 'FULL_CELL', serviceCapacity: defaultServiceCapacity(),
    terms: { ...defaultTerms }, prior: null,
  };
  return c.publication ? publication(settings, c.publication) : settings;
}
export function publication(s, changes) {
  exact(changes, ['stock', 'terms', 'courier', 'deliveryCents', 'restore', 'participationLevel', 'liveStock', 'serviceCapacity']);
  check(Object.keys(changes).length, 'EMPTY_UPDATE');
  const current = {
    terms: s.terms, courier: s.courier, deliveryCents: s.deliveryCents,
    participationLevel: s.participationLevel || 'FULL_CELL',
  };
  if (changes.restore) {
    check(changes.restore === true && s.prior && Object.keys(changes).length === 1, 'NO_PREVIOUS_TERMS');
    Object.assign(s, s.prior);
  }
  if ('terms' in changes) {
    exact(changes.terms, modes);
    for (const [id, mode] of Object.entries(changes.terms))
      check(['included', 'off', ...(id === 'B08' ? [] : ['priced'])].includes(mode), 'UNKNOWN_SERVICE_POLICY');
    s.terms = { ...s.terms, ...changes.terms };
  }
  if ('courier' in changes) { check(typeof changes.courier === 'boolean', 'BAD_COURIER'); s.courier = changes.courier; }
  if ('deliveryCents' in changes) { check(integer(changes.deliveryCents), 'INVALID_FEE'); s.deliveryCents = changes.deliveryCents; }
  if ('participationLevel' in changes) {
    check(participationLevels.includes(changes.participationLevel), 'INVALID_PROFILE');
    s.participationLevel = changes.participationLevel;
  }
  if ('liveStock' in changes) {
    const live = changes.liveStock;
    exact(live, ['sku', 'onHand']);
    const row = s.rows.find((o) => o.storeSku === live.sku);
    check(row && integer(live.onHand) && live.onHand >= row.allocated, 'INVALID_STOCK_ROW_2');
    row.onHand = live.onHand;
    row.countAt = Date.now();
  }
  if ('serviceCapacity' in changes) {
    const cap = changes.serviceCapacity;
    exact(cap, ['providerId', 'serviceId', 'remaining']);
    check(typeof cap.providerId === 'string' && /^[a-z0-9-]{1,40}$/.test(cap.providerId), 'SERVICE_UNKNOWN');
    check(typeof cap.serviceId === 'string' && /^[A-Z0-9_]{1,40}$/.test(cap.serviceId), 'SERVICE_UNKNOWN');
    check(integer(cap.remaining), 'INVALID_QUANTITY');
    if (!s.serviceCapacity) s.serviceCapacity = defaultServiceCapacity();
    const slot = s.serviceCapacity[cap.providerId]?.[cap.serviceId];
    check(slot, 'SERVICE_UNKNOWN');
    slot.remaining = cap.remaining;
    if (slot.remaining > slot.capacity) slot.capacity = slot.remaining;
  }
  if ('stock' in changes) {
    check(typeof changes.stock === 'string', 'CSV_REQUIRED');
    const [header, ...lines] = changes.stock.trim().split(/\r?\n/);
    check(header === 'sku,on_hand,price_cents' && lines.length, 'CSV_HEADER');
    const ids = new Set();
    lines.forEach((l, i) => {
      const [sku, q, p] = l.split(','), r = s.rows.find((o) => o.storeSku === sku);
      check(/^[A-Z0-9-]+,\d+,\d+$/.test(l) && r && !ids.has(sku) && integer(+q) && integer(+p) && +p > 0 && +q >= r.allocated, 'INVALID_STOCK_ROW_' + (i + 2));
      ids.add(sku); r.onHand = +q; r.sellingPrice = +p / 100; r.priceBasis = 'LOCAL_SIMULATED_IMPORT'; r.countAt = Date.now();
    });
  }
  if (Object.keys(changes).some((k) => k !== 'stock' && k !== 'liveStock' && k !== 'serviceCapacity')) s.prior = current;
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

export function applyServiceSlots(s, providerId, services, direction) {
  if (!s.serviceCapacity) s.serviceCapacity = defaultServiceCapacity();
  const bucket = s.serviceCapacity[providerId];
  check(bucket, 'SERVICE_UNKNOWN', 409);
  const remaining = {};
  for (const id of services) {
    const slot = bucket[id];
    check(slot, 'SERVICE_UNKNOWN', 409);
    if (direction === 1) check(slot.remaining >= 1, 'STOCK_UNAVAILABLE', 409);
    if (direction === -1) check(slot.remaining < slot.capacity, 'INVALID_ALLOCATION', 409);
    slot.remaining -= direction;
    remaining[id] = slot.remaining;
  }
  return remaining;
}
