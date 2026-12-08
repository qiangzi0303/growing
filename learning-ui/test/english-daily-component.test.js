import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';
import data from '../src/english-daily-unit6.json' with {type:'json'};
import {ENGLISH_DAILY_KEY} from '../src/english-daily-practice.js';
const wait=ms=>new Promise(r=>setTimeout(r,ms??40));

test('compiled daily form keeps focus, draft and timer across visibility and reload, then locks graded answers',async()=>{
 const component=fileURLToPath(new URL('../src/EnglishDailyPractice.vue',import.meta.url));
 const result=await build({root:fileURLToPath(new URL('../',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'english-daily-test-entry',enforce:'pre',resolveId:id=>id.endsWith('english-daily-test-entry')?'\0english-daily-test-entry':null,load:id=>id==='\0english-daily-test-entry'?`import {createApp,ref,h} from 'vue';import Component from ${JSON.stringify(component)};export function mount(el,context){const visible=ref(true);const app=createApp({setup:()=>()=>h(Component,{context,visible:visible.value})});app.mount(el);return {app,visible};}`:null}],build:{write:false,lib:{entry:'english-daily-test-entry',name:'EnglishDailyTest',fileName:'english-daily-test',cssFileName:'english-daily-test',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const code=(Array.isArray(result)?result:[result]).flatMap(r=>r.output).find(r=>r.type==='chunk').code;
 const dom=new JSDOM('<div id="root"></div>',{url:'https://learn.test/english-course.html',runScripts:'dangerously',pretendToBeVisual:true}),w=dom.window;
 w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});w.HTMLElement.prototype.scrollIntoView=function(){};
 w.eval(code);let time=Date.now();const context={unitId:'english-8a-06',storage:w.localStorage,now:()=>time,active:()=>true,request:async()=>{throw Error('Unexpected AI call');}};
 let mounted=w.EnglishDailyTest.mount(w.document.querySelector('#root'),context);
 const button=text=>[...w.document.querySelectorAll('button')].find(b=>b.textContent.trim()===text);
 const stored=()=>JSON.parse(w.localStorage.getItem(ENGLISH_DAILY_KEY)).attempts.at(-1);
 try{
  await wait();assert.equal(w.document.querySelectorAll('.english-daily input').length,14);assert.equal(w.document.querySelectorAll('.english-daily textarea').length,6);
  assert.ok([...w.document.querySelectorAll('.english-daily input,.english-daily textarea')].every(el=>el.disabled));
  button('开始作答').click();await wait();
  const first=w.document.querySelector('.english-daily input');first.focus();first.value='sho';first.dispatchEvent(new w.Event('input',{bubbles:true}));time+=3000;await wait(1100);
  assert.equal(w.document.activeElement,first);assert.equal(first.value,'sho');
  mounted.visible.value=false;await wait();assert.equal(w.document.querySelector('.english-daily').style.display,'none');
  time+=2000;mounted.visible.value=true;await wait(1100);assert.equal(first.value,'sho');assert.match(w.document.querySelector('[role=timer]').textContent,/14:55/);
  const startedAt=stored().startedAt;mounted.app.unmount();mounted=w.EnglishDailyTest.mount(w.document.querySelector('#root'),context);await wait();
  assert.equal(w.document.querySelector('.english-daily input').value,'sho');assert.equal(stored().startedAt,startedAt);
  for(const q of data.sets[0])for(const item of q.items){const input=w.document.querySelector(`[data-item="${item.id}"] input,[data-item="${item.id}"] textarea`);input.value=item.answer;input.dispatchEvent(new w.Event('input',{bubbles:true}));await wait();}
  button('提交并统一批改').click();await wait();assert.ok(button('提交批改'));button('提交批改').click();await wait(150);
  assert.equal(stored().score,10);assert.equal(stored().status,'graded');assert.equal(stored().automatic,false);
  assert.equal(w.document.querySelectorAll('.ed-feedback details').length,20);assert.ok([...w.document.querySelectorAll('.english-daily input,.english-daily textarea')].every(el=>el.disabled));
  assert.ok(button('重新生成').disabled);assert.equal(w.document.querySelector('.english-daily-print input'),null);assert.ok(!w.document.querySelector('.english-daily-print').textContent.includes('shower'));
 }finally{mounted.app.unmount();w.close();}
});
