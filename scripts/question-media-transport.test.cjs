const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const mediaPath='/question-bank/media/'+'a'.repeat(64)+'/file?studentId=student&context=bank&contentHash='+'b'.repeat(64);

function webFixture(){
 const source=fs.readFileSync(path.join(__dirname,'../platform-web/app.js'),'utf8');
 const match=/\},questionAttempts\(\)\{([\s\S]*?)\n  \}\};/.exec(source);assert.ok(match);
 const calls=[];let fetcher=async()=>new Response('lesson',{headers:{'Content-Type':'text/html'}});
 const ctx=vm.createContext({user:{id:'student',role:'Student'},generation:1,needsRole:()=>false,sync:async()=>true,syncPending:null,setTimeout,clearTimeout,api:async()=>{},base:'https://course.test',token:'web-session',isNative:false,Error,fetch:async(...args)=>{calls.push(args);return fetcher(...args);}});
 const transport=vm.runInContext('(function(){'+match[1]+'})()',ctx);
 return {transport,calls,ctx,setFetch:fn=>fetcher=fn,switchAccount(){ctx.generation++;ctx.user={id:'other',role:'Student'};}};
}
function realSyncFixture(){
 const f=webFixture(),source=fs.readFileSync(path.join(__dirname,'../platform-web/app.js'),'utf8');
 Object.assign(f.ctx,{syncing:false,trialClient:null,window:{},pomodoros:()=>null,learningEvents:()=>null,keys:()=>[],currentMeta:()=>({}),setMeta(){},GrowingSync:{plan:()=>[]},cloudReady:false,$:()=>({textContent:''}),hint(){},refreshCourses(){},saveAgain:false,console});
 vm.runInContext(source.slice(source.indexOf('  async function sync(){'),source.indexOf('  let lastAction=')),f.ctx);return f;
}
test('web flush waits for real active sync then persists a fresh snapshot',async()=>{
 const f=realSyncFixture();let finish,calls=0;
 f.ctx.api=async()=>{calls++;return calls===1?new Promise(resolve=>finish=resolve):[];};
 const background=f.ctx.sync(),flush=f.transport.flush();assert.equal(calls,1);
 finish([]);await background;await flush;assert.equal(calls,2);assert.equal(f.ctx.syncPending,null);
});
test('web flush stops after account switch while awaiting an active sync',async()=>{
 const f=realSyncFixture();let finish,calls=0;f.ctx.api=()=>{calls++;return new Promise(resolve=>finish=resolve);};
 const background=f.ctx.sync(),flush=f.transport.flush();f.switchAccount();finish([]);await background;
 await assert.rejects(flush,/切换/);assert.equal(calls,1);
});
test('web flush times out without starting a deferred sync afterward',async()=>{
 const f=webFixture();let finish,expire,calls=0;f.ctx.syncPending=new Promise(resolve=>finish=resolve);f.ctx.sync=async()=>{calls++;return true;};
 f.ctx.setTimeout=fn=>{expire=fn;return 1;};f.ctx.clearTimeout=()=>{};
 const flush=f.transport.flush();expire();await assert.rejects(flush,/超时/);f.ctx.syncPending=null;finish();await new Promise(resolve=>setImmediate(resolve));assert.equal(calls,0);
});
test('web flush rejects unsuccessful real synchronization',async()=>{
 const f=realSyncFixture();f.ctx.console={warn(){}};f.ctx.api=async()=>{throw Error('offline');};await assert.rejects(f.transport.flush(),/尚未同步/);
});
function nativeFixture(){
 const source=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/web/app-design/question-attempts.js'),'utf8');
 const values=new Map([['growing-cloud-binding-v1','student'],['growing-cloud-session-v1',JSON.stringify({user:{id:'student',role:'Student'},token:'native-session'})]]);
 const calls=[];let fetcher=async()=>new Response('lesson',{headers:{'Content-Type':'text/html'}});
 const native={cloudApiUrl:()=> 'https://course.test'},window={GrowingNative:native,GrowingPaperCache:{create:()=>null}};window.top=window;
 vm.runInNewContext(source,{window,GrowingNative:native,localStorage:{getItem:key=>values.get(key)},fetch:async(...args)=>{calls.push(args);return fetcher(...args);},AbortSignal,URL,URLSearchParams,Error});
 return {transport:()=>window.GrowingQuestionAttempts.context(),calls,setFetch:fn=>fetcher=fn,switchAccount(){values.set('growing-cloud-binding-v1','other');}};
}
for(const kind of ['web','native']){
 test(kind+' media transport loads knowledge videos and keeps malformed paths blocked',async()=>{
  const fixture=kind==='web'?webFixture():nativeFixture(),transport=kind==='web'?fixture.transport:await fixture.transport();
  const lesson='/lesson-media/'+'c'.repeat(64);
  const blob=await transport.mediaFile(lesson);assert.equal(await blob.text(),'lesson');
  assert.equal(fixture.calls[0][0],'https://course.test/api'+lesson);
  for(const invalid of ['/lesson-media/short',lesson+'/file',lesson+'?redirect=1','/lesson-media/../admin/users','https://outside.test'+lesson])await assert.rejects(transport.mediaFile(invalid),/地址无效/);
  assert.equal(fixture.calls.length,1);
  let finish;fixture.setFetch(()=>new Promise(resolve=>finish=resolve));
  const pending=transport.mediaFile(lesson);fixture.switchAccount();finish(new Response('old lesson'));
  await assert.rejects(pending,/切换/);
 });
 test(kind+' media transport accepts backend SHA256 IDs, authenticates binary GET, and rejects other paths',async()=>{
  const fixture=kind==='web'?webFixture():nativeFixture(),transport=kind==='web'?fixture.transport:await fixture.transport();
  const blob=await transport.mediaFile(mediaPath);assert.equal(await blob.text(),'lesson');assert.equal(blob.type,'text/html');
  assert.equal(fixture.calls[0][0],'https://course.test/api'+mediaPath);assert.equal(fixture.calls[0][1].credentials,kind==='web'?'same-origin':'omit');assert.match(fixture.calls[0][1].headers.Authorization,/^Bearer /);assert.equal(fixture.calls[0][1].cache,'no-store');
  await assert.rejects(transport.mediaFile('/admin/question-media'),/地址无效/);assert.equal(fixture.calls.length,1);
 });
 test(kind+' media transport rejects a late response after an account switch',async()=>{
  const fixture=kind==='web'?webFixture():nativeFixture(),transport=kind==='web'?fixture.transport:await fixture.transport();let finish;
  fixture.setFetch(()=>new Promise(resolve=>finish=resolve));const pending=transport.mediaFile(mediaPath);fixture.switchAccount();finish(new Response('private lesson',{headers:{'Content-Type':'text/html'}}));
  await assert.rejects(pending,/切换/);assert.equal(transport.active(),false);
 });
}
