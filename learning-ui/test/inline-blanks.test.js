import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';
import {blankLayout,blankValues,blankAnswer,hasPrintedBlanks} from '../src/inline-blanks.js';
const require=createRequire(import.meta.url);

test('八下密度题的单位和输入位置分别保留',()=>{
 const result=blankLayout('密度是________ g/cm³，质量是________ g。',{html:s=>s});
 assert.equal(result.slots.length,2);
 assert.match(result.html,/GROWINGBLANK0END\s*g\/cm³/);
 assert.match(result.html,/GROWINGBLANK1END/);
});

test('mixed solutions expose only printed blanks and preserve other subquestions',()=>{
 const q=require('../../app/src/main/assets/web/app-design/trial-source-bank.js').bank('math-8a-04').questions.find(q=>q.id==='ms26-19-22-1');
 assert.ok(hasPrintedBlanks(q.prompt));assert.equal(blankLayout(q.prompt,undefined,{onlyPrinted:true}).slots.length,2);
 for(const prompt of ['(1)画图；(2)证明。','x   y','坐标（ ）','\\(x=\\underline{AB}\\)'])assert.equal(blankLayout(prompt,undefined,{onlyPrinted:true}).slots.length,0);
 assert.equal(blankLayout('\\(x=\\underline{\\quad}\\)，然后说明理由。',undefined,{onlyPrinted:true}).slots.length,1);
});

test('blank positions cover source-paper whitespace, formulas, coordinates and initial-letter clues',()=>{
 for(const [prompt,count] of [
  ['若\\(m=\\)         ．',1],['音色是　      　，频率是　   Hz。',2],
  ['镜中的像高　　　　　 m，大小　　　　 。',2],['坐标为（______，______）。',2],
  ['\\(x_{ 1 }  +x_{ 2 }=\\underline{\\quad}\\)，结果为___。',2],
  ['\n    第一小问：计算结果为____。',1],['The weather gets w____.',1],
  ['填出结果。',1],['\\(x^2+  y^2\\)的结果为___。',1],
  ['It is __58__ ______ (birth). And ___59___ (be).',2],['  48  we learn, we get  49  .',2],
  ['\\(CN=\\) ；长度为 ．',2],['[39] and [40]',2]
  ,['分解因式：（1）\\(2xy+2yz\\)；（2）\\(a^3-a\\)。',2]
  ,['从方框中选词填空。\nmoreover    look forward to    different\nI see  55  things. And 56.____ it.\n55._______ 56._______',2]
 ])assert.equal(blankLayout(prompt).slots.length,count,prompt);
 assert.equal(blankLayout('health will change for the w____.').slots[0].prefix,'w');
 assert.equal(blankLayout('coordinates（___，___）').coordinate,true);
 assert.equal(blankLayout('We use____.').html.startsWith('We useGROWINGBLANK'),true);
});

test('multiple blanks round-trip original storage formats without splitting coordinates or losing old text',()=>{
 assert.deepEqual(blankValues('(1,5);2或8',2),['(1,5)','2或8']);
 assert.deepEqual(blankValues('2,3;4',2),['2,3','4']);
 assert.deepEqual(blankValues('声源处，响度',2),['声源处','响度']);
 assert.deepEqual(blankValues('\\((6/5,8/5)\\)',2,true),['6/5','8/5']);
 assert.equal(blankAnswer(['6/5','8/5'],true),'(6/5,8/5)');
 assert.equal(blankAnswer(['','响度']),'；响度'.replace('；',';'));
 assert.equal(blankAnswer([' ','']), '');
 assert.deepEqual(blankValues('old answer with spaces',2),['old answer with spaces','']);
});

test('reviewed English groups have exactly one inline input per source blank, excluding word banks and answer sheets',()=>{
 const J=require('../../app/src/main/assets/web/app-design/jiangnanhui-source-bank.js');let count=0;
 for(let unit=1;unit<=8;unit++)for(const q of J.bank('english-8a-0'+unit)?.questions||[]){
  if(q.originalType!=='fill'||q.type!=='solution')continue;
  const range=q.id.match(/-(?:[AB])?(\d{1,2})-(\d{1,2})$/);if(!range)continue;
  assert.equal(blankLayout(q.prompt).slots.length,Number(range[2])-Number(range[1])+1,q.id);count++;
 }
 assert.ok(count>=34);
});

test('inline serialization is accepted by the existing math and physics graders',()=>{
 const dir='../../app/src/main/assets/web/app-design/',B=require(dir+'math-source-bank.js'),A=require(dir+'math-source-answer.js'),J=require(dir+'jiangnanhui-source-bank.js');
 assert.equal(A.check(B.get('ms26-13-2-3'),blankAnswer(['6/5','8/5'],true)).verdict,'correct');
 const multi=J.bank('math-8a-04').questions.find(q=>q.id==='jnh-168587-q11');
 assert.ok(multi);assert.equal(A.check(multi,blankAnswer(['8','2±√3'])).verdict,'correct');
 const coord=J.bank('math-8a-04').questions.find(q=>q.id==='jnh-168587-q12');
 assert.ok(coord);assert.equal(A.check(coord,blankAnswer(['(1,5)','2或8'])).verdict,'correct');
 const physics=require(dir+'trial-source-bank.js').bank('physics-8a-01').questions.find(q=>q.id==='jnh26-168579-13');
 assert.equal(A.check(physics,blankAnswer(['声源处','响度'])).verdict,'correct');
});

