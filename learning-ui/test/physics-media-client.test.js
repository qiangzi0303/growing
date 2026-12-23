import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {lookupPhysics,loadPhysics,refreshPhysicsState} from '../src/physics-media-client.js';
import catalog from '../src/physics-media-catalog.json' with {type:'json'};

function fixture(t,flush){
 const calls=[];
 let active=true,unlocked=false;
 const context={studentId:'local',active:()=>active,flush,api:async(path,opts)=>{
  calls.push(path);
  const {unitId,nodeId}=JSON.parse(opts.body);
  return {lesson:{unitId,nodeId,id:nodeId,contentHash:catalog[nodeId].contentHash,state:{unlocked}}};
 },mediaFile:async path=>{calls.push(path);return new Blob(['concept']);}};
 const before=globalThis.window;
 globalThis.window={GrowingQuestionAttempts:{context:async()=>context}};
 t.after(()=>{if(before===undefined)delete globalThis.window;else globalThis.window=before;});
 return {calls,change:()=>{active=false;},unlock:()=>{unlocked=true;}};
}
test('physics concepts stay available when the course record service is down',async t=>{
 const f=fixture(t,async()=>{throw Error('offline');});
 for(const [nodeId,{unitId}] of Object.entries(catalog)){
  const r=await lookupPhysics({unitId,nodeId});
  await assert.rejects(refreshPhysicsState(r,()=>true),/offline/);
  assert.equal(await loadPhysics(r,'concept'),'concept');
  assert.equal(r.state.unlocked,false);
 }
 assert.equal(f.calls.length,2*Object.keys(catalog).length);
});
test('a delayed practice check does not block playback and can restore a server unlock',async t=>{
 const {promise,resolve}=Promise.withResolvers();
 const f=fixture(t,()=>promise);
 const r=await lookupPhysics({unitId:'physics-8a-04',nodeId:'phy-melting'});
 const update=refreshPhysicsState(r,()=>true);
 assert.equal(await loadPhysics(r,'concept'),'concept');
 assert.equal(f.calls.length,2);
 f.unlock();resolve();
 assert.equal((await update).state.unlocked,true);
});
test('late evidence cannot cross a lesson or account switch',async t=>{
 const f=fixture(t,async()=>{});
 const r=await lookupPhysics({unitId:'physics-8a-04',nodeId:'phy-melting'});
 let current=true;
 const update=refreshPhysicsState(r,()=>current);
 current=false;
 assert.equal(await update,undefined);
 f.change();
 assert.equal(await refreshPhysicsState(r,()=>true),undefined);
 await assert.rejects(loadPhysics(r,'concept'),/账号/);
 assert.equal(f.calls.length,1);
});

test('standalone preview only opens matching loopback concepts and checks package integrity',async t=>{
 const f=fixture(t),nodeId='phy-source';
 const {unitId,contentHash}=catalog[nodeId];
 const packageHash=createHash('sha256').update('concept').digest('hex');
 const entry={unitId,contentHash,packageHash};
 const props={unitId,nodeId,previewConcept:true};
 window.location={hostname:'127.0.0.1'};
 window.GrowingLocalPhysics={[nodeId]:entry};
 // An active student session retains its normal server-backed identity.
 assert.equal((await lookupPhysics(props)).context.studentId,'local');
 assert.equal(f.calls.length,1);
 window.GrowingQuestionAttempts.context=async()=>null;
 assert.equal(await lookupPhysics({unitId,nodeId}),null);
 window.location.hostname='example.com';
 assert.equal(await lookupPhysics(props),null);
 window.location.hostname='localhost';
 entry.contentHash='stale';
 assert.equal(await lookupPhysics(props),null);
 entry.contentHash=contentHash;
 const record=await lookupPhysics(props);
 let body='concept';
 const requests=t.mock.method(globalThis,'fetch',async path=>{
  assert.equal(path,`/p8a/${unitId}/${nodeId}/${packageHash}/concept.html`);
  return new Response(body);
 });
 await assert.rejects(loadPhysics(record,'solution'),/仅支持/);
 assert.equal(requests.mock.callCount(),0);
 assert.equal(await loadPhysics(record,'concept'),'concept');
 body='changed';
 await assert.rejects(loadPhysics(record,'concept'),/版本不匹配/);
});
