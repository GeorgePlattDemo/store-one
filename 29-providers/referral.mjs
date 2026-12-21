import {check} from '../22-data-model/domain.mjs';
export function referral(j,consent){
  check(j.kind==='job'&&consent===true&&!j.referral&&j.state==='QUOTED','CONSENT_OR_SCOPE_REQUIRED');
  j.referral={recipient:'Simulated independent assembler',state:'PENDING',consent:true,
    shared:{job:j.id,revision:j.definition,task:'assembly inquiry only',parts:j.partCount}};
}
export function reply(j,choice){
  check(j.referral?.state==='PENDING'&&['ACCEPTED_FOR_REVIEW','DECLINED'].includes(choice)&&j.state==='QUOTED','INVALID_RESPONSE');
  j.referral.state=choice;
}