test('compiled source practice edits inline, restores drafts and keeps focus during controller updates',async()=>{
 const component=fileURLToPath(new URL('../src/MathSourcePractice.vue',import.meta.url));
 const result=await build({root:fileURLToPath(new URL('..',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'inline-test',enforce:'pre',resolveId:id=>id.endsWith('inline-test')?'\0inline-test':null,load:id=>id==='\0inline-test'?`import {createApp} from 'vue';import C from ${JSON.stringify(component)};export const mount=c=>createApp(C,{controller:c,reviewDetails:true});`:null}],build:{write:false,lib:{entry:'inline-test',name:'InlineTest',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const code=(Array.isArray(result)?result:[result]).flatMap(r=>r.output).find(o=>o.type==='chunk').code;
 const dom=new JSDOM('<main></main>',{runScripts:'outside-only',pretendToBeVisual:true,url:'https://example.test/'}),w=dom.window;
 w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});
 w.katex=require('../../platform-web/vendor/katex/katex.min.js');
 w.eval(await readFile(new URL('../../platform-web/math-format.js',import.meta.url),'utf8'));
 w.eval(code);
 let listener;const writes=[],errors=[];
 const q={id:'fill',type:'fill',topic:'coordinates',prompt:'点的坐标为（___，___），\\(\\frac{1}{2}\\)不变。',text:'(6/5,8/5)',photos:[]};
 const state={subject:'math',view:'application',mode:'application',questions:[q],nodes:[],enabled:true,total:1,busy:false};
 const controller={snapshot:()=>state,subscribe:fn=>(listener=fn,()=>{}),actions:{answer(id,value){writes.push({id,value});q.text=value;listener({...state});}}};
 const tick=()=>new Promise(r=>setTimeout(r,20));
 const app=w.InlineTest.mount(controller);app.config.errorHandler=e=>errors.push(e.message);app.mount(w.document.querySelector('main'));await tick();
 try{
  const fields=()=>[...w.document.querySelectorAll('.source-heading input')];
  assert.equal(fields().length,2);assert.deepEqual(fields().map(el=>el.value),['6/5','8/5']);
  assert.equal(w.document.querySelector('.fill-answer-row'),null);assert.equal(w.document.querySelector('textarea'),null);assert.ok(w.document.querySelector('.katex'));
  const first=fields()[0];first.focus();first.value='3';first.dispatchEvent(new w.Event('input',{bubbles:true}));await tick();
  assert.equal(q.text,'(3,8/5)');assert.equal(w.document.activeElement,first);assert.equal(fields()[0],first);
  listener({...state});await tick();assert.equal(fields()[1].value,'8/5');assert.equal(writes.length,1);
  q.text='(9,10)';listener({...state});await tick();assert.deepEqual(fields().map(el=>el.value),['9','10']);
  state.busy=true;listener({...state});await tick();assert.ok(fields().every(el=>el.disabled));
  first.value='bad';first.dispatchEvent(new w.Event('input',{bubbles:true}));await tick();assert.equal(q.text,'(9,10)');
  state.busy=false;q.prompt='声音通过　   传播，在　   中不能传播。';q.text='空气;真空';state.subject='physics';listener({...state});await tick();
  assert.deepEqual(fields().map(el=>el.value),['空气','真空']);
  fields()[0].value='';fields()[0].dispatchEvent(new w.Event('input',{bubbles:true}));await tick();assert.equal(q.text,';真空');
  fields()[1].value='';fields()[1].dispatchEvent(new w.Event('input',{bubbles:true}));await tick();assert.equal(q.text,'');
  q.prompt='He is h____.';q.text='honest';state.subject='english';listener({...state});await tick();
  assert.equal(fields().length,1);assert.equal(fields()[0].value,'honest');assert.match(fields()[0].getAttribute('aria-label'),/首字母 h/);
  q.prompt='填入公式：\\(x=\\underline{\\quad}\\)。';q.text='2';listener({...state});await tick();
  assert.equal(fields().length,1);assert.equal(fields()[0].value,'2');
  assert.equal(fields()[0].closest('[aria-hidden="true"]'),null);
  assert.equal(w.document.querySelector('.katex-mathml').getAttribute('aria-hidden'),'true');
  fields()[0].dispatchEvent(new w.CompositionEvent('compositionstart',{bubbles:true}));
  fields()[0].value='汉';fields()[0].dispatchEvent(new w.InputEvent('input',{bubbles:true,isComposing:true}));assert.equal(q.text,'2');
  fields()[0].dispatchEvent(new w.CompositionEvent('compositionend',{bubbles:true}));await tick();assert.equal(q.text,'汉');
  assert.deepEqual(errors,[]);
 }finally{app.unmount();dom.window.close();}
});
