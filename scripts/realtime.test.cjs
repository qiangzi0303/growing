const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('../app/src/main/assets/web/app-design/course-ai.js'),'utf8');
test('standalone classroom obtains public voice settings and relays only SDP to the same local origin',async()=>{
 const window={location:new URL('http://127.0.0.1:8797/app-design/physics-course.html')},calls=[];
 window.top=window;
 const fetch=async(url,options)=>{
  calls.push({url,options});
  return Response.json(url.endsWith('/config')?{configured:true,voice:'Tina',model:'voice'}:{sdp:'v=0\r\nanswer'});
 };
 vm.runInNewContext(source,{window,fetch,URL,AbortController,DOMException});
 const api=window.GrowingRealtime,signal=new AbortController().signal;
 const {handle,voice}=await api.connectionInfo({signal});
 assert.equal(voice,'Tina');assert.equal(handle.config.apiKey,undefined);
 assert.equal((await api.connect('offer',{handle,signal})).sdp,'v=0\r\nanswer');
 assert.deepEqual(calls.map(c=>c.url),['config','connect'].map(n=>window.location.origin+'/api/local-course-ai/realtime/'+n));
 assert.deepEqual(JSON.parse(calls[1].options.body),{sdp:'offer'});
 for(const {options} of calls){
  assert.equal(options.signal,signal);
  assert.equal(options.headers['X-Growing-Local'],'1');
  assert.equal(options.credentials,'omit');
 }
});
function setup({native=false}={}){
 const data=new Map(),calls=[];let account='a';
 const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const config={id:'realtime',purpose:'realtime',model:'managed-voice',endpoint:'https://voice.example/realtime',apiKey:'test-managed-key',revision:2,voice:'Tina'};
 const window={};window.top=window;
 const setAccount=id=>{account=id;data.set('growing-cloud-session-v1',JSON.stringify({token:'session-'+id,user:{id}}));};setAccount('a');
 if(native)window.GrowingNative={cloudApiUrl:()=> 'https://learn.example',realtimeSettings(){throw Error('old config read');},aiKey(){throw Error('old key read');}};
 else window.GrowingCloud={aiContext(){const captured=account;return {key:captured,current:()=>account===captured,async api(path,options){calls.push({url:path,options});return path==='/ai/config'?{models:[config]}:{sdp:'v=0\r\nanswer'};}};}};
 vm.runInNewContext(source,{window,localStorage,URL,Event,AbortController,DOMException,crypto:require('node:crypto').webcrypto,setTimeout,clearTimeout,
  fetch:async(url,options)=>{calls.push({url,options});return url.endsWith('/api/ai/config')?Response.json({models:[config]}):Response.json({sdp:'v=0\r\nanswer'});}});
 return {api:window.GrowingRealtime,window,data,calls,setAccount};
}
test('realtime fetches managed configuration once and relays SDP through the account',async()=>{
 const t=setup(),info=await t.api.settingsInfo();assert.equal(info.voice,'Tina');assert.equal(info.apiKey,undefined);
 const connection=await t.api.connectionInfo();const signal=new AbortController().signal;
 assert.equal((await t.api.connect('v=0\r\noffer',{handle:connection.handle,signal})).sdp,'v=0\r\nanswer');
 assert.equal(t.calls.filter(c=>c.url==='/ai/config').length,1);
 const relay=t.calls.at(-1);assert.equal(relay.url,'/realtime/connect');
 assert.deepEqual(JSON.parse(relay.options.body),{sdp:'v=0\r\noffer',configRevision:2});assert.equal(relay.options.headers.Authorization,undefined);assert.equal(relay.options.signal,signal);
 assert(!JSON.stringify([...t.data]).includes('test-managed-key'));
});
test('personal realtime settings cannot be saved and clearing keeps learning records',async()=>{
 const t=setup();t.data.set('growing-math-lessons-v1','learning');
 assert.throws(()=>t.api.save({apiKey:'old-personal'}),/管理员/);assert.equal(t.api.settingsMarkup(),'');
 await t.api.connectionInfo();t.api.clear();await t.api.connectionInfo();
 assert.equal(t.calls.filter(c=>c.url==='/ai/config').length,2);assert.equal(t.data.get('growing-math-lessons-v1'),'learning');
});
test('account switch invalidates captured realtime handle before supplier request',async()=>{
 const t=setup(),connection=await t.api.connectionInfo();t.setAccount('b');
 await assert.rejects(t.api.connect('offer',{handle:connection.handle}),/切换/);
 await t.api.connectionInfo();assert.equal(t.calls.length,2);assert(t.calls.every(c=>c.url==='/ai/config'));
});
test('native uses authenticated cloud config without reading old personal voice key',async()=>{
 const t=setup({native:true});await t.api.connectionInfo();await t.api.connect('offer');
 assert.equal(t.calls[0].url,'https://learn.example/api/ai/config');assert.equal(t.calls[0].options.headers.Authorization,'Bearer session-a');
 assert.equal(t.calls[1].url,'https://learn.example/api/realtime/connect');
 assert.equal(t.calls[1].options.headers.Authorization,'Bearer session-a');
 t.setAccount('b');await t.api.connectionInfo();assert.equal(t.calls[2].options.headers.Authorization,'Bearer session-b');
 assert(!JSON.stringify([...t.data]).includes('test-managed-key'));
});
test('a late SDP response is discarded after the account changes',async()=>{
 const t=setup(),connection=await t.api.connectionInfo();
 const pending=t.api.connect('offer',{handle:connection.handle});t.setAccount('b');
 await assert.rejects(pending,/切换/);
});
