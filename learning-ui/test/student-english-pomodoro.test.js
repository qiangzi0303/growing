import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';

async function setup(rounds=[],extra={}){
 const component=fileURLToPath(new URL('../src/StudentEnglishPomodoro.vue',import.meta.url));
 const result=await build({root:fileURLToPath(new URL('../',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'pomo-test',resolveId:id=>id.endsWith('pomo-entry')?'\0pomo-entry':null,load:id=>id==='\0pomo-entry'?`import {createApp,h,reactive,nextTick} from 'vue';import C from ${JSON.stringify(component)};export {nextTick};export function mount(el,model,actions){const state=reactive(model);const app=createApp({render:()=>h(C,{model:state,actions,unit:{number:1,title:'Friendship'},view:'words'})});app.mount(el);return {app,state};}`:null}],build:{write:false,lib:{entry:'pomo-entry',name:'PomoTest',formats:['iife'],cssFileName:'pomo-test'},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const dom=new JSDOM('<div id="root"></div>',{runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
 w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new w.Event('close'));};
 w.eval((Array.isArray(result)?result:[result]).flatMap(r=>r.output).find(o=>o.type==='chunk').code);
 const calls=[],actions=Object.fromEntries(['pomodoroStart','pomodoroPause','pomodoroResume','pomodoroRetry','pomodoroEnd','pomodoroRestart','pomodoroContinue'].map(name=>[name,(...args)=>calls.push(args.length?[name,...args]:name)]));
 actions.pomodoroOpenTarget=(id,planId)=>calls.push(['open',id,!!w.document.querySelector('dialog[open]'),planId]);
 const mounted=w.PomoTest.mount(w.document.querySelector('#root'),{rounds,error:'',...extra},actions);
 return {w,actions,calls,state:mounted.state,flush:async()=>{await Promise.resolve();await w.PomoTest.nextTick();await w.PomoTest.nextTick();},close:()=>{mounted.app.unmount();w.close();},unmount:()=>mounted.app.unmount()};
}
const round=(extra={})=>({id:'r1',index:0,phase:'learning',elapsedMs:755000,restMs:0,pauseUntil:null,goal:0,items:[],...extra});
const targets=[{id:'t1',eventId:'word:w1',title:'friendship',kind:'word',newWord:true},{id:'t2',eventId:'word:w2',title:'review word',kind:'word',review:true}];
const plan={rounds:[{id:'p1',title:'单词',targets},{id:'p2',title:'语法',targets:[{id:'t3',eventId:'grammar:g1',title:'Grammar',kind:'grammar'}]}]};
const pick=(s,selector)=>s.w.document.querySelector(selector);

test('compact current tomato opens its complete goals without exposing future targets',async()=>{
 const s=await setup([],{plan,nextPlanId:'p1'});try{
  assert.equal(s.w.document.querySelectorAll('.ep-current-card').length,1);
  const card=pick(s,'.ep-current-card');assert.match(card.textContent,/第 1 个番茄/);assert.match(card.textContent,/25:00/);assert.match(card.getAttribute('aria-label'),/0 \/ 2 项目标完成/);
  assert.equal(pick(s,'[data-round="p2"]'),null);assert.doesNotMatch(s.w.document.body.textContent,/Grammar/);assert.equal(pick(s,'[data-action="history"]'),null);
  card.click();await s.flush();assert.match(pick(s,'dialog h2').textContent,/第 1 个番茄/);assert.doesNotMatch(pick(s,'dialog h2').textContent,/\//);assert.equal(s.calls.length,0);assert.match(pick(s,'.ep-goal-summary').textContent,/掌握 1 个新词/);assert.match(pick(s,'.ep-goal-summary').textContent,/复习 1 个词/);
  pick(s,'dialog [data-target="t1"]').click();await s.flush();assert.deepEqual(s.calls.at(-1),['open','t1',false,'p1']);
  card.click();await s.flush();pick(s,'[data-action="begin-round"]').click();await s.flush();assert.deepEqual(s.calls.at(-1),['pomodoroStart','p1']);assert.equal(pick(s,'dialog[open]'),null);
 }finally{s.close();}
});

test('active and resting tomatoes hide later rounds until completion',async()=>{
 const s=await setup([round({planId:'p1',targets})],{plan,nextPlanId:'p2'});try{
  assert.equal(s.w.document.querySelectorAll('.ep-token').length,1);assert.equal(pick(s,'[data-round="p2"]'),null);assert.equal(pick(s,'.ep-current-clock').textContent,'12:25');assert.equal(pick(s,'[data-action="start"]'),null);
  s.state.rounds[0].phase='break';s.state.rounds[0].restMs=300000;await s.flush();assert.equal(pick(s,'.ep-current-clock').textContent,'05:00');assert.equal(pick(s,'[data-action="start"]'),null);
  s.state.rounds[0].restMs=59000;await s.flush();assert.equal(pick(s,'.ep-current-clock').textContent,'00:59');
  s.state.rounds[0].phase='finished';await s.flush();assert.equal(s.w.document.querySelectorAll('.ep-token').length,1);assert.equal(pick(s,'.ep-current-card').dataset.round,'p2');assert.match(pick(s,'.ep-current-card').getAttribute('aria-label'),/语法 1 项/);
  s.state.rounds.push(round({id:'r2',index:1,planId:'p2',phase:'finished'}));s.state.nextPlanId=null;await s.flush();assert.equal(pick(s,'.ep-current-card'),null);assert.match(pick(s,'.ep-plan-done').textContent,/已全部完成/);assert.ok(pick(s,'[data-action="history"]'));
 }finally{s.close();}
});

test('unfinished work continues before the next tomato and preserves the earlier attempt',async()=>{
 const first=round({planId:'p1',phase:'finished',endReason:'manual',targets,items:[{id:'word:w1',newWord:true,title:'friendship',detail:'此前已完成'}]});
 const s=await setup([first],{plan,nextPlanId:'p2',continuationRoundId:'r1'});try{
  assert.equal(pick(s,'.ep-current-card').dataset.round,'r1');assert.match(pick(s,'.ep-current-card').textContent,/待继续/);assert.match(pick(s,'.ep-current-card').getAttribute('aria-label'),/未完成目标待继续.*1 \/ 2/);assert.equal(pick(s,'[data-round="p2"]'),null);
  pick(s,'.ep-current-card').click();await s.flush();assert.ok(pick(s,'[data-action="continue-round"]'));assert.equal(pick(s,'dialog button[data-target]'),null);
  s.actions.pomodoroContinue=id=>{s.calls.push(['pomodoroContinue',id]);s.state.rounds.push(round({id:'r2',index:1,planId:'p1',retryOf:id,targets:[targets[1]],elapsedMs:0}));s.state.continuationRoundId=null;return true;};
  pick(s,'[data-action="continue-round"]').click();await s.flush();assert.deepEqual(s.calls.at(-1),['pomodoroContinue','r1']);assert.equal(s.state.rounds[0].items[0].detail,'此前已完成');assert.equal(pick(s,'.ep-current-card').dataset.round,'r2');assert.equal(pick(s,'.ep-clock strong').textContent,'25:00');assert.ok(pick(s,'[data-action="pause"]'));
  const select=pick(s,'.ep-history select');assert.equal(select.options.length,2);select.value='r1';select.dispatchEvent(new s.w.Event('change'));await s.flush();assert.match(pick(s,'.ep-record').textContent,/此前已完成/);assert.equal(pick(s,'dialog button[data-target]'),null);assert.equal(pick(s,'[data-action="pause"]'),null);assert.equal(pick(s,'[data-action="restart-round"]'),null);
 }finally{s.close();}
});

test('history is a separate read-only selector preserving unrelated rounds and retry chains',async()=>{
 const first=round({planId:'p1',phase:'finished',endReason:'timeout',elapsedMs:3000000,targets,createdAt:1800000000000,finishedAt:1800003000000,items:[{id:'old',title:'原学习内容',detail:'旧记录完整保留',newWord:true}]});
 const s=await setup([first,round({id:'r2',index:1,planId:'p1',retryOf:'r1',phase:'finished',endReason:'manual',targets}),round({id:'r3',index:2,planId:'p2',targets:plan.rounds[1].targets})],{plan});try{
  assert.equal(s.w.document.querySelectorAll('.ep-token').length,1);assert.equal(pick(s,'[data-round="r1"]'),null);
  const historyButton=pick(s,'[data-action="history"]');historyButton.focus();historyButton.click();await s.flush();
  const select=pick(s,'[aria-label="选择番茄学习记录"]');assert.equal(select.options.length,3);assert.equal(pick(s,'[data-action="pause"]'),null);assert.equal(pick(s,'dialog button[data-target]'),null);
  select.value='r1';select.dispatchEvent(new s.w.Event('change'));await s.flush();assert.match(pick(s,'.ep-attempt-time').textContent,/开始：.*结束：/);assert.equal(pick(s,'.ep-clock strong').textContent,'50:00');assert.match(pick(s,'.ep-record').textContent,/旧记录完整保留/);assert.equal(pick(s,'[data-action="restart-round"]'),null);
  select.value='r2';select.dispatchEvent(new s.w.Event('change'));await s.flush();assert.equal(pick(s,'[data-action="restart-round"]').disabled,true);
  pick(s,'.ep-close').click();await s.flush();assert.equal(s.w.document.activeElement,historyButton);assert.equal(s.w.document.body.style.overflow,'');
 }finally{s.close();}
});

test('legacy records and relearning remain accessible without listing old tomatoes',async()=>{
 const s=await setup([round({phase:'finished',endReason:'timeout',elapsedMs:3000000}),round({id:'r2',index:1,retryOf:'r1',phase:'finished',endReason:'manual'})]);try{
  assert.equal(s.w.document.querySelectorAll('.ep-token').length,0);assert.match(pick(s,'[data-action="start"]').textContent,/第 2 个番茄/);
  pick(s,'[data-action="history"]').click();await s.flush();assert.match(pick(s,'dialog h2').textContent,/第 1 个番茄/);assert.equal(pick(s,'.ep-history select').options.length,2);
  s.actions.pomodoroRestart=id=>{s.calls.push(['pomodoroRestart',id]);s.state.rounds.push(round({id:'r3',index:2,retryOf:id,elapsedMs:0}));return true;};
  pick(s,'[data-action="restart-round"]').click();await s.flush();assert.deepEqual(s.calls.at(-1),['pomodoroRestart','r2']);assert.equal(s.w.document.querySelectorAll('.ep-token').length,1);assert.equal(pick(s,'.ep-clock strong').textContent,'25:00');assert.ok(pick(s,'[data-action="pause"]'));
 }finally{s.close();}
});

test('targets retain expansion across ticks, require saved events and close before navigation',async()=>{
 const s=await setup([round({planId:'p1',targets,items:[{id:'record1',eventId:'word:w1',title:'friendship'}]})],{plan,nextPlanId:'p2'});try{
  pick(s,'.ep-current-card').click();await s.flush();assert.doesNotMatch(pick(s,'[data-target="t1"]').textContent,/已完成/);
  s.state.rounds[0].items[0].newWord=true;await s.flush();const detail=pick(s,'.ep-targets details');detail.open=false;s.state.rounds[0].elapsedMs+=1000;await s.flush();assert.equal(detail.open,false);assert.match(pick(s,'[data-target="t1"]').textContent,/已完成/);assert.match(pick(s,'.ep-goal strong').textContent,/1 \/ 2/);
  pick(s,'dialog [data-target="t2"]').click();await s.flush();assert.deepEqual(s.calls.at(-1),['open','t2',false,'p1']);
  s.state.rounds[0].phase='break';await s.flush();pick(s,'.ep-current-card').click();await s.flush();assert.equal(pick(s,'.ep-targets button[data-target]'),null);
 }finally{s.close();}
});

test('pause, resume, overtime and dialog focus survive updates without resetting report expansion',async()=>{
 const s=await setup([round({items:[{id:'word1',kind:'word',title:'friendship',detail:'七次默写完成',newWord:true}]})]);try{
  const opener=pick(s,'.ep-current-card');opener.focus();opener.click();await s.flush();const d=pick(s,'dialog');assert.ok(d.open);assert.equal(s.w.document.body.style.overflow,'hidden');
  const detail=pick(s,'.ep-record');detail.open=true;s.state.rounds[0].elapsedMs+=1000;await s.flush();assert.equal(detail.open,true);
  pick(s,'[data-action="pause"]').click();await s.flush();assert.equal(s.calls.at(-1),'pomodoroPause');s.state.rounds[0].pauseUntil=Date.now()+300000;s.state.rounds[0].goal=8;await s.flush();assert.match(d.textContent,/1 \/ 8/);pick(s,'[data-action="resume"]').click();await s.flush();assert.equal(s.calls.at(-1),'pomodoroResume');
  s.state.rounds[0].elapsedMs=1501000;await s.flush();assert.equal(pick(s,'.ep-current-clock').textContent,'+00:01');assert.ok(pick(s,'.ep-current-card.overtime'));
  d.dispatchEvent(new s.w.Event('cancel',{cancelable:true}));await s.flush();assert.equal(d.open,false);assert.equal(s.w.document.body.style.overflow,'');assert.equal(s.w.document.activeElement,opener);
  opener.click();await s.flush();d.dispatchEvent(new s.w.MouseEvent('click',{bubbles:true}));await s.flush();assert.equal(d.open,false);
  opener.click();await s.flush();s.unmount();assert.equal(s.w.document.body.style.overflow,'');
 }finally{s.close();}
});

test('failed start and continuation stay visible and retryable without advancing',async()=>{
 const s=await setup([],{plan,nextPlanId:'p1'});try{
  pick(s,'.ep-current-card').click();await s.flush();s.actions.pomodoroStart=()=>{s.state.error='保存失败';return false;};pick(s,'[data-action="begin-round"]').click();await s.flush();assert.ok(pick(s,'dialog[open]'));assert.match(pick(s,'dialog').textContent,/保存失败/);assert.equal(pick(s,'.ep-current-card').dataset.round,'p1');
  s.state.error='';s.state.rounds.push(round({planId:'p1',phase:'finished',endReason:'timeout',elapsedMs:3000000,targets}));s.state.continuationRoundId='r1';await s.flush();pick(s,'.ep-current-card').click();await s.flush();
  s.actions.pomodoroContinue=()=>Promise.reject(Error('续学保存失败'));pick(s,'[data-action="continue-round"]').click();await s.flush();assert.match(pick(s,'dialog').textContent,/续学保存失败/);assert.equal(s.state.rounds.length,1);assert.ok(pick(s,'.ep-current-card.expired'));assert.equal(pick(s,'[data-action="start"]'),null);
  pick(s,'[data-action="retry"]').click();await s.flush();assert.equal(s.calls.at(-1),'pomodoroRetry');
 }finally{s.close();}
});

test('manual end keeps its report open and does not call incomplete targets completed',async()=>{
 const s=await setup([round({planId:'p1',targets})],{plan,nextPlanId:'p2'});try{
  pick(s,'.ep-current-card').click();await s.flush();pick(s,'[data-action="end-round"]').click();await s.flush();assert.deepEqual(s.calls.at(-1),['pomodoroEnd','r1']);
  Object.assign(s.state.rounds[0],{phase:'finished',endReason:'manual'});s.state.continuationRoundId='r1';await s.flush();assert.ok(pick(s,'dialog[open]'));assert.ok(pick(s,'[data-action="continue-round"]'));assert.equal(pick(s,'[data-action="end-round"]'),null);assert.equal(pick(s,'dialog button[data-target]'),null);assert.equal(pick(s,'[data-round="p2"]'),null);
  Object.assign(s.state.rounds[0],{endReason:'timeout',elapsedMs:3000000});await s.flush();assert.match(pick(s,'dialog').textContent,/50 分钟上限/);assert.match(pick(s,'.ep-current-card').textContent,/待继续/);assert.match(pick(s,'.ep-current-card').getAttribute('aria-label'),/未完成目标待继续/);
 }finally{s.close();}
});

test('legacy start errors are visible and retryable without creating a fake round',async()=>{
 const s=await setup();try{
  s.actions.pomodoroStart=()=>Promise.reject(new Error('保存失败'));pick(s,'[data-action="start"]').click();await s.flush();assert.match(s.w.document.body.textContent,/保存失败/);assert.equal(s.state.rounds.length,0);assert.equal(pick(s,'dialog[open]'),null);pick(s,'[data-action="retry"]').click();await s.flush();assert.equal(s.calls.at(-1),'pomodoroRetry');
 }finally{s.close();}
});
