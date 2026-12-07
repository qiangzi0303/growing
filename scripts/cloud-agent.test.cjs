const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const id='11111111-1111-4111-8111-111111111111',key='growing-diagnosis-year8-v1:math-8a-02',metaKey='growing-cloud-meta-v1:'+id;
async function setup(records={},server=[],trial=false){
 const data=new Map(Object.entries(records)),events=new Map(),timers=new Set(),calls=[],navigations=[];let reloads=0,fetcher=async url=>Response.json(trial&&url.endsWith('/student/trial-questions')?{version:null}:server);
 data.set('growing-cloud-session-v1',JSON.stringify({token:'fixture',user:{id,role:'Student',roleSelectionRequired:false}}));data.set('growing-cloud-binding-v1',id);
 const ok=value=>JSON.stringify({ok:true,value}),context={crypto:require('node:crypto').webcrypto,URL,URLSearchParams,Request,Response,Headers,AbortController,TextEncoder,CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail;}},console,
  setTimeout(fn,ms){const timer=setTimeout(fn,ms);timers.add(timer);return timer;},clearTimeout:timer=>{timers.delete(timer);clearTimeout(timer);},setInterval(){},
  location:{pathname:'/assets/web/app-design/math-course.html',href:'https://appassets.androidplatform.net/assets/web/app-design/math-course.html',origin:'https://appassets.androidplatform.net',reload(){reloads++;},replace(url){navigations.push(url);}},
  document:{hidden:false,addEventListener(){}},addEventListener(type,fn){events.set(type,fn);},dispatchEvent(event){events.get(event.type)?.(event);},
  fetch:async(url,options)=>{calls.push({url,options});return fetcher(url,options);},
  GrowingNative:{cloudApiUrl:()=> 'https://learn.test',get:k=>ok(data.get(k)??null),put:(k,v)=>{data.set(k,v);return ok();},remove:k=>{data.delete(k);return ok();},keys:()=>ok([...data.keys()]),identityAccount:()=>id}};
 context.window=context;context.top=context;vm.createContext(context);
 for(const p of ['app/src/main/assets/bootstrap.js','platform-web/sync-core.js','platform-web/pomodoro-sync.js','platform-web/learning-events.js',...(trial?['platform-web/trial-question-manifest.js','platform-web/trial-question-reset.js','platform-web/trial-question-client.js']:[]),'platform-web/cloud-agent.js'])vm.runInContext(source(p),context);
 await new Promise(resolve=>setImmediate(resolve));
 return {context,data,calls,navigations,get reloads(){return reloads;},setServer(fn){fetcher=fn;},close(){for(const timer of timers)clearTimeout(timer);}};
}

const pomKey='growing-math-lessons-v1',outboxKey='growing-pomodoro-outbox-v1:'+id;
const pomDoc=JSON.stringify({pomodoro:{'math-8a-01':{rounds:[{id:'round-1',phase:'finished',createdAt:1000,lastAt:2000,elapsedMs:1000,items:[]}]}}});

test('native lesson hook persists offline and retries the same event through authenticated learning endpoint',async()=>{
 const s=await setup();try{const seen=[];let online=false;s.setServer(async(url,options)=>{assert.ok(url.endsWith('/student/learning-events'));seen.push(JSON.parse(options.body).events);assert.equal(options.headers.Authorization,'Bearer fixture');assert.equal(options.headers['X-Growing-Learning-Account'],id);if(!online)return Response.json({error:'offline'},{status:503});return Response.json({accepted:seen.at(-1).map(e=>e.id),receivedAt:new Date().toISOString()});});
  s.context.GrowingLearning.question({subject:'physics',unitId:'physics-8a-01',q:{id:'q-test',prompt:'声源',answer:'振动'},answer:'振动',correct:true});assert.equal(await s.context.GrowingLearningFlush(),false);online=true;assert.equal(await s.context.GrowingLearningFlush(),true);assert.deepEqual(seen[0],seen[1]);
  s.data.set('growing-cloud-binding-v1','another-account');assert.equal(s.context.GrowingLearning.question({subject:'physics',unitId:'physics-8a-01',q:{id:'q-test',prompt:'声源',answer:'振动'},answer:'振动',correct:true}),false);assert.equal(await s.context.GrowingLearningFlush(),false);assert.equal(seen.length,2);
 }finally{s.close();}
});

