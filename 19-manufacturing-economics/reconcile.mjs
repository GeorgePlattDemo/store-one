// Independently recompute the totals from stock selections and event classifications.
export function reconcile(answer,model) {
  if (!answer.complete || answer.physicalRelease!==false) throw Error('COMPLETE_VIRTUAL_RESULT_REQUIRED');
  let fixed=0, seconds=0, fixedSeconds=0, cuts=0;
  const cents=v=>Math.round(v*100);
  const stock=answer.selectedStock.reduce((sum,s)=>sum+s.qty*cents(s.unitPrice),0);
  for(const e of answer.operations) {
    if(e.billing==='HOURLY' && e.kind!=='PANEL_SAW_CUT') seconds+=e.seconds;
    else if(e.kind==='PANEL_SAW_CUT' && e.billing==='PER_CUT') {
      const rate=model.sheet.panelSaw.tiers.find(t=>t.toleranceIn===e.toleranceIn);
      if(!rate || rate.cents!==cents(e.fixedPrice)) throw Error('RATE_MISMATCH');
      fixed+=rate.cents; cuts++; fixedSeconds+=e.seconds;
    } else throw Error('BILLING_CLASS_MISMATCH');
  }
  const econ=model.economics;
  const hourly=Math.round(seconds*100*econ.annualCostPoolUsd/(3600*econ.productiveHours*(1-econ.targetGrossMargin)));
  const t=answer.totals;
  if(stock!==cents(t.material)+cents(t.hardware) || fixed!==cents(t.manual_cut_service) ||
    hourly!==cents(t.machine_service) || cuts!==t.manualCutCount ||
    Math.abs(answer.time.totalSeconds-seconds-fixedSeconds)>1e-7 ||
    stock+fixed+hourly!==cents(answer.Q) || answer.Q!==t.Q) throw Error('Q_MISMATCH');
  return {stockCents:stock,hourlyCents:hourly,sawCents:fixed,totalCents:stock+fixed+hourly};
}
