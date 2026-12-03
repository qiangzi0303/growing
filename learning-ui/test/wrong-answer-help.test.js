import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),base=new URL('../../app/src/main/assets/web/app-design/',import.meta.url);
const tick=()=>new Promise(resolve=>setTimeout(resolve,30));

test('question help reveals only knowledge and the error count before the third wrong submission',async()=>{
 const component=fileURLToPath(new URL('../src/QuestionHelp.vue',import.meta.url));
 const result=await build({root:fileURLToPath(new URL('..',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'threshold-help',enforce:'pre',resolveId:id=>id.endsWith('threshold-help')?'\0threshold-help':null,load:id=>id==='\0threshold-help'?`import {createApp,h,reactive} from 'vue';import Component from ${JSON.stringify(component)};export function mount(el,initial){const state=reactive(initial);const app=createApp({render:()=>h(Component,state)});app.mount(el);return {app,state};}`:null}],build:{write:false,lib:{entry:'threshold-help',name:'ThresholdHelp',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const code=(Array.isArray(result)?result:[result]).flatMap(r=>r.output).find(f=>f.type==='chunk').code;
 const dom=new JSDOM('<div id="root"></div>',{url:'https://test.invalid',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});w.eval(code);
 const question={id:'radical',prompt:'求 xy 的值',answer:'D. 9',explanation:'两个根式分别约束 x，代入得到 xy=9。',explanationDiagram:'<div>完整解题图</div>',source:{title:'原题来源'},knowledgePoints:['二次根式与有意义条件']};
 const {app,state}=w.ThresholdHelp.mount(w.document.querySelector('#root'),{question,incorrect:true,wrongCount:1,reviewLayout:true});
 try{
  await tick();w.document.querySelector('.question-help-trigger').click();await tick();
  for(const count of [1,2,3]){
   state.wrongCount=count;await tick();const dialog=w.document.querySelector('[role=dialog]');
   assert.match(dialog.textContent,/二次根式与有意义条件/);assert.ok(dialog.textContent.includes(`已做错 ${count} 次`));
   assert.equal(!!dialog.querySelector('.question-help-answer'),count===3);
   assert.equal(!!dialog.querySelector('.question-help-explanation'),count===3);
   assert.equal(!!dialog.querySelector('.question-help-source'),count===3);
   if(count<3)assert.doesNotMatch(dialog.textContent,/D\. 9|代入得到|完整解题图|原题来源/);
  }
  state.incorrect=false;state.wrongCount=0;await tick();assert.match(w.document.querySelector('[role=dialog]').textContent,/D\. 9/);
  state.question={...question,id:'another'};await tick();assert.equal(w.document.querySelector('[role=dialog]'),null);
 }finally{app.unmount();w.close();}
});

test('diagnostic wrong counts survive new rounds and reload, and exclude uncertain or unsaved submissions',async()=>{
 for(const subject of ['math','physics']){
  const dom=new JSDOM('',{url:'https://test.invalid',runScripts:'outside-only'}),w=dom.window;
  w.GrowingKnowledge=require(fileURLToPath(new URL(subject+'-data.js',base)));
  w.GrowingDiagnosis=require(fileURLToPath(new URL('diagnosis-engine.js',base)));
  w.GrowingPanoramaLayout=require(fileURLToPath(new URL('panorama-layout.js',base)));
  w.eval(await readFile(new URL('student-knowledge.js',base),'utf8'));
  const chapter=w.GrowingKnowledge.chapters[0],records=new Map();let fail=false;
  const storage={getItem:key=>records.get(key)??null,setItem(key,value){if(fail)throw Error('quota');records.set(key,value);}};
  const create=()=>w.GrowingStudentKnowledgePage.create({subject,params:new w.URLSearchParams({chapter:chapter.id}),storage});
  let c=create();
  try{
   c.actions.prepare(c.model.targets.find(n=>n.total===2).id);c.actions.start();
   const q=c.model.question;
   fail=true;c.actions.answer((q.answer+1)%4);fail=false;assert.equal(c.model.asked,0);
   for(let round=1;round<=3;round++){
    while(c.model.question){const current=c.model.question;c.actions.answer(current.id===q.id?(current.answer+1)%4:null);}
    const evidence=c.model.report.evidence.flatMap(n=>n.attempts),answer=evidence.find(a=>a.qid===q.id);
    assert.equal(answer.wrongCount,round);assert.equal(answer.incorrect,true);
    assert.ok(evidence.filter(a=>a.qid!==q.id).every(a=>!a.incorrect&&a.wrongCount===0));
    c.destroy();c=create();assert.equal(c.model.report.evidence.flatMap(n=>n.attempts).find(a=>a.qid===q.id).wrongCount,round);
    if(round<3)c.actions.retry();
   }
  }finally{c.destroy();w.close();}
 }
});
