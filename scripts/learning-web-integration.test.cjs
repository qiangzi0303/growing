const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {JSDOM}=require('../learning-ui/node_modules/jsdom');
const L=require('../platform-web/learning-events.js');
const source=fs.readFileSync(require('node:path').join(__dirname,'../platform-web/app.js'),'utf8');
test('web iframe collector silently retains offline events, retries online, and revokes stale accounts',async()=>{
 const dom=new JSDOM('<body/>',{url:'https://learn.test/learn/app-design/math-course.html?chapter=math-8a-01'}),w=dom.window;
 let online=false;const requests=[];const ctx={user:{id:'a',role:'Student'},generation:1,raw:w.localStorage,needsRole:()=>false,window:{GrowingLearningEvents:L},api:async(path,options)=>{assert.equal(options.headers['X-Growing-Learning-Account'],'a');requests.push({path,body:JSON.parse(options.body)});if(!online)throw Error('offline');return {accepted:JSON.parse(options.body).events.map(e=>e.id)};}};
 ctx.raw.setItem('growing-learning-account-v1','a');vm.createContext(ctx);
 vm.runInContext(source.slice(source.indexOf('  let learningQueue='),source.indexOf('  function pomodoros()'))+';this.queue=learningEvents();this.attach=learningAttach;',ctx);
 try{const collector=ctx.attach(w);collector.question({subject:'math',unitId:'math-8a-01',q:{id:'q1',prompt:'1+1',answer:'2'},answer:'2',correct:true});assert.equal(w.document.body.children.length,0);assert.equal(ctx.queue.status().pending,1);
  const pending=ctx.queue.flush();assert.equal(w.document.body.children.length,0);await pending;assert.equal(ctx.queue.status().pending,1);assert.equal(w.document.body.textContent,'');
  online=true;w.dispatchEvent(new w.Event('online'));await new Promise(r=>setImmediate(r));assert.equal(ctx.queue.status().pending,0);assert.equal(w.document.body.children.length,0);assert.equal(requests[0].path,'/student/learning-events');assert.deepEqual(requests[0].body,requests[1].body);
  w.dispatchEvent(new w.PageTransitionEvent('pagehide',{persisted:true}));w.dispatchEvent(new w.PageTransitionEvent('pageshow',{persisted:true}));assert.equal(w.document.body.children.length,0);
  ctx.raw.setItem('growing-learning-account-v1','b');assert.equal(collector.question({subject:'math',unitId:'math-8a-01',q:{id:'q1',prompt:'1+1',answer:'2'},answer:'2',correct:true}),false);await ctx.queue.flush();assert.equal(requests.length,2);
 }finally{w.close();}
});
