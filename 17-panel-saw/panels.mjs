// All coordinates refer to the uncut parent. A pass is one uninterrupted saw travel.
export function planPanels(pkg, e, apertures, need) {
  const saw = e.panelSaw, half = saw.kerfIn / 2, parent = pkg.sheet;
  const lines = pkg.features.filter(f => ['CROSSCUT','RIP'].includes(f.kind)).map(f => {
    const vertical = f.kind === 'CROSSCUT';
    const datum = vertical ? f.fromEnd : f.fromEdge;
    const length = vertical ? parent.lengthIn : parent.widthIn;
    need(Number.isFinite(f.distanceIn) && (vertical ? ['LEFT','RIGHT'] : ['BOTTOM','TOP']).includes(datum),
      'PANEL_CUT_DATUM_REQUIRED', f.featureId);
    need(f.distanceIn > 0 && f.distanceIn < length, 'PANEL_CUT_OUTSIDE_SHEET', f.featureId);
    need(f.distanceBasis === 'FINISHED_EDGE' || f.distanceBasis === 'KERF_CENTER',
      'PANEL_DISTANCE_BASIS_REQUIRED', f.featureId, 'UNRESOLVED');
    need(f.toleranceIn !== undefined, 'PANEL_TOLERANCE_REQUIRED', f.featureId, 'UNRESOLVED');
    const tier = saw.tiers.find(t => t.toleranceIn === f.toleranceIn);
    need(tier && Number.isSafeInteger(tier.cents) && tier.cents >= 0, 'PANEL_TOLERANCE_NOT_OFFERED', f.featureId);
    const reverse = datum === 'RIGHT' || datum === 'TOP';
    const distance = f.distanceIn + (f.distanceBasis === 'FINISHED_EDGE' ? half : 0);
    const at = reverse ? length - distance : distance;
    const clear = saw.clearanceIn + tier.toleranceIn + half + e.router.profileTargetIn;
    for (const a of apertures) {
      const {x0,x1,y0,y1} = a.box;
      need(vertical ? at < x0-clear || at > x1+clear : at < y0-clear || at > y1+clear,
        'PANEL_CUT_INTERSECTS_ROUTED_FEATURE', f.featureId);
    }
    return { ...f, datum, at, fixedPrice:tier.cents/100, tier:tier.id,
      nearFinishedEdgeIn:reverse ? at+half : at-half };
  });
  const x = lines.filter(c => c.kind==='CROSSCUT').sort((a,b)=>a.at-b.at);
  const y = lines.filter(c => c.kind==='RIP').sort((a,b)=>a.at-b.at);
  const sequence = parent.panelSequence;
  if (x.length && y.length) {
    need(['CROSSCUT_FIRST','RIP_FIRST'].includes(sequence),
      'ORTHOGONAL_PANEL_STAGING_NOT_DEFINED',pkg.packageId,'UNRESOLVED');
  } else need(sequence===undefined,'PANEL_SEQUENCE_NOT_APPLICABLE',pkg.packageId);
  function intervals(axis,limit) {
    return Array.from({length:axis.length+1},(_,i)=>{
      const left=axis[i-1], right=axis[i];
      const lo=left ? left.at+half : 0, hi=right ? right.at-half : limit;
      const error=(left?.toleranceIn??0)+(right?.toleranceIn??0);
      need(hi-lo-error>=saw.minPieceIn,'PANEL_PIECE_BELOW_MINIMUM',pkg.packageId);
      return {lo,hi,error};
    });
  }
  const xs=intervals(x,parent.lengthIn), ys=intervals(y,parent.widthIn);
  const cuts=[], pieces=[];
  function passes(axis, spans, stage) {
    for (const [index,span] of spans.entries()) for(const c of axis) {
      cuts.push({...c, stage, strip:index+1, startIn:span.lo, endIn:span.hi, lengthIn:span.hi-span.lo});
    }
  }
  // First split the parent into strips. Re-reference each strip without stacking.
  if(sequence==='RIP_FIRST' || !x.length) {
    passes(y,[{lo:0,hi:parent.lengthIn}],1);
    passes(x,ys,2);
  } else {
    passes(x,[{lo:0,hi:parent.widthIn}],1);
    passes(y,xs,2);
  }
  for(const a of xs) for(const b of ys) {
    const box={x0:a.lo,x1:a.hi,y0:b.lo,y1:b.hi};
    const carries=apertures.filter(({box:r})=>r.x0>=a.lo && r.x1<=a.hi && r.y0>=b.lo && r.y1<=b.hi).map(r=>r.featureId);
    pieces.push({pieceId:pkg.packageId+':PANEL-'+(pieces.length+1),kind:carries.length?'FRAME':'PANEL',
      nominalLengthIn:a.hi-a.lo,nominalWidthIn:b.hi-b.lo,box,carries,
      // A null means that dimension is inherited from unverified parent stock.
      cutContributionIn:{length:a.error||null,width:b.error||null},
      disposition:'RETURN_ALL_PIECES',resultClass:'MODELED_NOT_INSPECTED'});
  }
  return {cuts,pieces};
}