test('unit chat documents and image drafts upload through native sync and restore on another device',async()=>{
 const s=await setup(),remote=new Map();let second;
 try{
  s.setServer(async(url,options)=>{if(options.method==='PUT'){const key=decodeURIComponent(url.split('/').at(-1)),body=JSON.parse(options.body),row={key,value:body.value,revision:body.revision+1};remote.set(key,row);return Response.json(row);}return Response.json([...remote.values()]);});
  const at=Date.now(),uuid=require('node:crypto').randomUUID(),image={id:uuid,name:'question.jpg',data:'data:image/jpeg;base64,YQ=='};
  for(const unit of ['math-8a-04','physics-8a-04','english-8a-04']){
   s.context.localStorage.setItem('growing-unit-chat-v1:'+unit+':'+at+'-'+uuid,JSON.stringify({version:1,id:uuid,at,question:'question',images:[image],answer:'answer',context:'lesson',status:'done',error:''}));
  }
  const draftKey='growing-unit-chat-v1:math-8a-04:draft';s.context.localStorage.setItem(draftKey,JSON.stringify({id:uuid,at,text:'draft',images:[image]}));
  assert.equal(await s.context.GrowingCloudFlush(),true);assert.equal(remote.size,4);
  second=await setup({},[...remote.values()]);await second.context.GrowingCloudFlush();
  assert.equal(JSON.parse(second.context.localStorage.getItem(draftKey)).images[0].data,image.data);
  for(const [key,row] of remote)assert.equal(second.context.localStorage.getItem(key),row.value);
 }finally{s.close();second?.close();}
});
test('native independent flush posts rounds and exposes acknowledged status',async()=>{
 const s=await setup();try{
  s.context.localStorage.setItem(pomKey,pomDoc);
  s.setServer(async(url,options)=>{assert.ok(url.endsWith('/student/pomodoros'));assert.equal(options.method,'POST');assert.equal(JSON.parse(options.body).records[0].round.id,'round-1');return Response.json({accepted:['math-8a-01/round-1']});});
  assert.equal(await s.context.GrowingPomodoroFlush(),true);assert.equal(s.context.GrowingPomodoroSyncStatus.pending,0);assert.ok(s.context.GrowingPomodoroSyncStatus.lastSyncedAt);
 }finally{s.close();}
});

test('unactivated trial work survives repeated native sync without rollback or reload; other records still upload',async()=>{
 const s=await setup({},[],true),trialKey='growing-physics-lessons-v1';
 try{
  const version=s.context.GrowingTrialQuestionManifest.version;
  const draft=JSON.stringify({version:1,questionBankVersion:version,topics:{},sourcePractice:{'physics-8a-01':{revision:version,scopes:{},review:{questions:{}}}}});
  s.context.localStorage.getItem(trialKey);s.context.localStorage.setItem(trialKey,draft);
  s.context.localStorage.setItem(key,JSON.stringify({draft:'unrelated'}));
  const remote=new Map();let rejected=0,active=null;
  s.setServer(async(url,options)=>{
   if(url.endsWith('/student/trial-questions'))return Response.json({version:active});
   if(options.method==='PUT'){
    const k=decodeURIComponent(url.split('/').at(-1)),body=JSON.parse(options.body);
    if(k===trialKey&&!active){rejected++;return Response.json({error:'试点题库尚未启用，当前作答未同步。',current:null},{status:409});}
    const row={key:k,value:body.value,revision:body.revision+1};remote.set(k,row);return Response.json(row);
   }
   return Response.json([...remote.values()]);
  });
  for(let i=0;i<3;i++){
   await s.context.GrowingCloudFlush();
   assert.equal(s.data.get(trialKey),draft,'pending trial draft must not be rolled back');
   assert.equal(s.reloads,0);
  }
  assert.equal(rejected,0,'do not repeatedly send a known unsupported bank');assert.ok(remote.has(key));
  assert.equal(JSON.parse(s.data.get(metaKey))[trialKey].revision,0,'deferred work is not acknowledged');
  active=version;assert.equal(await s.context.GrowingCloudFlush(),true);
  assert.equal(remote.get(trialKey).value,draft);assert.equal(s.reloads,0);
 }finally{s.close();}
});

