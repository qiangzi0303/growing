const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const key='growing-math-lessons-v1',unit='math-8b-11',id='student-a';
const round={id:'round-a',phase:'learning',createdAt:1700000000000,lastAt:1700000030000,elapsedMs:30000,items:[]};
const documentValue=JSON.stringify({version:1,topics:{},pomodoro:{[unit]:{rounds:[round]}}});
function setup(value=documentValue){
 const data=new Map(value?[[`growing-user:${id}:${key}`,value]]:[]),calls=[],events=[];
 let remote=[],offline=true,writeFails=false;
 const ctx={console,crypto:require('node:crypto').webcrypto,TextEncoder,Date,CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts.detail;}},
  user:{id,role:'Student'},generation:1,isNative:false,cloudReady:false,restoring:false,syncing:false,saveAgain:false,saveTimer:null,
  courseStores:new Map(),trialClient:null,needsRole:()=>false,queueSave(){},clearTimeout(){},setTimeout(){},$:selector=>selector==='#message'?{textContent:''}:null,
  raw:{getItem:k=>data.get(k)??null,setItem(k,v){if(writeFails&&k.startsWith('growing-pomodoro-outbox'))throw Error('quota');data.set(k,v);},removeItem:k=>data.delete(k),key:i=>[...data.keys()][i],get length(){return data.size;}},
  metaKey:id=>'growing-cloud-meta-v1:'+id,read:(k,d)=>JSON.parse(data.get(k)||JSON.stringify(d)),dispatchEvent:e=>events.push(e),
  api:async(p,o)=>{calls.push({p,o});if(p==='/student/pomodoros'){if(offline)throw Error('offline');return {accepted:JSON.parse(o.body).records.map(r=>r.unitId+'/'+r.round.id)};}if(o?.method==='PUT')return {...JSON.parse(o.body),revision:1};return remote;}};
 ctx.window=ctx;vm.createContext(ctx);
 vm.runInContext(source('platform-web/sync-core.js'),ctx);vm.runInContext(source('platform-web/pomodoro-sync.js'),ctx);vm.runInContext(source('platform-web/learning-events.js'),ctx);data.set('growing-learning-account-v1',id);
 const app=source('platform-web/app.js');vm.runInContext(app.slice(app.indexOf('  const prefix='),app.indexOf('  let lastAction='))+';this.runSync=sync;this.courseStorage=storage;',ctx);
 return {ctx,data,calls,events,setRemote:rows=>remote=rows,setOnline:()=>offline=false,failWrites:()=>writeFails=true,allowWrites:()=>writeFails=false};
}
test('browser captures real rounds before cloud replacement and replays when online',async()=>{
 const f=setup();f.setRemote([{key,value:JSON.stringify({version:1,topics:{}}),revision:2}]);
 assert.equal(await f.ctx.runSync(),true);
 const pending=JSON.parse(f.data.get('growing-pomodoro-outbox-v1:'+id));assert.equal(Object.keys(pending.pending).length,1);
 assert.equal(JSON.parse(f.data.get(`growing-user:${id}:${key}`)).pomodoro,undefined);
 await new Promise(r=>setImmediate(r));f.setOnline();assert.equal(await f.ctx.GrowingPomodoroFlush(),true);
 assert.equal(JSON.parse(f.data.get('growing-pomodoro-outbox-v1:'+id)).pending[unit+'/'+round.id],undefined);
 assert.equal(f.calls.filter(c=>c.p==='/student/pomodoros').length,2);
});
test('browser course reset preserves pending rounds and a quota failure prevents cloud overwrite',async()=>{
 const f=setup();f.ctx.courseStorage().removeItem(key);assert.equal(JSON.parse(f.data.get('growing-pomodoro-outbox-v1:'+id)).pending[unit+'/'+round.id].round.id,round.id);
 const q=setup();q.failWrites();q.setRemote([{key,value:null,revision:2}]);assert.equal(await q.ctx.runSync(),false);assert.equal(q.data.get(`growing-user:${id}:${key}`),documentValue);
});
test('browser storage writes capture immediately and old account callbacks stay isolated',async()=>{
 const f=setup(null);f.ctx.courseStorage().setItem(key,documentValue);
 assert.equal(Object.keys(JSON.parse(f.data.get('growing-pomodoro-outbox-v1:'+id)).pending).length,1);
 const oldFlush=f.ctx.GrowingPomodoroFlush;f.ctx.user={id:'student-b',role:'Student'};f.ctx.generation++;
 assert.equal(await oldFlush(),false);assert.equal(f.data.has('growing-pomodoro-outbox-v1:student-b'),false);
});
test('browser saves normally despite outbox quota failure and later retries from the course',async()=>{
 const f=setup(null);f.failWrites();assert.doesNotThrow(()=>f.ctx.courseStorage().setItem(key,documentValue));
 assert.equal(f.data.get(`growing-user:${id}:${key}`),documentValue);
 f.allowWrites();f.setOnline();assert.equal(await f.ctx.GrowingPomodoroFlush(),true);
 assert.equal(f.calls.filter(c=>c.p==='/student/pomodoros').length,1);
 assert.equal(f.ctx.GrowingPomodoroSyncStatus.pending,0);
});
test('browser course sync and editing do not await a stalled pomodoro request',async()=>{
 const f=setup();let release,started;const ready=new Promise(r=>started=r),normalApi=f.ctx.api;
 f.ctx.api=(p,o)=>p==='/student/pomodoros'?(started(),new Promise(r=>release=r)):normalApi(p,o);
 f.setRemote([{key,value:documentValue,revision:1}]);
 assert.equal(await f.ctx.runSync(),true);await ready;
 const changed=JSON.parse(documentValue);changed.pomodoro[unit].rounds[0].items.push({id:'read',kind:'read',title:'阅读',detail:'完成',at:round.lastAt});
 assert.doesNotThrow(()=>f.ctx.courseStorage().setItem(key,JSON.stringify(changed)));
 assert.equal(JSON.parse(f.data.get(`growing-user:${id}:${key}`)).pomodoro[unit].rounds[0].items.length,1);
 release({accepted:[]});await new Promise(r=>setImmediate(r));
 assert.equal(f.ctx.GrowingPomodoroSyncStatus.pending,1);
});
test('a failed supplemental queue does not prevent the existing course upload',async()=>{
 const f=setup(null);f.failWrites();f.ctx.courseStorage().setItem(key,documentValue);
 assert.equal(await f.ctx.runSync(),true);
 assert.equal(f.calls.filter(c=>c.o?.method==='PUT').length,1);
 assert.equal(f.data.get(`growing-user:${id}:${key}`),documentValue);
});
