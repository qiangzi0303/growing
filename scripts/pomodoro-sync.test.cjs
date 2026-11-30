const {test}=require('node:test');
const assert=require('node:assert/strict');
const {webcrypto}=require('node:crypto');
const P=require('../platform-web/pomodoro-sync.js');
const key='growing-math-lessons-v1',unit='math-8a-01';
function store(){const data=new Map();return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),key:i=>[...data.keys()][i]??null,get length(){return data.size;}};}
function round(id='r1',lastAt=2000,extra={}){return {id,index:0,nodeId:'node',nodeTitle:'三角形',createdAt:1000,lastAt,phase:'learning',elapsedMs:lastAt-1000,pausedAt:null,pauseMs:0,items:[],...extra};}
const doc=rounds=>JSON.stringify({version:1,topics:{},pomodoro:{[unit]:{version:1,unitId:unit,rounds}}});
const digest=async text=>Buffer.from(await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode(text))).toString('hex');
const ids=records=>records.map(r=>r.unitId+'/'+r.round.id);
function create(storage,options={}){return P.create({storage,accountId:'student-a',active:()=>true,digest,send:async records=>({accepted:ids(records)}),...options});}

test('pending snapshots union items and stale grading cannot regress terminal timing',async()=>{
 const storage=store(),sent=[],a=create(storage,{send:async records=>{sent.push(...records);return {accepted:ids(records)};}});
 a.capture(key,doc([round('r1',2000,{items:[{id:'a',at:1500,status:'pending'}]})]));
 a.capture(key,doc([round('r1',4000,{phase:'finished',items:[{id:'b',at:3500,status:'correct'}]})]));
 a.capture(key,doc([round('r1',3000,{items:[{id:'a',at:1500,updatedAt:5000,status:'corrected'}]})]));
 await a.flush();assert.equal(sent[0].round.phase,'finished');assert.equal(sent[0].round.lastAt,4000);assert.deepEqual(sent[0].round.items.map(i=>i.id).sort(),['a','b']);assert.equal(sent[0].round.items.find(i=>i.id==='a').status,'corrected');
});

test('terminal merge extends observation time for late items but retains the complete timer snapshot',async()=>{
 const storage=store(),sent=[],a=create(storage,{send:async records=>{sent.push(...records);return {accepted:ids(records)};}});
 a.capture(key,doc([round('r1',2000,{phase:'stopped',endedAt:2000,elapsedMs:1000})]));
 a.capture(key,doc([round('r1',3000,{elapsedMs:2000,items:[{id:'late',at:3000}]})]));await a.flush();
 const merged=sent[0].round;assert.equal(merged.phase,'stopped');assert.equal(merged.endedAt,2000);assert.equal(merged.elapsedMs,1000);assert.equal(merged.lastAt,3000);assert.ok(merged.items.every(i=>i.at<=merged.lastAt));
});

test('newer lower elapsed snapshots do not splice inconsistent timer fields',async()=>{
 const storage=store(),sent=[],a=create(storage,{send:async records=>{sent.push(...records);return {accepted:ids(records)};}});
 a.capture(key,doc([round('r1',2000,{elapsedMs:1000,pauseMs:0})]));
 a.capture(key,doc([round('r1',3000,{elapsedMs:500,pauseMs:1500})]));await a.flush();
 const merged=sent[0].round;assert.equal(merged.elapsedMs,1000);assert.equal(merged.pauseMs,0);assert.equal(merged.lastAt,3000);assert.ok(merged.elapsedMs+merged.pauseMs<=merged.lastAt-merged.createdAt);
});

test('a shorter stopped snapshot cannot replace longer completed study in either order',async()=>{
 const base=1000;
 const complete=round('r1',base+1500000,{phase:'ready',elapsedMs:1500000,endedAt:base+1500000,pauseMs:0});
 const shorter=round('r1',base+1800000,{phase:'stopped',elapsedMs:600000,endedAt:base+600000,pauseMs:0,items:[{id:'late',at:base+1800000}]});
 for(const snapshots of [[complete,shorter],[shorter,complete]]){
  const storage=store(),sent=[],a=create(storage,{send:async records=>{sent.push(...records);return {accepted:ids(records)};}});
  for(const snapshot of snapshots)a.capture(key,doc([snapshot]));await a.flush();
  const merged=sent[0].round;assert.equal(merged.elapsedMs,1500000);assert.equal(merged.phase,'ready');assert.equal(merged.endedAt,base+1500000);assert.equal(merged.pauseMs,0);assert.equal(merged.lastAt,base+1800000);assert.equal(merged.items[0].id,'late');
 }
});

