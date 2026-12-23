import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createModel,evaluateDefinition} from './core.mjs';
import {catalog} from './catalog.mjs';
import {reconcile} from '../19-manufacturing-economics/reconcile.mjs';
import {inspectionPlan} from '../18-accuracy-and-inspection/inspect.mjs';

export function estimate({manifest,...request}, edition) {
  const stock=catalog(edition), model=createModel();
  const answer=evaluateDefinition(stock,request,manifest,model);
  return {supplier:stock.store,catalogClock:stock.clock,scenarioOnly:true,answer,
    audit:answer.complete?reconcile(answer,model):null,inspection:inspectionPlan(answer)};
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const files=process.argv.slice(2);
  for(const file of files.length?files:['15-dimensional-machine/brace.json','16-sheet-machine/playhouse.json','17-panel-saw/grid.json']) {
    const record=estimate(JSON.parse(readFileSync(file,'utf8')));
    const {status,totals,reasonCodes,physicalRelease}=record.answer;
    console.log(JSON.stringify(files.length?record:{file,status,totals,reasonCodes,physicalRelease,inspection:record.inspection},null,2));
  }
}
