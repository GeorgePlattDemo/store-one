import {check} from '../22-data-model/domain.mjs';
export function evidence(j){
  check(j.kind==='job'&&j.answer?.complete&&j.answer.physicalRelease===false,'NO_VIRTUAL_EVIDENCE');
  return {id:j.id,physicalAuthority:false,measured:false,definition:j.definition,
    operations:j.answer.operations,model:j.answer.model,inspection:j.inspection,gaps:j.answer.physicalGaps};
}
