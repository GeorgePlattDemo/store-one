// Offline dimensional comparison only. No production authority.
export function compare(nominalIn,toleranceIn,observedIn,uncertaintyIn) {
  if(![nominalIn,toleranceIn,observedIn,uncertaintyIn].every(Number.isFinite) ||
    nominalIn<=0 || toleranceIn<=0 || observedIn<0 || uncertaintyIn<0) throw Error('MEASUREMENT_INPUT_REQUIRED');
  const error=Math.abs(observedIn-nominalIn);
  return {nominalIn,toleranceIn,observedIn,uncertaintyIn,
    status:error+uncertaintyIn<=toleranceIn?'WITHIN_MODEL':
      error-uncertaintyIn>toleranceIn?'OUTSIDE_MODEL':'REVIEW',physicalRelease:false};
}
export function inspectionPlan(result) {
  if(!result.complete) return [];
  return result.operations.filter(x=>x.kind==='PANEL_SAW_CUT').map(x=>({
    subject:x.subject,stage:x.stage,strip:x.strip,datum:x.datum,
    finishedEdgeDistanceIn:x.requestedDistanceIn-(x.distanceBasis==='KERF_CENTER'?Math.abs(x.positionIn-x.nearFinishedEdgeIn):0),
    toleranceIn:x.toleranceIn,status:'NOT_INSPECTED',checks:['confirm original datum','both ends and midpoint','square','edge condition']
  }));
}
