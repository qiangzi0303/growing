import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';

test('compiled physics wrong bank filters locally and uses the original practice and assisted-detail actions',async()=>{
 const component=fileURLToPath(new URL('../src/PhysicsWrongBank.vue',import.meta.url));
 const result=await build({root:fileURLToPath(new URL('..',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'physics-wrong-fixture',enforce:'pre',resolveId:id=>id.endsWith('physics-wrong-fixture')?'\0physics-wrong-fixture':null,load:id=>id==='\0physics-wrong-fixture'?`import {createApp} from 'vue';import C from ${JSON.stringify(component)};export const mount=props=>createApp(C,props);`:null}],build:{write:false,minify:false,lib:{entry:'physics-wrong-fixture',name:'PhysicsWrongTest',formats:['iife']}},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const code=(Array.isArray(result)?result:[result]).flatMap(r=>r.output).find(o=>o.type==='chunk').code;
 const dom=new JSDOM('<div id="root"></div>',{url:'https://course.test/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});w.eval(code);
 const items=[0,1].map(i=>({id:'q'+i,questionId:'q'+i,nodeId:'phy-'+i,wrongCount:i?1:3,nodeTitle:i?'光的反射':'平面镜成像',prompt:'请判断物理规律',type:'choice',options:['正确规律','错误规律'],answer:0,explanation:'依据题设条件判断。',result:{choice:1,passed:false},source:{title:'课程应用练习'}}));
 const calls=[],errors=[];let allow=false;
 const app=w.PhysicsWrongTest.mount({items,photoHref:'/?unit=physics-8a-02&wrong=1#question-bank',actions:{wrongQuestion:q=>calls.push(['practice',q.questionId,q.nodeId]),wrongHelp:q=>(calls.push(['help',q.questionId]),allow)}});
 app.config.errorHandler=e=>errors.push(e.message);app.mount(w.document.querySelector('#root'));
 const tick=()=>new Promise(resolve=>setTimeout(resolve,30));await tick();
 try{
  assert.equal(w.document.querySelectorAll('.wrong-question').length,2);assert.equal(w.document.querySelectorAll('.selected-wrong').length,2);
  assert.equal(w.document.querySelector('.physics-wrong-bank a').getAttribute('href'),'/?unit=physics-8a-02&wrong=1#question-bank');
  w.document.querySelector('.question-help-trigger').click();await tick();assert.equal(w.document.querySelector('[aria-label="题目详情"]'),null,'failed assistance save does not reveal answers');
  allow=true;w.document.querySelector('.question-help-trigger').click();await tick();
  const details=w.document.querySelector('[aria-label="题目详情"]');assert.ok(details);assert.ok(details.textContent.indexOf('考核知识点')<details.textContent.indexOf('解析'));assert.match(details.textContent,/课程应用练习/);
  w.document.querySelector('[aria-label="关闭题目详情"]').click();await tick();
  [...w.document.querySelectorAll('button')].find(b=>b.textContent==='重新作答').click();assert.deepEqual(calls.at(-1),['practice','q0','phy-0']);
  const filter=w.document.querySelector('select');filter.value='phy-1';filter.dispatchEvent(new w.Event('change',{bubbles:true}));await tick();
  assert.equal(w.document.querySelectorAll('.wrong-question').length,1);assert.equal(w.document.querySelector('.wrong-question').dataset.questionId,'q1');
  w.document.querySelector('.question-help-trigger').click();await tick();
  const hint=w.document.querySelector('[aria-label="题目详情"]');assert.match(hint.textContent,/考核知识点/);assert.match(hint.textContent,/做错\s*1\s*次/);assert.doesNotMatch(hint.textContent,/正确规律|依据题设条件判断|解析/);
  assert.doesNotMatch(w.document.querySelector('.physics-wrong-bank').textContent,/上一个知识点|下一个知识点|图文讲解|闭卷复述/);assert.deepEqual(errors,[]);
 }finally{app.unmount();w.close();}
});
