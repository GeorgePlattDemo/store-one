// Opt-in local bridge. This imports the System request producer, never its pinned Store Zero interpreter.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {client} from './client.mjs';
export async function fromSystem(checkout){
  const {emptyRecord,openRecipe,setInput,saveRevision,beginInquiry}=
    await import(pathToFileURL(resolve(checkout,'src/system/session.ts')));
  let {record,projectId}=openRecipe(emptyRecord(),'project-1');
  for(const [key,value] of Object.entries({species:'spf',partLengthIn:16,sawAngleDeg:30})){
    record=setInput(record,projectId,key,value);
    if(record.error)throw Error(record.error);
  }
  const saved=saveRevision(record,projectId);
  if(saved.error)throw Error(saved.error);
  const inquiry=beginInquiry(saved.record,projectId);
  if(!inquiry.ok)throw Error(inquiry.code);
  return JSON.parse(inquiry.attempt.sentBody);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {SYSTEM_ROOT,YARD_URL,YARD_NODE,YARD_TOKEN,YARD_RELEASE}=process.env;
  if(!SYSTEM_ROOT||!YARD_TOKEN||!YARD_NODE||!YARD_RELEASE||!YARD_URL)throw Error('Missing local bridge settings');
  const call=client(YARD_URL,YARD_NODE,YARD_TOKEN,YARD_RELEASE);
  await call('/health');
  const input={inquiry:await fromSystem(SYSTEM_ROOT),project:randomUUID(),revision:1,
    services:['B01','E01','E07','B08'],method:'pickup'};
  const j=await call('/v1/requests',{action:'quote',key:randomUUID(),input});
  console.log(JSON.stringify({id:j.id,state:j.state,manufacturing:j.answer.Q,totalCents:j.total,issues:j.issues}));
}
