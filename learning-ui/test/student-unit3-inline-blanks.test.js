import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';
import {blankLayout} from '../src/inline-blanks.js';

const require=createRequire(import.meta.url),base=new URL('../../app/src/main/assets/web/',import.meta.url);
const tick=()=>new Promise(resolve=>setTimeout(resolve,10));
const key='wordops_8A_unit3';

test('Unit3 real fill questions edit only in their prompt, preserve phrases and use existing grading/storage',async()=>{
 const component=fileURLToPath(new URL('../src/StudentUnit3Course.vue',import.meta.url));
 const result=await build({root:fileURLToPath(new URL('..',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'unit3-inline-entry',enforce:'pre',resolveId:id=>id.endsWith('unit3-inline-entry')?'\0unit3-inline-entry':null,load:id=>id==='\0unit3-inline-entry'?`import {createApp} from 'vue';import C from ${JSON.stringify(component)};export const mount=(el,controller)=>createApp(C,{controller}).mount(el);`:null}],build:{write:false,lib:{entry:'unit3-inline-entry',name:'Unit3InlineTest',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const output=(Array.isArray(result)?result:[result]).flatMap(r=>r.output),code=output.find(o=>o.type==='chunk').code;
 const html=await readFile(new URL('word-ops-unit3/index.html',base),'utf8');
 const dom=new JSDOM('<main id="root"></main>',{url:'https://unit3.test/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,d=w.document;
 w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 for(const source of ['data.js','word-details.js','exam-data.js','word-practice.js','study.js','word-efficiency.js','learning-time.js']){
  const script=[...html.matchAll(/<script\b[^>]*data-source="([^"]+)"[^>]*>([\s\S]*?)<\/script>/gi)].find(m=>m[1]===source);assert.ok(script,source);w.eval(script[2]);
 }
 for(const [name,file] of Object.entries({WordMasteryRules:'word-mastery-rules.js',GrowingRewards:'reward-engine.js',GrowingEnglishUnitScore:'english-unit-score.js',GrowingEnglishScore:'english-score.js',GrowingEnglishWordReview:'english-word-review.js'}))w[name]=require('../../app/src/main/assets/web/app-design/'+file);
 w.UnitRewards={register(){},update(){}};w.GrowingCourseSpeech={create:()=>({play(){},stop(){}})};w.GrowingCourseAI={request:async()=>'',info:()=>({configured:false})};w.SentenceDemo={units:{'english-8a-03':{topics:[]}}};
 w.eval(await readFile(new URL('app-design/student-unit3-course.js',base),'utf8'));w.eval(code);
 const c=w.GrowingStudentUnit3Course.create({storage:w.localStorage});w.Unit3InlineTest.mount(d.querySelector('#root'),c);
 const input=()=>d.querySelector('h2 .inline-blank-input');
 async function enter(value){const el=input();el.value=value;el.dispatchEvent(new w.Event('input',{bubbles:true}));await tick();return el;}
 try{
  const fills=w.UNIT3.questions.filter(q=>q.type==='fill');assert.equal(fills.length,183);
  for(const q of fills){
   assert.equal(blankLayout(q.q).slots.length,1,q.id+' currently has exactly one answer slot');
   c.actions.startQuiz('single',q.id);await tick();
   assert.equal(d.querySelectorAll('.course-panel input').length,1,q.id);
   assert.ok(input().closest('form'),'Enter can still submit the existing quiz form');
   assert.equal(d.querySelector('.course-panel .van-field'),null);
  }
  const phrase=fills.find(q=>q.answer.includes('in order to'));assert.ok(phrase);
  c.actions.startQuiz('single',phrase.id);await tick();
  const first=await enter('in order to');first.focus();
  assert.equal(c.snapshot().quiz.input,'in order to');assert.equal(input().value,'in order to');
  c.actions.quizInput('in order to');await tick();assert.equal(input(),first);assert.equal(d.activeElement,first);
  await enter('');assert.equal(c.snapshot().quiz.input,'');assert.ok(input().parentElement.classList.contains('is-empty'));
  c.actions.quizInput('in order to');await tick();assert.equal(input().value,'in order to');
  d.querySelector('.course-panel form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await tick();
  assert.equal(c.snapshot().quiz.correct,true);assert.equal(c.snapshot().quiz.score,1);assert.ok(input().disabled);
  await enter('bad');assert.equal(c.snapshot().quiz.input,'in order to','disabled event does not alter controller');
  c.actions.retryQuiz();await tick();assert.equal(input().value,'');assert.equal(input().disabled,false);
  await enter('incorrect phrase');c.actions.submitQuiz();await tick();
  assert.equal(JSON.parse(w.localStorage.getItem(key)).wrongs[phrase.id].your,'incorrect phrase');
  c.actions.open('wrongbook');await tick();assert.match(d.querySelector('.course-panel').textContent,/incorrect phrase/);
  const restored=w.GrowingStudentUnit3Course.create({storage:w.localStorage});
  assert.equal(restored.snapshot().wrongs.find(q=>q.id===phrase.id).your,'incorrect phrase');restored.destroy();
  c.actions.startQuiz('single',w.UNIT3.questions.find(q=>q.type==='choice').id);await tick();
  assert.equal(d.querySelectorAll('.inline-blank-input').length,0);assert.ok(d.querySelector('.van-radio-group'));
  c.actions.feynman();await tick();assert.ok(d.querySelector('.recall-chat textarea'));assert.ok(d.querySelector('.recall-chat recall-voice'));assert.equal(d.querySelectorAll('.inline-blank-input').length,0);
 }finally{c.destroy();w.close();}
});