test('late grading after terminal acknowledgement is uploaded and repeated source is deduplicated',async()=>{
 const storage=store(),sent=[],a=create(storage,{send:async records=>{sent.push(...records);return {accepted:ids(records)};}});
 a.capture(key,doc([round('r1',4000,{phase:'finished'})]));await a.flush();
 const stale=doc([round('r1',2000,{items:[{id:'late',at:1500,updatedAt:5000,status:'corrected'}]})]);
 a.capture(key,stale);await a.flush();assert.equal(sent.length,2);assert.equal(sent[1].round.items[0].id,'late');
 a.capture(key,stale);await a.flush();assert.equal(sent.length,2);
});

test('revocation during hashing preserves the queue and never sends',async()=>{
 const storage=store();let valid=true,sends=0;
 const a=create(storage,{active:()=>valid,digest:async text=>{valid=false;return digest(text);},send:async()=>{sends++;return {accepted:[]};}});
 a.capture(key,doc([round()]));assert.equal(await a.flush(),false);assert.equal(sends,0);assert.equal(a.status().pending,1);
});

test('observer errors and unknown acknowledgements cannot discard queued records',async()=>{
 const storage=store(),a=create(storage,{onChange:()=>{throw Error('observer');},send:async()=>({accepted:['unknown']})});
 assert.equal(a.capture(key,doc([round()])),true);assert.equal(await a.flush(),false);assert.equal(a.status().pending,1);
 const b=create(storage,{send:async()=>({accepted:null})});assert.equal(await b.flush(),false);assert.ok(b.status().error);assert.equal(b.status().pending,1);
});

test('malformed persisted structures are preserved without repair or deletion',async()=>{
 const storage=store(),queueKey='growing-pomodoro-outbox-v1:student-a';
 const raw=JSON.stringify({version:1,pending:{bad:{}},acked:{}});storage.setItem(queueKey,raw);
 const a=create(storage);assert.equal(a.capture(key,doc([round()])),false);assert.equal(await a.flush(),false);assert.equal(storage.getItem(queueKey),raw);
});

test('offline snapshots survive reload and cloud replacement; successful replay is idempotent',async()=>{
 const storage=store(),calls=[];const a=create(storage,{send:async()=>{throw Error('offline');}});
 assert.equal(a.capture(key,doc([round()])),true);assert.equal(a.status().pending,1);
 assert.equal(await a.flush(),false);assert.equal(a.status().pending,1);assert.match(a.status().error,/offline/);
 assert.equal(a.capture(key,null),true);assert.equal(a.capture(key,doc([])),true);assert.equal(a.status().pending,1);
 const b=create(storage,{send:async records=>{calls.push(records);return {accepted:ids(records)};}});
 assert.equal(await b.flush(),true);assert.equal(b.status().pending,0);assert.equal(calls.length,1);
 const c=create(storage,{send:async records=>{calls.push(records);return {accepted:ids(records)};}});
 assert.equal(c.scan([[key,doc([round()])]]),true);assert.equal(await c.flush(),true);assert.equal(calls.length,1);
 assert.ok(c.status().lastSyncedAt);assert.ok([...storage.data.values()].every(value=>!value.includes('三角形')),'acknowledged bodies should not remain duplicated in local storage');
});

test('an in-flight acknowledgement never removes a newer local edit',async()=>{
 const storage=store();let resolve,started;const ready=new Promise(r=>started=r);
 const a=create(storage,{send:records=>{started();return new Promise(r=>{resolve=()=>r({accepted:ids(records)});});}});
 a.capture(key,doc([round()]));const pending=a.flush();await ready;
 a.capture(key,doc([round('r1',3000,{items:[{id:'q1',title:'题1',kind:'question',status:'correct',detail:'',at:3000}]})]));
 resolve();await pending;assert.equal(a.status().pending,1);
 const delivered=[];const b=create(storage,{send:async records=>{delivered.push(...records);return {accepted:ids(records)};}});
 await b.flush();assert.equal(delivered[0].round.lastAt,3000);assert.equal(delivered[0].round.items[0].status,'correct');assert.equal(b.status().pending,0);
});

