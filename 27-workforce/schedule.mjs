export function workload(lines,freeSeconds){
  const tasks=lines.filter(l=>l.status==='AVAILABLE').map(l=>({
    id:l.id,role:['E07','A01'].includes(l.id)?'counter':'shop',seconds:l.seconds,cost:l.laborCents
  }));
  const seconds=tasks.reduce((n,x)=>n+x.seconds,0);
  return {tasks,seconds,cost:tasks.reduce((n,x)=>n+x.cost,0),available:seconds<=freeSeconds};
}