test('untracked trial drafts are protected from the initial cloud pull before activation',async()=>{
 const version=require('../platform-web/trial-question-reset.js').VERSION,trialKey='growing-physics-lessons-v1';
 const draft=JSON.stringify({version:1,questionBankVersion:version,topics:{}});
 const s=await setup({[trialKey]:draft},[{key:trialKey,value:JSON.stringify({version:1,topics:{}}),revision:7}],true);
 try{assert.equal(s.data.get(trialKey),draft);assert.equal(await s.context.GrowingCloudFlush(),false);assert.equal(s.data.get(trialKey),draft);}finally{s.close();}
});
test('native late pomodoro acknowledgement cannot alter an old account queue',async()=>{
 const s=await setup();try{
  s.context.localStorage.setItem(pomKey,pomDoc);let finish,started;const ready=new Promise(resolve=>started=resolve);
  s.setServer(()=>{started();return new Promise(resolve=>finish=resolve);});const pending=s.context.GrowingPomodoroFlush();await ready;
  const before=s.data.get(outboxKey);s.data.set('growing-cloud-session-v1',JSON.stringify({token:'new',user:{id:'another',role:'Student'}}));
  finish(Response.json({accepted:['math-8a-01/round-1']}));assert.equal(await pending,false);assert.equal(s.data.get(outboxKey),before);
 }finally{s.close();}
});
test('native deletion and clear retain independently captured rounds',async()=>{
 const s=await setup();try{
  s.context.localStorage.setItem(pomKey,pomDoc);
  assert.equal(JSON.parse(s.data.get(outboxKey)).pending['math-8a-01/round-1'].round.id,'round-1');
  s.context.localStorage.removeItem(pomKey);assert.equal(Object.keys(JSON.parse(s.data.get(outboxKey)).pending).length,1);
  s.context.localStorage.clear();assert.equal(s.data.has(outboxKey),true);assert.equal(s.data.has(pomKey),false);
 }finally{s.close();}
});
test('native cloud overwrite captures rounds first and capture failure blocks replacement',async()=>{
 const s=await setup();try{
  s.data.set(pomKey,pomDoc);s.setServer(async(url)=>url.endsWith('/student/pomodoros')?Response.json({accepted:[]}):Response.json([{key:pomKey,value:null,revision:2}]));
  assert.equal(await s.context.GrowingCloudFlush(),true);assert.equal(s.data.has(pomKey),false);assert.equal(Object.keys(JSON.parse(s.data.get(outboxKey)).pending).length,1);
  s.data.set(pomKey,pomDoc);s.data.set(outboxKey,'{broken');s.setServer(async()=>Response.json([{key:pomKey,value:null,revision:3}]));assert.equal(await s.context.GrowingCloudFlush(),false);assert.equal(s.data.get(pomKey),pomDoc);
 }finally{s.close();}
});
test('native learning and course sync continue while the supplemental upload stalls or fails',async()=>{
 const s=await setup();try{
  let release,started;const ready=new Promise(resolve=>started=resolve);
  s.setServer(async url=>url.endsWith('/student/pomodoros')?(started(),new Promise(resolve=>release=resolve)):Response.json([{key:pomKey,value:pomDoc,revision:1}]));
  s.context.localStorage.setItem(pomKey,pomDoc);
  assert.equal(await s.context.GrowingCloudFlush(),true);await ready;
  assert.doesNotThrow(()=>s.context.localStorage.setItem(key,JSON.stringify({draft:'still learning'})));
  assert.equal(JSON.parse(s.data.get(key)).draft,'still learning');
  release(Response.json({error:'Expired'},{status:401}));await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(s.navigations,[]);assert.equal(s.data.has('growing-cloud-session-v1'),true);
  assert.equal(Object.keys(JSON.parse(s.data.get(outboxKey)).pending).length,1);
 }finally{s.close();}
});
test('native background pulls cloud records, invalidates stale page writes, and keeps device keys',async()=>{
 const local=JSON.stringify({draft:'local'}),cloud=JSON.stringify({draft:'cloud'});
 const s=await setup({[key]:local,'growing-course-ai-v1':'personal-only'},[{key,value:cloud,revision:2}]);
 try{assert.equal(s.data.get(key),cloud);assert.equal(s.data.get('growing-course-ai-v1'),'personal-only');
  s.context.localStorage.getItem(key);const newer=JSON.stringify({draft:'newer'});s.setServer(async()=>Response.json([{key,value:newer,revision:3}]));
  assert.equal(await s.context.GrowingCloudFlush(),true);assert.equal(s.reloads,1);
  s.context.localStorage.setItem(key,local);assert.equal(s.data.get(key),newer);
 }finally{s.close();}
});
test('native upload races use the cloud response, including a deletion',async()=>{
 const s=await setup();try{
  s.context.localStorage.setItem(key,JSON.stringify({draft:'new'}));let uploads=0;
  s.setServer(async(url,options)=>options.method==='PUT'?(uploads++,Response.json({error:'updated',current:{value:null,revision:2}},{status:409})):Response.json([]));
  assert.equal(await s.context.GrowingCloudFlush(),true);assert.equal(uploads,1);assert.equal(s.data.has(key),false);assert.equal(JSON.parse(s.data.get(metaKey))[key].revision,2);
 }finally{s.close();}
});
test('native background saves new work and preserves edits queued while uploading',async()=>{
 const s=await setup();try{
  s.context.localStorage.setItem(key,JSON.stringify({draft:'first'}));let value=null,revision=0;
  s.setServer(async(url,options)=>{if(options.method==='PUT'){value=JSON.parse(options.body).value;revision++;if(revision===1)s.context.localStorage.setItem(key,JSON.stringify({draft:'second'}));return Response.json({value,revision});}return Response.json(value?[{key,value,revision}]:[]);});
  await s.context.GrowingCloudFlush();await s.context.GrowingCloudFlush();assert.equal(JSON.parse(value).draft,'second');assert.equal(revision,2);
 }finally{s.close();}
});
test('native delayed responses cannot write after the account changes',async()=>{
 const s=await setup();try{let finish;s.setServer(()=>new Promise(resolve=>finish=resolve));const pending=s.context.GrowingCloudFlush();
  s.data.set('growing-cloud-session-v1',JSON.stringify({token:'changed',user:{id:'another',role:'Student'}}));finish(Response.json([{key,value:'{"draft":"wrong account"}',revision:9}]));
  assert.equal(await pending,false);assert.equal(s.data.has(key),false);
 }finally{s.close();}
});

test('an expired native session returns to login when the background server rejects it',async()=>{
 const s=await setup();try{s.setServer(async()=>Response.json({error:'Expired'},{status:401}));assert.equal(await s.context.GrowingCloudFlush(),false);assert.equal(s.data.has('growing-cloud-session-v1'),false);assert.deepEqual(s.navigations,['/assets/web/cloud/index.html']);}finally{s.close();}
});
