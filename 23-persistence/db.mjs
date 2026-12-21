import {DatabaseSync} from 'node:sqlite';
import {check} from '../22-data-model/domain.mjs';
export function database(file,profile,initial){
  const db=new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY, profile TEXT, data TEXT);
    CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, state TEXT, data TEXT, updated INTEGER);
    CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY, job TEXT, data TEXT);
    CREATE INDEX IF NOT EXISTS by_job ON events(job,seq);
    CREATE TABLE IF NOT EXISTS retries(id TEXT PRIMARY KEY,digest TEXT,result TEXT);
    CREATE TABLE IF NOT EXISTS revisions(id TEXT PRIMARY KEY, seq INTEGER, digest TEXT, job TEXT);`);
  db.prepare("INSERT OR IGNORE INTO settings VALUES(1,?,?)").run(JSON.stringify(profile),JSON.stringify(initial));
  check(db.prepare("SELECT profile FROM settings").get().profile===JSON.stringify(profile),'LOCATION_OR_CONFIG_MISMATCH');
  const get=(sql,...args)=>db.prepare(sql).get(...args);
  const run=(sql,...args)=>db.prepare(sql).run(...args);
  const list=(sql,...args)=>db.prepare(sql).all(...args).map(x=>JSON.parse(x.data));
  return {db,get,run,list,
    settings:()=>JSON.parse(get('SELECT data FROM settings').data),
    job:id=>{const row=get('SELECT data FROM jobs WHERE id=?',id);check(row,'UNKNOWN_JOB',404);return JSON.parse(row.data)},
    save:j=>run('INSERT OR REPLACE INTO jobs VALUES(?,?,?,?)',j.id,j.state,JSON.stringify(j),Date.now()),
    update:s=>run('UPDATE settings SET data=? WHERE id=1',JSON.stringify(s)),
    transaction(fn){
      db.exec('BEGIN IMMEDIATE');
      try{const result=fn();db.exec('COMMIT');return result}
      catch(e){db.exec('ROLLBACK');throw e}
    }};
}
