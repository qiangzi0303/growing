const {test}=require('node:test');
const assert=require('node:assert/strict');
const L=require('../platform-web/learning-events.js');
function fixture(send=async events=>({accepted:events.map(e=>e.id)})) {
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),key:i=>[...data.keys()][i],get length(){return data.size;}};
 let active=true,time=1700000000000,n=0;
 const options={storage,accountId:'a',active:()=>active,send,now:()=>time,uuid:()=>`00000000-0000-4000-8000-${String(++n).padStart(12,'0')}`};
 return {data,storage,options,q:L.create(options),switch:()=>active=false,advance:ms=>time+=ms};
}
const attempt={kind:'attempt',subject:'math',unitId:'math-8a-01',contentId:'q1',title:'题目',source:'application',questionRevision:'v1',verdict:'correct',answer:'2',expectedAnswer:'2',feedback:''};
test('independent tabs append and acknowledge without losing events captured during upload',async()=>{
 let finish;const f=fixture(()=>new Promise(r=>finish=r)),other=L.create(f.options);f.q.capture(attempt);const flight=f.q.flush();other.capture({...attempt,answer:'3'});const first=JSON.parse([...f.data.values()].find(v=>v.includes('event'))).event;finish({accepted:[first.id]});await flight;assert.equal(other.status().pending,1);
});
test('offline retry preserves immutable UUID and only acknowledged events leave disk',async()=>{
 const sent=[];let online=false;const f=fixture(async events=>{sent.push(JSON.parse(JSON.stringify(events)));if(!online)throw Error('offline');return {accepted:[events[0].id]};});
 f.q.capture(attempt);f.q.capture({...attempt,answer:'3'});assert.equal(await f.q.flush(),false);assert.equal(f.q.status().pending,2);
 online=true;await f.q.flush();assert.deepEqual(sent[0],sent[1]);assert.equal(f.q.status().pending,1);
 const restarted=L.create(f.options);await restarted.flush();assert.equal(restarted.status().pending,0);
});
test('revoked session cannot send or acknowledge another account and offline accounts remain isolated',async()=>{
 let resolve;const f=fixture(()=>new Promise(r=>resolve=r));f.q.capture(attempt);const flight=f.q.flush();f.switch();resolve({accepted:[JSON.parse([...f.data.values()].find(v=>v.includes('event'))).event.id]});await flight;
 assert.equal(f.q.status().pending,1);assert.equal(f.q.capture(attempt),false);
 const b=L.create({...f.options,accountId:'b',active:()=>true});assert.equal(b.status().pending,0);assert.equal(await f.q.flush(),false);
});
test('storage failure is visible, retains same event for retry; corrupt disk is never replaced',async()=>{
 const f=fixture(),write=f.storage.setItem;f.storage.setItem=()=>{throw Error('quota');};assert.equal(f.q.capture(attempt),false);assert.match(f.q.status().error,/quota/);assert.equal(f.q.status().unsaved,1);
 f.storage.setItem=write;await f.q.flush();assert.equal(f.q.status().pending,0);assert.equal(f.q.status().unsaved,0);
 const key='growing-learning-outbox-v1:a';f.data.set(key,'broken');assert.equal(f.q.capture(attempt),false);assert.equal(f.data.get(key),'broken');
});
test('same evidence is deduplicated across restart and acknowledgement',async()=>{
 const f=fixture();f.q.capture(attempt,'original:key:revision:gradedAt');await f.q.flush();const r=L.create(f.options);r.capture(attempt,'original:key:revision:gradedAt');assert.equal(r.status().pending,0);
});
test('handwriting helper deduplicates grade evidence, excludes existing server photo grades and keeps review unscored',()=>{
 const client=require('./learning-test-client.cjs')(),entry={subject:'physics',unitId:'physics-8a-01',q:{id:'q1',prompt:'实验题',answer:'参考'},doc:{prompt:'实验题',revision:1,answerText:'作答'},key:'original-1',grade:{at:'2026-12-07T01:00:00Z',score:90,needsReview:false,knowledge:[{score:90}],feedback:'核验完成'}};
 client.learning.handwriting(entry);client.learning.handwriting(entry);assert.equal(client.events().length,1);
 client.learning.handwriting({...entry,q:{...entry.q,sourcePhoto:{id:'server-question'}}});assert.equal(client.events().length,1);
 client.learning.handwriting({...entry,grade:{...entry.grade,at:'2026-12-07T01:01:00Z',needsReview:true}});const review=client.events().at(-1);assert.equal(review.verdict,'review');assert.equal(review.score,undefined);
});
test('activity excludes idle, background, suspended clock gaps and context changes',()=>{
 let now=0,visible=true;const events=[];const t=L.tracker({now:()=>now,visible:()=>visible,capture:e=>{events.push(e);return true;}});
 const context={subject:'physics',unitId:'physics-8a-01',contentId:'sound',title:'声音',source:'course'};
 t.context(context);now=10000;t.tick();assert.equal(events.length,0);t.input();now=20000;t.tick();assert.equal(events[0].durationMs,10000);
 now=80000;t.tick();assert.equal(events.length,1);t.input();now=85000;visible=false;t.tick();now=90000;visible=true;t.tick();assert.equal(events.length,1);
 t.input();now=95000;t.context({...context,contentId:'frequency'});assert.equal(events.at(-1).contentId,'sound');assert.equal(events.at(-1).durationMs,5000);
});
test('visibility boundary closes foreground time exactly; idle expires at sixty seconds',()=>{
 let now=1700000000000,visible=true;const events=[];const t=L.tracker({now:()=>now,visible:()=>visible,capture:e=>events.push(e)});
 t.context({subject:'english',unitId:'english-8a-01',contentId:'word:test',title:'test',source:'course'});t.input();now+=4500;visible=false;t.pause();assert.equal(events[0].durationMs,4500);now+=10000;t.tick();assert.equal(events.length,1);visible=true;t.tick();t.input();for(let i=0;i<7;i++){now+=10000;t.tick();}assert.equal(events.slice(1).reduce((n,e)=>n+e.durationMs,0),60000);
});
test('continuous typing updates the idle deadline without persisting one activity per keystroke',()=>{
 let now=0;const events=[],t=L.tracker({now:()=>now,capture:e=>events.push(e)});t.context({subject:'math',unitId:'math-8a-01',contentId:'q1',title:'题目',source:'course'});t.input();for(let i=0;i<100;i++){now+=100;t.input();}assert.equal(events.length,0);t.tick();assert.equal(events.length,1);assert.equal(events[0].durationMs,10000);
});
test('batches honor count and UTF-8 byte limit; partial acknowledgements remain visible',async()=>{
 const sizes=[];const f=fixture(async events=>{sizes.push([events.length,Buffer.byteLength(JSON.stringify({events}))]);return {accepted:[]};});
 for(let i=0;i<105;i++)f.q.capture({...attempt,answer:'答'.repeat(20000)});await f.q.flush();assert.ok(sizes.length>1);assert.ok(sizes.every(([count,bytes])=>count<=100&&bytes<1000000));assert.equal(f.q.status().pending,105);assert.ok(f.q.status().error);
});
