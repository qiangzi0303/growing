import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';
import {dailyQuestions,dailyStorageKey,LIMIT,GRACE} from '../src/math-daily-practice.js';

const require=createRequire(import.meta.url);
const folder='../../app/src/main/assets/web/app-design/';
const bank=require(folder+'trial-source-bank.js').bank('math-8a-04')||require(folder+'math-source-bank.js').bank('math-8a-04');
const questions=dailyQuestions(bank);

test('compiled daily UI isolates mounted nodes, forwards selection context and preserves background deadlines',async()=>{
 const component=fileURLToPath(new URL('../src/StudentMathCourse.vue',import.meta.url));
 // Isolate the UI contract from catalogs being independently edited and audited.
 const result=await build({root:fileURLToPath(new URL('..',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{
  name:'daily-component-contract',enforce:'pre',
  resolveId(id){if(id.endsWith('math-daily-all.js'))return '\0daily-selector-contract';if(id.endsWith('daily-component-entry'))return '\0daily-component-entry';},
  load(id){if(id==='\0daily-selector-contract')return 'export const mathDailyQuestions=(...args)=>window.selectDailyFixture(...args); export const selectMathDailyQuestions=(...args)=>window.retryDailyFixture(...args);';
   if(id==='\0daily-component-entry')return `import {createApp} from 'vue';import Component from ${JSON.stringify(component)};export const app=controller=>createApp(Component,{controller});`;}
 }],define:{'process.env.NODE_ENV':JSON.stringify('production')},build:{write:false,minify:false,lib:{entry:'daily-component-entry',name:'DailyUITest',formats:['iife']}}});
 const code=(Array.isArray(result)?result:[result]).flatMap(r=>r.output).find(r=>r.type==='chunk').code;
 const dom=new JSDOM('<div id="root"></div>',{runScripts:'dangerously',pretendToBeVisual:true,url:'https://learn.test/math-course.html'}),w=dom.window;
 const errors=[],ticks=new Map(),selected=[];let time=Date.parse('2026-12-08T08:00:00+08:00'),listener,app;
 const settle=()=>new Promise(r=>setTimeout(r,35));
 const nodes=[{id:'coordinates',title:'有序数对与坐标'},{id:'translation',title:'坐标平移'},{id:'symmetry',title:'配置缺口'}];
 const state={kind:'course',subject:'math',subjectName:'数学',chapter:{id:'math-8a-04',title:'平面直角坐标系',nodes},node:nodes[0],selected:nodes[0].id,view:'home',tab:'daily',read:0,record:{self:[],attempts:[],draft:''},practice:{choices:{},completed:0,total:10,busy:false},questions:[]};
 const dailyPractices=Object.fromEntries(nodes.map(n=>[n.id,{subject:'math',unitId:state.chapter.id,nodeId:n.id,title:n.title,key:dailyStorageKey(state.chapter.id,n.id),storage:w.localStorage,bank,now:()=>time}]));
 const controller={snapshot:()=>state,dailyPractices,subscribe:fn=>(listener=fn,()=>{}),destroy(){},actions:new Proxy({tab(value){state.tab=value;listener({...state});}},{get:(t,k)=>t[k]||(()=>{})})};
 const choose=async id=>{state.selected=id;state.node=nodes.find(n=>n.id===id);state.tab='daily';listener({...state});await settle();};
 const visible=()=>[...w.document.querySelectorAll('.math-daily')].find(e=>e.style.display!=='none');
 const button=(root,label)=>[...root.querySelectorAll('button')].find(b=>b.textContent===label);
 const record=id=>JSON.parse(w.localStorage.getItem(dailyPractices[id].key)).attempts.at(-1);
 try{
  w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});w.Date.now=()=>time;
  w.setInterval=fn=>{const id=ticks.size+1;ticks.set(id,fn);return id;};w.clearInterval=id=>ticks.delete(id);
  w.GrowingHandwriting=require(folder+'handwriting-core.js');
  w.HTMLCanvasElement.prototype.setPointerCapture=()=>{};
  w.HTMLCanvasElement.prototype.getContext=()=>({clearRect(){},save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){},getImageData:()=>({data:[0,0,0,255]})});
  w.GrowingHandwritingAI={textPages:t=>[t],answerPages:async()=>['fixture-page'],request:async({pages})=>
   pages[0].startsWith('选择 ')?{score:0,feedback:'选项错误'}:{score:100,feedback:'作答正确，符合题目要求'}};
  w.selectDailyFixture=(receivedBank,figure,context)=>{selected.push(context.nodeId);assert.equal(receivedBank,bank);assert.equal(typeof figure,'function');if(context.nodeId==='symmetry')throw Error('尚缺已核准的基础填空题');return questions;};
  let retryContext;
  w.retryDailyFixture=async(receivedBank,attempts,options)=>{assert.equal(receivedBank,bank);assert.equal(attempts.length,1);retryContext=options.context;throw Error('测试题池已用完');};
  w.eval(code);app=w.DailyUITest.app(controller);app.config.errorHandler=e=>errors.push(e.message);app.mount(w.document.querySelector('#root'));await settle();
  assert.deepEqual(selected,['coordinates']);assert.equal(visible().getAttribute('aria-label'),'有序数对与坐标每日一练');
  assert.equal(w.localStorage.length,0);button(visible(),'开始作答').click();await settle();
  assert.equal(visible().querySelector('.daily-feedback'),null);
  visible().querySelectorAll('[role=radio]')[1].click();await settle();visible().querySelectorAll('[role=radio]')[1].click();await settle();assert.equal(record('coordinates').answers[questions[0].id].value,null);
  visible().querySelectorAll('[role=radio]')[(questions[0].answer+1)%questions[0].options.length].click();await settle();
  const input=visible().querySelector('input');input.value='20';input.dispatchEvent(new w.Event('input',{bubbles:true}));await settle();
  button(visible(),'手写答案').click();await settle();
  const canvas=w.document.querySelector('.daily-writing canvas');canvas.getBoundingClientRect=()=>({left:0,top:0,width:100,height:100});
  canvas.dispatchEvent(new w.MouseEvent('pointerdown',{button:0,clientX:10,clientY:20,bubbles:true}));
  time+=60000;await choose('translation');
  assert.equal(record('coordinates').answers[questions[2].id].doc.unitId,'math-8a-04');assert.equal(record('coordinates').answers[questions[2].id].doc.prompt,questions[2].prompt);
  assert.equal(w.document.querySelector('.daily-writing'),null);assert.equal(visible().getAttribute('aria-label'),'坐标平移每日一练');
  assert.equal(visible().querySelector('input').value,'');button(visible(),'开始作答').click();await settle();
  const otherInput=visible().querySelector('input');otherInput.value='99';otherInput.dispatchEvent(new w.Event('input',{bubbles:true}));await settle();
  assert.equal(w.document.querySelectorAll('.math-daily').length,2);assert.equal(w.document.querySelectorAll('.daily-print-sheet').length,1);assert.match(w.document.querySelector('.daily-print-sheet h1').textContent,/坐标平移/);
  time+=LIMIT-60000;for(const tick of ticks.values())tick();await settle();
  assert.ok([...w.document.querySelectorAll('.daily-time-warning')].every(e=>e.style.display==='none'),'a hidden node must not show its warning over the active node');
  time+=GRACE;for(const tick of ticks.values())tick();await settle();
  assert.equal(record('coordinates').status,'graded');assert.equal(record('coordinates').automatic,true);assert.equal(record('translation').status,'running');
  assert.equal(w.document.querySelector('[data-step=daily] .daily-tomato'),null);
  await choose('coordinates');assert.equal(visible().querySelector('input').value,'20');assert.match(w.document.querySelector('[data-step=daily] .daily-tomato').getAttribute('aria-label'),/坏番茄/);
  const [wrong,right,,miss]=visible().querySelectorAll('.daily-feedback');
  assert.match(wrong.querySelector('strong').textContent,/答错.*0 \/ 2分/);
  assert.equal(wrong.querySelector('details').open,true);
  assert.equal(wrong.querySelector('details p').textContent,'ABCD'[questions[0].answer]);
  assert.ok(wrong.querySelector('details p:last-child').textContent.trim());
  assert.doesNotMatch(wrong.textContent,/选项错误/);
  assert.equal(miss.querySelector('details').open,true);
  assert.ok(miss.querySelector('details p:last-child').textContent.trim());
  assert.equal(right.querySelector('details').open,false);
  assert.match(right.querySelector('strong').textContent,/答对.*2 \/ 2分/);
  assert.doesNotMatch(right.textContent,/作答正确/);
  assert.match(record('coordinates').results[questions[1].id].feedback,/作答正确/);
  button(visible(),'重新生成').click();await settle();assert.equal(retryContext.nodeId,'coordinates');assert.equal(retryContext.unitId,'math-8a-04');
  await choose('symmetry');assert.match(visible().querySelector('[role=alert]').textContent,/尚缺已核准/);assert.equal(button(visible(),'开始作答').disabled,true);assert.equal(visible().querySelectorAll('.daily-question').length,0);
  assert.equal(w.document.querySelector('[data-step=daily] .daily-tomato'),null);assert.equal(w.localStorage.getItem(dailyPractices.symmetry.key),null);
  assert.deepEqual(selected,['coordinates','translation','symmetry']);assert.deepEqual(errors,[]);
 }finally{app?.unmount();w.close();}
});
