export function message(event){
  const channel=({INCOMING:'purchasing',RESERVED:'shop',WORKING:'shop',CHECK:'quality',REWORK:'shop',READY:'dispatch',IN_TRANSIT:'dispatch',CLOSED:'counter'})[event.state]??'counter';
  return {channel,text:[event.id,event.state,event.action].join(' · '),destination:'LOCAL_ONLY'};
}
