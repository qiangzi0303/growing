const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../platform-web/app.js'),'utf8');
const implementation=source.slice(source.indexOf('  async function networkApi('),source.indexOf('  const prefix='));
function fixture(){
 let resolve;
 const ctx=vm.createContext({AbortController,TextEncoder,Error,TypeError,Promise,setTimeout,clearTimeout,clearInterval,
  base:'https://test.invalid',isNative:false,user:{id:'a'},token:'token-a',generation:1,timer:null,saveTimer:null,
  raw:{removeItem(){}},sessionKey:'session',auth(){},hint(){},clearAiConfig(){},fetch:()=>new Promise(r=>resolve=r)});
 vm.runInContext(implementation+';this.request=networkApi;',ctx);
 return {ctx,respond(){resolve({ok:false,status:401,text:async()=>'{"error":"expired"}'});}};
}
test('late unauthorized response for A does not sign out newly logged in B',async()=>{
 const f=fixture(),pending=f.ctx.request('/question-bank/papers?studentId=a');
 f.ctx.user={id:'b'};f.ctx.token='token-b';f.ctx.generation=2;
 f.respond();await assert.rejects(pending,/expired/);
 assert.equal(f.ctx.user?.id,'b');assert.equal(f.ctx.token,'token-b');assert.equal(f.ctx.generation,2);
});
test('unauthorized response for the current session still signs out',async()=>{
 const f=fixture(),pending=f.ctx.request('/question-bank/papers?studentId=a');
 f.respond();await assert.rejects(pending,/expired/);
 assert.equal(f.ctx.user,null);assert.equal(f.ctx.token,'');assert.equal(f.ctx.generation,2);
});
test('supplemental background upload failure never interrupts the current page',async()=>{
 const f=fixture(),pending=f.ctx.request('/student/pomodoros',{background:true});
 f.respond();await assert.rejects(pending,/expired/);
 assert.equal(f.ctx.user.id,'a');assert.equal(f.ctx.token,'token-a');assert.equal(f.ctx.generation,1);
});

function lifecycleFixture({native=false,logoutFails=false}={}){
 const {JSDOM}=require('../learning-ui/node_modules/jsdom');
 const dom=new JSDOM('<main id="app"><section id="report"></section></main>',{runScripts:'outside-only',url:'https://test.invalid'}),w=dom.window;
 let reportSignal,nativeSawAbort=false;
 Object.assign(w,{base:'https://test.invalid',isNative:native,user:{id:'parent',role:'Parent'},token:'parent-token',generation:1,authAttempt:0,
  timer:null,saveTimer:null,sessionKey:'session',raw:{removeItem(){}},papersCanLeave:()=>true,learningEvents:()=>null,sync:async()=>true,clearAiConfig(){},hint(){},disposeMain(){},removeStudentNav(){},hideRankings(){},courseTrail:[],questionBankPage:null,authMode:'login',ui:()=>null,
  native:native?{logout(){nativeSawAbort=reportSignal.aborted;}}:null,
  $:selector=>{let el=w.document.querySelector(selector);if(!el){el=w.document.createElement('div');el.id=selector.slice(1);w.document.body.append(el);}el.close=()=>{};return el;},
  fetch:(url,opts)=>url.includes('/pomodoros?')?new Promise((resolve,reject)=>{reportSignal=opts.signal;opts.signal.addEventListener('abort',()=>reject(new w.DOMException('Aborted','AbortError')),{once:true});}):Promise.resolve({ok:!logoutFails&&!url.endsWith('/expired'),status:logoutFails?503:url.endsWith('/expired')?401:204,text:async()=>'{"error":"expired"}'})
 });
 w.eval(implementation+';window.api=networkApi;');
 w.eval(source.slice(source.indexOf('  async function logout()'),source.indexOf('  function removeStudentNav()'))+';window.runLogout=logout;');
 w.eval(source.slice(source.indexOf('  function auth(){'),source.indexOf('  async function enter(')));
 w.eval(fs.readFileSync(require('node:path').join(__dirname,'../platform-web/pomodoro-report.js'),'utf8'));
 const root=w.document.querySelector('#report'),dispose=w.GrowingPomodoroReport.mount(root,{api:w.api,studentId:'kid'});
 w.management={dispose};
 return {w,root,signal:()=>reportSignal,nativeSawAbort:()=>nativeSawAbort,close:()=>{dispose();dom.window.close();}};
}
test('actual web logout aborts pending daily report before rendering login',async()=>{
 const f=lifecycleFixture();try{await f.w.runLogout();assert.equal(f.signal().aborted,true);assert.ok(f.w.document.querySelector('#auth'));}finally{f.close();}
});
test('actual native logout aborts pending daily report before invoking native bridge',async()=>{
 const f=lifecycleFixture({native:true});try{await f.w.runLogout();assert.equal(f.nativeSawAbort(),true);}finally{f.close();}
});
test('failed logout retains the page and pending daily report',async()=>{
 const f=lifecycleFixture({logoutFails:true});try{await assert.rejects(f.w.runLogout(),/expired/);assert.equal(f.signal().aborted,false);assert.equal(f.root.isConnected,true);}finally{f.close();}
});
test('actual current-session 401 enters auth and aborts the pending daily report',async()=>{
 const f=lifecycleFixture();try{await assert.rejects(f.w.api('/expired'),/expired/);assert.equal(f.signal().aborted,true);assert.ok(f.w.document.querySelector('#auth'));}finally{f.close();}
});
