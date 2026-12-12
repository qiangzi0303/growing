const {test}=require('node:test'),assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
const {createDaily,dailyContext}=require('../platform-web/learning-events.js');
const {JSDOM}=require('../learning-ui/node_modules/jsdom');
const fs=require('node:fs'),vm=require('node:vm');
const key='growing-math-daily-pilot-v1:math-8a-04:coordinates';
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),key:i=>[...data.keys()][i],get length(){return data.size;}};};
const archive=(revision=0)=>JSON.stringify({version:1,attempts:[{id:'2026-12-06:coordinates',uploadRevision:revision,answers:{q:{value:String(revision)}}}]});
test('recognizes every subject and both pilot/general keys without accepting unrelated storage',()=>{
 for(const k of [key,'growing-math-daily-v1:math-8b-11:inequality','growing-physics-daily-pilot-v1:physics-8a-05:phy-length','growing-physics-daily-v1:physics-8a-01:motion','growing-english-daily-v1:english-8a-08'])assert.ok(dailyContext(k));
 for(const k of ['growing-user:b:'+key,key+':bad','growing-math-daily-v1:physics-8a-01:motion'])assert.equal(dailyContext(k),null);
});
test('offline archive remains durable, reload retries identically, acknowledgement skips only sent versions',async()=>{
 const s=storage();s.setItem(key,archive());let online=false,requests=[];
 const options={storage:s,accountId:'a',uuid:randomUUID,entries:()=>[[key,s.getItem(key)]],send:async record=>{requests.push(record);if(!online)throw Error('offline');return {attemptId:record.attempt.id,revision:record.revision};}};
 assert.equal(await createDaily(options).flush(),false);assert.equal(s.getItem(key),archive());
 online=true;const reloaded=createDaily(options);assert.equal(await reloaded.flush(),true);assert.deepEqual(requests[0],requests[1]);
 await reloaded.flush();assert.equal(requests.length,2);
 s.setItem(key,archive(2));await reloaded.flush();assert.equal(requests.length,3);assert.equal(requests.at(-1).revision,2);
});
test('late acknowledgement cannot erase newer work; stale account cannot acknowledge or send another record',async()=>{
 const s=storage();s.setItem(key,archive(1));let resolve,allowed=true,requests=[];
 const options={storage:s,accountId:'a',uuid:randomUUID,active:()=>allowed,entries:()=>[[key,s.getItem(key)]],send:record=>{requests.push(record);return new Promise(done=>resolve=()=>done({attemptId:record.attempt.id,revision:record.revision}));}};
 const queue=createDaily(options),first=queue.flush();s.setItem(key,archive(2));resolve();await first;
 const second=queue.flush();assert.equal(requests.at(-1).revision,2);allowed=false;resolve();assert.equal(await second,false);
 assert.equal(await queue.flush(),false);assert.equal(requests.length,2);
 allowed=true;const reload=createDaily({...options,send:async r=>({attemptId:r.attempt.id,revision:r.revision})});assert.equal(await reload.flush(),true);
 assert.equal(s.getItem(key),archive(2));
});
test('web integration scans own old histories, retries errors and never inserts transport UI',async()=>{
 const dom=new JSDOM('<body><main>每日一练</main></body>',{url:'https://learn.test'}),w=dom.window;
 const L=require('../platform-web/learning-events.js'),requests=[];let online=false;
 w.localStorage.setItem('growing-learning-account-v1','a');w.localStorage.setItem('growing-user:a:'+key,archive());w.localStorage.setItem('growing-user:b:'+key,archive(9));
 const ctx={user:{id:'a',role:'Student'},generation:1,raw:w.localStorage,needsRole:()=>false,prefix:()=> 'growing-user:a:',window:{GrowingLearningEvents:L},api:async(path,options)=>{assert.equal(path,'/student/daily-practices');assert.equal(options.headers['X-Growing-Learning-Account'],'a');const r=JSON.parse(options.body);requests.push(r);if(!online)throw Error('offline');return {attemptId:r.attempt.id,revision:r.revision};}};
 vm.createContext(ctx);const source=fs.readFileSync(require('node:path').join(__dirname,'../platform-web/app.js'),'utf8');
 vm.runInContext(source.slice(source.indexOf('  let learningQueue='),source.indexOf('  function pomodoros()'))+';this.queue=dailyPractices();',ctx);
 try{await ctx.queue.flush();assert.equal(w.document.body.textContent,'每日一练');online=true;await ctx.queue.flush();assert.equal(requests.length,2);assert.equal(requests[0].revision,0);assert.equal(w.document.body.children.length,1);
 w.localStorage.setItem('growing-learning-account-v1','b');assert.equal(await ctx.queue.flush(),false);assert.equal(requests.length,2);
 }finally{w.close();}
});
test('native bridge resumes offline archives through its real background agent without status UI',async()=>{
 const dom=new JSDOM('<body><main>练习</main></body>',{url:'https://appassets.androidplatform.net/assets/web/app-design/english-course.html',runScripts:'outside-only'}),w=dom.window,s=storage(),requests=[];
 s.setItem('growing-cloud-session-v1',JSON.stringify({token:'local-test',user:{id:'native-a',role:'Student',roleSelectionRequired:false}}));s.setItem('growing-cloud-binding-v1','native-a');s.setItem('growing-english-daily-v1:english-8a-06',archive());
 let online=false;
 const result=value=>JSON.stringify({ok:true,value});
 w.GrowingNative={get:k=>result(s.getItem(k)),put:(k,v)=>result(s.setItem(k,v)),remove:k=>result(null),keys:()=>result(Array.from({length:s.length},(_,i)=>s.key(i))),cloudApiUrl:()=> 'https://learn.test'};
 w.GrowingLearningEvents=require('../platform-web/learning-events.js');w.GrowingSync={allowed:()=>false,plan:()=>[]};w.GrowingPomodoroSync={create:()=>({scan:()=>true,capture:()=>true,flush:async()=>true,status:()=>({})})};
 w.TextEncoder=TextEncoder;w.fetch=async(url,options)=>{if(url.endsWith('/daily-practices')){const record=JSON.parse(options.body);requests.push(record);assert.equal(options.headers['X-Growing-Learning-Account'],'native-a');if(!online)throw Error('offline');return {ok:true,json:async()=>({attemptId:record.attempt.id,revision:record.revision})};}return {ok:true,json:async()=>[]};};
 try{w.eval(fs.readFileSync(require('node:path').join(__dirname,'../platform-web/cloud-agent.js'),'utf8'));await new Promise(r=>setTimeout(r,30));assert.equal(requests.length,1);assert.equal(w.document.body.textContent,'练习');
 online=true;w.dispatchEvent(new w.Event('online'));await new Promise(r=>setTimeout(r,30));assert.equal(requests.length,2);assert.deepEqual(requests[0],requests[1]);assert.equal(w.document.body.children.length,1);
 s.setItem('growing-cloud-binding-v1','other');w.dispatchEvent(new w.Event('online'));await new Promise(r=>setTimeout(r,30));assert.equal(requests.length,2);
 }finally{w.close();}
});