test('different accounts and separate writers keep independent queues; revoked sessions cannot acknowledge',async()=>{
 const storage=store(),a=create(storage),b=create(storage,{accountId:'student-b'}),sameAccount=create(storage);
 a.capture(key,doc([round('a')]));b.capture(key,doc([round('b')]));sameAccount.capture(key,doc([round('other-tab')]));
 assert.equal(a.status().pending,2);assert.equal(b.status().pending,1);
 let valid=true,resolve,started;const ready=new Promise(r=>started=r);
 const flushing=create(storage,{active:()=>valid,send:records=>{started();return new Promise(r=>resolve=()=>r({accepted:ids(records)}));}});
 const pending=flushing.flush();await ready;valid=false;resolve();assert.equal(await pending,false);
 assert.equal(a.status().pending,2);assert.equal(b.status().pending,1);assert.equal(flushing.capture(key,doc([round('unauthorized')])),false);
});

test('partial acknowledgements keep unaccepted records and bounded batches do not loop forever',async()=>{
 const storage=store(),sizes=[];const a=create(storage,{send:async records=>{sizes.push(records.length);return {accepted:[ids(records)[0]]};}});
 a.capture(key,doc(Array.from({length:45},(_,i)=>round('r'+i))));await a.flush();
 assert.ok(sizes.length>0&&sizes.every(n=>n<=20));assert.ok(sizes.length<=3);assert.equal(a.status().pending,45-sizes.length);
 const b=create(storage);await b.flush();assert.equal(b.status().pending,0);
});

test('stale and active snapshots never regress a terminal pending or acknowledged round',async()=>{
 const storage=store(),delivered=[];const a=create(storage,{send:async records=>{delivered.push(...records);return {accepted:ids(records)};}});
 a.capture(key,doc([round('r1',4000,{phase:'stopped',endedAt:4000})]));
 a.capture(key,doc([round('r1',3000)]));a.capture(key,doc([round('r1',5000)]));await a.flush();
 assert.equal(delivered[0].round.phase,'stopped');assert.equal(delivered[0].round.lastAt,5000);assert.equal(delivered[0].round.endedAt,4000);assert.equal(delivered[0].round.elapsedMs,3000);
 a.capture(key,doc([round('r1',6000)]));await a.flush();assert.equal(delivered.length,1);
 a.capture(key,doc([round('r1',7000,{phase:'stopped',elapsedMs:3000,endedAt:4000,items:[{id:'q1',kind:'question',title:'补充批改',detail:'',at:7000}]})]));await a.flush();assert.equal(delivered.length,2);
});

test('corrupt persisted entries and storage write failures remain visible and never erase originals',async()=>{
 const storage=store(),a=create(storage);a.capture(key,doc([round()]));const queueKey=[...storage.data.keys()][0];storage.setItem(queueKey,'{broken');
 const b=create(storage);assert.equal(b.capture(key,doc([round()])),false);assert.equal(await b.flush(),false);assert.equal(storage.getItem(queueKey),'{broken');assert.ok(b.status().error);
 const broken=store();broken.setItem=()=>{throw Error('disk full');};const c=create(broken);
 assert.equal(c.capture(key,doc([round()])),false);assert.match(c.status().error,/disk full/);
});

test('extracts English and physics rounds and rejects malformed relevant course documents',async()=>{
 const storage=store(),sent=[],a=create(storage,{send:async records=>{sent.push(...records);return {accepted:ids(records)};}});
 assert.equal(a.capture('other-key','{invalid'),true);
 assert.equal(a.capture('growing-english-course-v1:english-8a-01',JSON.stringify({pomodoro:{unitId:'english-8a-01',rounds:[round('en',{},{})]}})),false);
 assert.equal(a.capture('growing-english-course-v1:english-8a-01',JSON.stringify({pomodoro:{unitId:'english-8a-01',rounds:[round('en')]}})),true);
 assert.equal(a.capture('growing-physics-lessons-v1',JSON.stringify({pomodoro:{'physics-8a-01':{rounds:[round('ph')]}}})),true);
 await a.flush();assert.deepEqual(sent.map(x=>x.subject).sort(),['english','physics']);
});

test('request bodies are byte-bounded and oversized snapshots stay pending',async()=>{
 const storage=store(),sizes=[],a=create(storage,{send:async records=>{sizes.push(Buffer.byteLength(JSON.stringify({records})));return {accepted:ids(records)};}});
 const detail='测'.repeat(100000);
 a.capture(key,doc([round('large1',2000,{items:[{id:'i',detail}]}),round('large2',2000,{items:[{id:'i',detail}]})]));await a.flush();
 assert.ok(sizes.length===2&&sizes.every(n=>n<=512000));
 a.capture(key,doc([round('huge',2000,{items:[{id:'i',detail:detail.repeat(2)}]})]));assert.equal(await a.flush(),false);assert.equal(a.status().pending,1);assert.ok(a.status().error);
});
