import assert from 'node:assert/strict';
import test from 'node:test';
import { PortalDemoRepository as repo } from '../src/lib/portal/demo-repository.ts';
function withStorage(fn){
 const previousWindow=Object.getOwnPropertyDescriptor(globalThis,'window');
 const previousStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 const values=new Map(),events=new EventTarget();
 const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
 Object.defineProperty(globalThis,'window',{configurable:true,value:{localStorage:storage,dispatchEvent:events.dispatchEvent.bind(events)}});
 try{repo.resetToSeedData();fn();}finally{
  if(previousWindow)Object.defineProperty(globalThis,'window',previousWindow);else delete globalThis.window;
  if(previousStorage)Object.defineProperty(globalThis,'localStorage',previousStorage);else delete globalThis.localStorage;
 }
}
function needsChanges(org='org-liuzu-tea'){
 const activity={...repo.getActivities()[0],id:'resubmit-fixture-'+org,organizationId:org};
 const submission=repo.createSubmission({entityType:'activity',entity:activity,organizationId:org,organizationName:'Fictional demo organization',submittedBy:'Demo partner'});
 repo.reviewSubmission({submissionId:submission.id,action:'request_changes',reviewerName:'Demo reviewer',reviewerRole:'studio',note:'Please clarify the sample description'});
 return repo.getSubmissionById(submission.id);
}
const input=previous=>({submissionId:previous.id,organizationId:previous.organizationId,actorName:'Demo partner',actorRole:'partner',title:'Edited demonstration',summary:'Explicit fictional sample'});
test('a changes-requested partner submission returns to pending review and persists once without mutating prior state',()=>withStorage(()=>{
 const previous=needsChanges(),historyLength=previous.history.length;
 const next=repo.resubmitSubmission(input(previous));
 assert.equal(previous.status,'changes_requested');assert.equal(previous.history.length,historyLength);
 assert.equal(next.id,previous.id);assert.equal(next.status,'pending_review');assert.equal(next.history.length,historyLength+1);assert.equal(next.history.at(-1).action,'resubmit');
 assert.equal(repo.getSubmissionById(next.id).status,'pending_review');assert.equal(repo.getActivityById(previous.entityId).name,'Edited demonstration');assert.equal(repo.getActivityById(previous.entityId).status,'pending_review');
}));
test('demo resubmission rejects a different organization, wrong role and invalid transition before changing records',()=>withStorage(()=>{
 const previous=needsChanges();
 assert.throws(()=>repo.resubmitSubmission({...input(previous),organizationId:'another-demo-org'}));
 assert.throws(()=>repo.resubmitSubmission({...input(previous),actorRole:'studio'}));
 assert.equal(repo.getSubmissionById(previous.id).status,'changes_requested');
 repo.resubmitSubmission(input(previous));assert.throws(()=>repo.resubmitSubmission(input(previous)));
}));

test('two independent organizations retain separate review histories',()=>withStorage(()=>{
 const first=needsChanges(), second=needsChanges('org-synthetic-b');
 const original=JSON.stringify(second);
 repo.resubmitSubmission(input(first));
 assert.equal(JSON.stringify(repo.getSubmissionById(second.id)),original);
 const result=repo.resubmitSubmission({...input(second),title:'Second demo'});
 assert.equal(result.history.length,second.history.length+1);
 assert.notEqual(result.id,first.id);
 assert.equal(repo.getSubmissionById(first.id).organizationId,first.organizationId);
}));

test('each return keeps an independent copy of the prior draft and the matching review note',()=>withStorage(()=>{
 const original=needsChanges();
 const prior=structuredClone(original.snapshot);
 const first=repo.resubmitSubmission(input(original));
 original.snapshot.images.push("changed-after-resubmission");
 const returned=repo.reviewSubmission({
  submissionId:first.id, action:'request_changes', reviewerName:'Demo reviewer',
  reviewerRole:'studio', note:'Please specify the number of places'
 });
 const final=repo.resubmitSubmission({...input(returned),summary:'12 demo places'});
 const viewer={role:'partner',organizationId:original.organizationId};
 const revisions=repo.getRevisions(repo.getSubmissionById(final.id),viewer);
 assert.equal(revisions.length,2);
 assert.deepEqual(revisions[0].revision.before,prior);
 assert.equal(revisions[0].revision.reviewNote,'Please clarify the sample description');
 assert.equal(revisions[0].revision.after.summary,'Explicit fictional sample');
 assert.equal(revisions[1].revision.reviewNote,'Please specify the number of places');
 assert.equal(revisions[1].revision.before.summary,'Explicit fictional sample');
 assert.equal(revisions[1].revision.after.summary,'12 demo places');
 assert.equal(repo.getRevisions(final,{role:'studio'}).length,2);
 assert.deepEqual(repo.getRevisions(final,{role:'visitor'}),[]);
 assert.deepEqual(repo.getRevisions(final,{role:'partner',organizationId:'another'}),[]);
 const old=structuredClone(final);
 delete old.history.at(-1).revision;
 assert.equal(repo.getRevisions(old,viewer).at(-1).revision,undefined);
 const mismatched=structuredClone(first);
 mismatched.history.at(-1).revision.organizationId='another';
 assert.deepEqual(repo.getRevisions(mismatched,viewer),[]);
}));

test('a place resubmission retains the original place in its own organization',()=>withStorage(()=>{
 const org='org-liuzu-tea';
 const entity={...repo.getPlaces()[0],id:'place-demo',organizationId:org};
 const sub=repo.createSubmission({entityType:'place',entity,organizationId:org,organizationName:'Demo',submittedBy:'Demo'});
 const previous=repo.reviewSubmission({submissionId:sub.id,action:'request_changes',reviewerName:'Reviewer',reviewerRole:'studio',note:'Correct title'});
 const next=repo.resubmitSubmission(input(previous));
 const before=repo.getRevisions(next,{role:'partner',organizationId:org})[0].revision.before;
 assert.equal(before.id,entity.id);
 assert.equal(before.name,entity.name);
 assert.equal(repo.getPlaceById(entity.id).name,'Edited demonstration');
}));

test('a failed local entity save preserves the draft and review history for retry',()=>withStorage(()=>{
 const previous=needsChanges();
 const write=localStorage.setItem;
 localStorage.setItem=(key,value)=>{
  if(key.includes(':activities:'))throw new Error('Quota');
  write(key,value);
 };
 assert.throws(()=>repo.resubmitSubmission(input(previous)),/Quota/);
 assert.equal(JSON.parse(localStorage.getItem('yunmap-portal:submissions:v1')).find(s=>s.id===previous.id).status,'changes_requested');
 assert.equal(repo.getSubmissionById(previous.id).history.length,previous.history.length);
 assert.equal(repo.getActivityById(previous.entityId).status,'changes_requested');
 localStorage.setItem=write;
 assert.equal(repo.resubmitSubmission(input(previous)).status,'pending_review');
}));
