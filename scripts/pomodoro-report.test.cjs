const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('../learning-ui/node_modules/jsdom');
const source=()=>fs.readFileSync(path.join(__dirname,'../platform-web/pomodoro-report.js'),'utf8');
const tick=()=>new Promise(r=>setImmediate(r));
const report=(records=[])=>({lastSyncedAt:null,summary:{total:records.length,completed:1,stopped:0,learningMs:60000},records,warnings:['计时不等于有效专注']});
function setup(api,options={}){const dom=new JSDOM('<section id="root"></section>',{runScripts:'outside-only'});dom.window.eval(source());const root=dom.window.document.querySelector('#root');const dispose=dom.window.GrowingPomodoroReport.mount(root,{api,active:()=>true,studentId:'kid',...options});return {dom,root,dispose};}
test('renders report safely and preserves unknown pauses and absent targets',async()=>{let url;const {root,dispose}=setup(async p=>{url=p;return report([{title:'<img src=x>',subject:'math',status:'completed',startedAt:1,endedAt:60001,elapsedMs:60000,pausedMs:null,targets:[],items:[{title:'题目',detail:'<b>原文</b>',kind:'practice',status:'correct'}]}]);});await tick();assert.match(url,/parent\/children\/kid\/pomodoros\?day=\d{4}-\d{2}-\d{2}&subject=all/);assert.match(root.textContent,/计时完成/);assert.match(root.textContent,/暂停时长未记录/);assert.doesNotMatch(root.querySelector('.pomo-report-round').textContent,/0\/0|目标全部完成/);assert.match(root.textContent,/首次答对/);assert.doesNotMatch(root.textContent,/correct/);assert.equal(root.querySelector('img'),null);assert.match(root.textContent,/<b>原文<\/b>/);dispose();});
test('filter aborts prior request and ignores late response',async()=>{const calls=[];const {root,dom,dispose}=setup((url,opts)=>new Promise(resolve=>calls.push({url,opts,resolve})));const select=root.querySelector('[data-pomo-subject]');select.value='physics';select.dispatchEvent(new dom.window.Event('change',{bubbles:true}));assert.equal(calls.length,2);assert.equal(calls[0].opts.signal.aborted,true);calls[1].resolve(report());await tick();calls[0].resolve({...report(),warnings:['OLD']});await tick();assert.doesNotMatch(root.textContent,/OLD/);assert.match(calls[1].url,/subject=physics/);assert.match(root.textContent,/暂无番茄记录/);dispose();});
test('failure offers retry; admin and disposal cancel work',async()=>{let count=0,signal;const {root,dom,dispose}=setup(async(url,opts)=>{assert.match(url,/admin\/students/);signal=opts.signal;if(!count++)throw Error('断网');return report();},{isAdmin:true});await tick();assert.match(root.textContent,/读取失败/);root.querySelector('[data-pomo-retry]').dispatchEvent(new dom.window.MouseEvent('click',{bubbles:true}));await tick();assert.match(root.textContent,/暂无番茄记录/);dispose();assert.equal(signal.aborted,true);root.querySelector('[data-pomo-refresh]').click();assert.equal(count,2);});
test('inactive mount does not request data',()=>{let calls=0;const {dispose}=setup(()=>calls++,{active:()=>false});assert.equal(calls,0);dispose();});
test('management mounts each child and disposes previous report on switch and logout',async()=>{
  const dom=new JSDOM('<main></main>',{runScripts:'outside-only'}),w=dom.window,root=w.document.querySelector('main');
  const mounted=[],disposed=[];
  w.GrowingPomodoroReport={mount:(node,options)=>{mounted.push(options.studentId);return()=>disposed.push(options.studentId);}};
  w.GrowingRankings={mount(){}};w.GrowingHandwritingView={mount(){}};
  w.eval(fs.readFileSync(path.join(__dirname,'../platform-web/management.js'),'utf8'));
  const api=async url=>url.endsWith('/report')?{subjects:[],warnings:[],note:''}:url.includes('/growth?')?{points:[],note:''}:url.endsWith('/rewards')?{entries:[],summaries:[],confirmations:[],note:''}:url.includes('/repeated?')?{rows:[],total:0}:[];
  const manager=w.GrowingManagement.create(api,String,()=>true);
  await manager.student(root,'one');await manager.student(root,'two');
  assert.deepEqual(mounted,['one','two']);assert.deepEqual(disposed,['one']);
  manager.dispose();assert.deepEqual(disposed,['one','two']);
});
test('disposal blocks late response from modifying detached view',async()=>{
  let resolve,signal;const {root,dispose}=setup((url,opts)=>{signal=opts.signal;return new Promise(r=>resolve=r);});
  const before=root.innerHTML;dispose();resolve(report());await tick();assert.equal(signal.aborted,true);assert.equal(root.innerHTML,before);
});
