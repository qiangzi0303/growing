import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';

const tick=()=>new Promise(resolve=>setTimeout(resolve,30));
for(const subject of ['math','physics'])test(subject+' handwriting renders the two- or three-mistake threshold supplied by its original scope',async()=>{
 const component=fileURLToPath(new URL('../src/StudentHandwriting.vue',import.meta.url));
 const result=await build({root:fileURLToPath(new URL('..',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'writing-help-test',enforce:'pre',resolveId:id=>id.endsWith('writing-help-test')?'\0writing-help-test':null,load:id=>id==='\0writing-help-test'?`import {createApp} from 'vue';import Component from ${JSON.stringify(component)};export const mount=controller=>createApp(Component,{controller});`:null}],build:{write:false,lib:{entry:'writing-help-test',name:'WritingHelpTest',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const code=(Array.isArray(result)?result:[result]).flatMap(item=>item.output).find(item=>item.type==='chunk').code;
 const dom=new JSDOM('<main id="root"></main>',{runScripts:'outside-only',pretendToBeVisual:true,url:'https://course.test/'}),w=dom.window;w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});w.eval(code);
 const state={kind:'handwriting',tasks:[{id:'source',question:{id:'source',bankRevision:'test',type:'solution',answer:'秘密答案42',explanation:'秘密解析过程',knowledgePoints:['二次根式有意义条件']}}],task:'source',prompt:'计算这道题',knowledge:'二次根式有意义条件',questionReview:{incorrect:true,wrongCount:1},records:[],grades:[{at:'2026-12-02T00:00:00.000Z',score:70,feedback:'泄露答案42',details:'<p>泄露推导42</p>',current:true}],page:0,pageCount:1,key:'original',backHref:'#',hasOriginal:true};
 state.subject=subject;state.application=true;
 let update;const errors=[],controller={snapshot:()=>state,subscribe:fn=>(update=fn,()=>{}),actions:{attachCanvas(){},questionHelp(){return true;}}};
 const app=w.WritingHelpTest.mount(controller);app.config.errorHandler=e=>errors.push(e.message);app.mount(w.document.querySelector('#root'));await tick();
 try{
  for(const threshold of [2,3])for(const count of [0,1,2,3]){
   state.answerUnlockCount=threshold;
   state.questionReview={incorrect:count>0,wrongCount:count};update({...state});await tick();
   assert.doesNotMatch(w.document.querySelector('.student-handwriting').textContent,/秘密答案|秘密解析|泄露/);
   w.document.querySelector('.question-help-trigger').click();await tick();
   const popup=w.document.querySelector('[aria-label="题目详情"]');assert.match(popup.textContent,new RegExp(count+'\\s*次'));assert.match(popup.textContent,/二次根式有意义条件/);
   assert.equal(!!popup.querySelector('.question-help-answer'),count>=threshold);assert.equal(!!popup.querySelector('.question-help-explanation'),count>=threshold);
   if(count>=threshold)assert.deepEqual([...popup.querySelectorAll('section h3')].map(e=>e.textContent),['考核知识点','答案','解析','题目来源']);
   popup.querySelector('[aria-label="关闭题目详情"]').click();await tick();
  }
  assert.deepEqual(errors,[]);
 }finally{app.unmount();w.close();}
});
