import {message} from '../32-notifications/outbox.mjs';
export function append(db,j,role,action){
  const e={id:j.id,at:new Date().toISOString(),role,action,state:j.state,version:j.version};
  if(j.serviceReservation)e.serviceReservation=j.serviceReservation;
  db.run('INSERT INTO events(job,data) VALUES(?,?)',j.id,JSON.stringify({...e,notification:message(e)}));
}

