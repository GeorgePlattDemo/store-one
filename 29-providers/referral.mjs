import {check} from '../22-data-model/domain.mjs';
import {ServiceProviderAdapter, evaluateServiceJob} from '../20-runtime/adapters/service-provider-adapter.mjs';

export function referral(j, consent, providerId){
  check(j.kind==='job'&&consent===true&&!j.referral&&j.state==='QUOTED','CONSENT_OR_SCOPE_REQUIRED');
  const id=providerId||j.input?.referral?.providerId||'triad-assembly';
  const services=j.input?.referral?.services||['ASSEMBLY'];
  const adapter=new ServiceProviderAdapter();
  const provider=adapter.provider(id);
  check(provider,'SERVICE_UNKNOWN');
  const offer=evaluateServiceJob(id, services, {jobId:j.id, revisionId:'r'+j.revision, qty:1}, adapter);
  check(offer.status==='SUPPORTABLE','SERVICE_UNSUPPORTED');
  j.referral={
    recipient:provider.displayName,
    providerId:provider.providerId,
    state:'PENDING',
    consent:true,
    shared:{
      job:j.id,
      revision:j.definition,
      task:offer.notes.find(n=>n.startsWith('service='))||'assembly inquiry only',
      parts:j.partCount,
      answer:{status:offer.status, totalUsd:offer.totalUsd, lines:offer.lines, catalogHash:offer.catalogHash},
    },
  };
}
export function reply(j, choice){
  check(j.referral?.state==='PENDING'&&['ACCEPTED_FOR_REVIEW','DECLINED'].includes(choice)&&j.state==='QUOTED','INVALID_RESPONSE');
  j.referral.state=choice;
}
