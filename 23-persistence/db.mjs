import {DatabaseSync} from 'node:sqlite';
import {check,integer} from '../22-data-model/domain.mjs';
import {participationLevels} from '../24-permissions/access.mjs';
import {defaultServiceCapacity} from './capacity.mjs';

function ensureCapacity(s){
  if(!s.serviceCapacity||typeof s.serviceCapacity!=='object')s.serviceCapacity=defaultServiceCapacity();
  return s;
}

export function database(file,profile,initial){
  const db=new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY, profile TEXT, data TEXT);
    CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, state TEXT, data TEXT, updated INTEGER);
    CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY, job TEXT, data TEXT);
    CREATE INDEX IF NOT EXISTS by_job ON events(job,seq);
    CREATE TABLE IF NOT EXISTS offers(id TEXT PRIMARY KEY, actor TEXT NOT NULL, data TEXT NOT NULL, receipt TEXT);
    CREATE TABLE IF NOT EXISTS retries(id TEXT PRIMARY KEY,digest TEXT,result TEXT);
    CREATE TABLE IF NOT EXISTS revisions(id TEXT PRIMARY KEY, seq INTEGER, digest TEXT, job TEXT);`);
  db.prepare("INSERT OR IGNORE INTO settings VALUES(1,?,?)").run(JSON.stringify(profile),JSON.stringify(initial));
  check(db.prepare("SELECT profile FROM settings").get().profile===JSON.stringify(profile),'LOCATION_OR_CONFIG_MISMATCH');
  const get=(sql,...args)=>db.prepare(sql).get(...args);
  const run=(sql,...args)=>db.prepare(sql).run(...args);
  const list=(sql,...args)=>db.prepare(sql).all(...args).map(x=>JSON.parse(x.data));
  const api={db,get,run,list,
    settings(){
      const s=ensureCapacity(JSON.parse(get('SELECT data FROM settings').data));
      if(!JSON.parse(get('SELECT data FROM settings').data).serviceCapacity)
        run('UPDATE settings SET data=? WHERE id=1',JSON.stringify(s));
      return s;
    },
    job:id=>{const row=get('SELECT data FROM jobs WHERE id=?',id);check(row,'UNKNOWN_JOB',404);return JSON.parse(row.data)},
    save:j=>run('INSERT OR REPLACE INTO jobs VALUES(?,?,?,?)',j.id,j.state,JSON.stringify(j),Date.now()),
    update:s=>run('UPDATE settings SET data=? WHERE id=1',JSON.stringify(s)),
    participation(){return api.settings().participationLevel||'FULL_CELL'},
    setParticipation(level){
      check(participationLevels.includes(level),'INVALID_PROFILE');
      const s=api.settings();
      s.participationLevel=level;
      s.version=(s.version||1)+1;
      api.update(s);
      return s;
    },
    setOnHand(sku,onHand,now=Date.now()){
      const s=api.settings();
      const row=s.rows.find(r=>r.storeSku===sku);
      check(row,'UNKNOWN_SKU',404);
      check(integer(onHand)&&onHand>=row.allocated,'INVALID_QUANTITY');
      row.onHand=onHand;
      row.countAt=now;
      s.version=(s.version||1)+1;
      api.update(s);
      return row;
    },
    setServiceCapacity(providerId,serviceId,remaining){
      check(typeof providerId==='string'&&/^[a-z0-9-]{1,40}$/.test(providerId),'SERVICE_UNKNOWN');
      check(typeof serviceId==='string'&&/^[A-Z0-9_]{1,40}$/.test(serviceId),'SERVICE_UNKNOWN');
      check(integer(remaining),'INVALID_QUANTITY');
      const s=api.settings();
      const slot=s.serviceCapacity?.[providerId]?.[serviceId];
      check(slot,'SERVICE_UNKNOWN',404);
      slot.remaining=remaining;
      if(slot.remaining>slot.capacity)slot.capacity=slot.remaining;
      s.version=(s.version||1)+1;
      api.update(s);
      return {providerId,serviceId,...slot,version:s.version};
    },
    transaction(fn){
      if (db.isTransaction) return fn(); // Join the atomic offer decision.
      db.exec('BEGIN IMMEDIATE');
      try{const result=fn();db.exec('COMMIT');return result}
      catch(e){db.exec('ROLLBACK');throw e}
    }};
  return api;
}
