import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';
import {createRequire} from 'node:module';

const tick=()=>new Promise(resolve=>setTimeout(resolve,30));
test('pilot math and physics hide source and solution behind a question help dialog without losing answers',async()=>{
 const component=fileURLToPath(new URL('../src/StudentMathCourse.vue',import.meta.url));
 const result=await build({root:fileURLToPath(new URL('..',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'help-test',enforce:'pre',resolveId:id=>id.endsWith('help-test')?'\0help-test':null,load:id=>id==='\0help-test'?`import {createApp} from 'vue';import Component from ${JSON.stringify(component)};export const mount=controller=>createApp(Component,{controller});`:null}],build:{write:false,lib:{entry:'help-test',name:'HelpTest',cssFileName:'question-help-test',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const code=(Array.isArray(result)?result:[result]).flatMap(item=>item.output).find(item=>item.type==='chunk').code;
 const dom=new JSDOM('<div id="root"></div>',{runScripts:'outside-only',pretendToBeVisual:true,url:'https://test.invalid'}),w=dom.window;
 w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});w.eval(code);
 const errors=[];let update;
 const q={id:'trial-q',type:'choice',level:'basic',prompt:'一次函数的斜率是多少？',options:['1','2'],answer:1,explanation:'由系数可知斜率为2。',source:{title:'2026真实试卷',year:2026,url:'https://szzx100.cn/Item/test.aspx',questionNumber:3},knowledgePoints:[{id:'slope',title:'一次函数的斜率'}],photos:[],history:[],uploads:[{key:'upload-one',status:'graded',updatedAt:'2026-11-30T00:00:00Z',photos:['https://test.invalid/answer.png'],grades:[{at:'2026-11-30T00:00:00Z',score:80,feedback:'批改反馈中的解题步骤不应出现在题面'}]}]};
 const state={kind:'course',subject:'math',chapter:{id:'math-8a-05',title:'一次函数',nodes:[{id:'slope',title:'斜率'}]},node:{id:'slope',title:'斜率'},selected:'slope',view:'home',tab:'practice',read:0,record:{attempts:[],draft:''},practice:{choices:{},completed:0,total:1,busy:false},questions:[q]};
 const actions=new Proxy({practiceChoice:(id,value)=>{state.practice.choices[id]=value;update({...state});}},{get:(target,key)=>target[key]||(()=>{})});
 const app=w.HelpTest.mount({snapshot:()=>state,actions,subscribe:fn=>(update=fn,()=>{}),destroy(){}});app.config.errorHandler=e=>errors.push(e.message);app.mount(w.document.querySelector('#root'));await tick();
 try{
  const main=w.document.querySelector('main');
  assert.doesNotMatch(main.textContent,/2026真实试卷|由系数可知斜率为2|批改反馈中的解题步骤/);
  assert.ok(main.querySelector('[aria-label="查看这次上传原稿"]'));
  const help=main.querySelector('[aria-label="查看题目来源、知识点与解析"]');assert.ok(help);
  w.document.querySelector('[role=radio]').click();await tick();
  help.focus();help.click();await tick();
  const popup=w.document.querySelector('[aria-label="题目详情"]');assert.ok(popup);
  assert.match(popup.textContent,/2026真实试卷/);assert.match(popup.textContent,/第 3 题/);assert.match(popup.textContent,/一次函数的斜率/);assert.match(popup.textContent,/B\. 2/);assert.match(popup.textContent,/由系数可知斜率为2/);
  assert.equal(state.practice.choices[q.id],0);
  popup.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await tick();
  assert.equal(w.document.querySelector('[role=radio]').getAttribute('aria-checked'),'true');
  state.practice.result={score:0,pending:0,saved:true,items:[{type:'choice',passed:false,unanswered:false}]};update({...state});await tick();
  assert.match(main.textContent,/答错/);assert.doesNotMatch(main.textContent,/正确答案|由系数可知斜率为2/);
  help.click();await tick();
  state.subject='physics';state.chapter={id:'physics-8a-01',title:'声现象',nodes:[{id:'sound',title:'声音的产生'}]};state.selected='sound';state.node={id:'sound',title:'声音的产生'};state.practice.result=null;
  state.questions=[{...q,id:'sound-q',prompt:'声音由什么产生？',source:{title:'<img src=x onerror=alert(1)>',url:'javascript:alert(1)'},knowledgePoints:[],explanation:'物体振动产生声音。'}];update({...state});await tick();
  const newHelp=main.querySelector('[aria-label="查看题目来源、知识点与解析"]');newHelp.click();await tick();
  const newPopup=w.document.querySelector('[aria-label="题目详情"]');assert.match(newPopup.textContent,/声音的产生/);assert.doesNotMatch(newPopup.textContent,/2026真实试卷/);assert.equal(newPopup.querySelector('img'),null);assert.equal(newPopup.querySelector('a'),null);
  newPopup.querySelector('[aria-label="关闭题目详情"]').click();await tick();
  state.questions=[{...q,id:'empty-answer',type:'solution',source:null,origin:'已核对的原题来源',answer:'  ',sourcePhoto:{paperTitle:'拍照试卷',number:1,answer:'这是学生作答，不是标准答案'}}];update({...state});await tick();
  main.querySelector('[aria-label="查看题目来源、知识点与解析"]').click();await tick();
  const emptyPopup=w.document.querySelector('[aria-label="题目详情"]');assert.match(emptyPopup.textContent,/已核对的原题来源/);assert.match(emptyPopup.textContent,/未提供答案/);assert.doesNotMatch(emptyPopup.textContent,/这是学生作答/);
  emptyPopup.querySelector('[aria-label="关闭题目详情"]').click();await tick();state.chapter={...state.chapter,id:'physics-8a-02'};update({...state});await tick();assert.match(main.textContent,/批改反馈中的解题步骤/);
  assert.deepEqual(errors,[]);
 }finally{app.unmount();w.close();}
});

test('English question list exposes details only after submission and keeps the dialog in the parent viewport',async()=>{
 const base=new URL('../../app/src/main/assets/web/app-design/',import.meta.url);
 const html=await readFile(new URL('english-point-scenes.html',base),'utf8');
 const dom=new JSDOM(html,{runScripts:'outside-only',pretendToBeVisual:true,url:'https://test.invalid/english-point-scenes.html?unit=english-8a-01&lesson=reading'}),w=dom.window;
 const parentViewport=new w.EventTarget();parentViewport.innerHeight=800;let frameTop=-1200;
 Object.defineProperty(w,'parent',{value:parentViewport});Object.defineProperty(w,'frameElement',{value:{getBoundingClientRect:()=>({top:frameTop,bottom:frameTop+2000,height:2000})}});Object.defineProperty(w,'innerHeight',{value:2000});
 w.matchMedia=()=>({matches:false,addEventListener(){}});w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};w.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');this.dispatchEvent(new w.Event('close'));};
 w.eval(await readFile(new URL('grammar-scenes/course-registry.js',base),'utf8'));
 for(const file of w.GrowingEnglishPointCourses.assets['english-8a-01'])w.eval(await readFile(new URL('grammar-scenes/'+file,base),'utf8'));
 const P=w.GrowingEnglishPointCourses.get('english-8a-01').practice,point=P.groups.reading[0],q=point.questions[0];
 q.source={title:'2025 Friendship 单元卷',year:2025,url:'https://szzx100.cn/Item/test.aspx',questionNumber:8};q.knowledgePoints=[{id:point.id,title:'人物品质与文本证据'}];
 w.eval(await readFile(new URL('grammar-scenes/unit5-study.js',base),'utf8'));
 try{
  const card=()=>w.document.querySelector('[data-question="'+q.id+'"].practice-question');
  const group=point.questions.filter(item=>item.passageId===q.passageId);
  assert.equal(w.document.querySelectorAll('.practice-question').length,2);
  assert.equal(card().querySelector('.question-help-trigger'),null);
  for(const item of group)item.answers.forEach((forms,i)=>{const input=card().querySelector('input[data-question="'+item.id+'"][data-blank="'+i+'"]');input.value=forms[0];input.dispatchEvent(new w.Event('input',{bubbles:true}));});
  assert.equal(card().querySelector('.question-help-trigger'),null);
  card().dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
  const help=card().querySelector('.question-help-trigger');assert.ok(help);
  help.click();const dialog=w.document.querySelector('dialog[open]');assert.ok(dialog);assert.match(dialog.textContent,/2025 Friendship 单元卷/);assert.match(dialog.textContent,/人物品质与文本证据/);assert.ok(dialog.textContent.includes(q.explanation));
  assert.ok(parseFloat(dialog.style.top)+frameTop>=0,'dialog header stays in the visible parent viewport');assert.ok(parseFloat(dialog.style.maxHeight)<=parentViewport.innerHeight,'dialog height fits the parent viewport');
  parentViewport.innerHeight=390;frameTop=-1400;parentViewport.dispatchEvent(new w.Event('resize'));
  assert.ok(parseFloat(dialog.style.top)+frameTop>=0);assert.ok(parseFloat(dialog.style.maxHeight)<=390);
  assert.deepEqual([...dialog.querySelectorAll('section h3')].map(el=>el.textContent),['考核知识点','答案','解析','题目来源']);
  dialog.querySelector('[aria-label="关闭题目详情"]').click();assert.equal(w.document.activeElement,help);
  assert.ok(!card().querySelector('.question-feedback').textContent.includes(q.explanation));
  assert.ok(!card().querySelector('.question-feedback').textContent.includes('正确答案是'));
  card().querySelector('[data-action="retry-question"]').click();assert.equal(card().querySelector('.question-help-trigger'),null);
  assert.equal(w.document.querySelector('#next'),null);
  assert.ok(!w.document.querySelector('main').textContent.includes('原创易错题'));
 }finally{w.close();}
});

test('English quizzes reveal details only after submission while diagnosis keeps its existing help entry',async()=>{
 const english=fileURLToPath(new URL('../src/StudentEnglishCourse.vue',import.meta.url)),knowledge=fileURLToPath(new URL('../src/StudentKnowledge.vue',import.meta.url));
 const result=await build({root:fileURLToPath(new URL('..',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'help-other',enforce:'pre',resolveId:id=>id.endsWith('help-other')?'\0help-other':null,load:id=>id==='\0help-other'?`import {createApp} from 'vue';import English from ${JSON.stringify(english)};import Knowledge from ${JSON.stringify(knowledge)};export const mount=(kind,controller)=>createApp(kind==='english'?English:Knowledge,{controller});`:null}],build:{write:false,lib:{entry:'help-other',name:'OtherHelpTest',cssFileName:'question-other-test',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const dom=new JSDOM('<div id="english"></div><div id="knowledge"></div>',{runScripts:'outside-only',pretendToBeVisual:true,url:'https://test.invalid'}),w=dom.window;
 w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});w.ResizeObserver=class{observe(){}disconnect(){}};w.HTMLElement.prototype.scrollIntoView=()=>{};
 w.eval((Array.isArray(result)?result:[result]).flatMap(item=>item.output).find(item=>item.type==='chunk').code);
 let update;const errors=[],q={id:'quiz-one',prompt:'Who is your friend?',options:['Amy','Sam'],answer:'Amy',explain:'本文明确介绍了朋友 Amy。'};
 const model={kind:'english',unit:{id:'english-8a-01',number:1,title:'Friendship'},view:'quiz',words:[],query:'',filter:'all',wordPassed:{},state:{feynman:{}},lesson:{id:'reading',title:'人物阅读',questions:[q]},attempt:{options:[q.options],result:null}};
 const app=w.OtherHelpTest.mount('english',{model,actions:new Proxy({},{get:()=>()=>{}}),subscribe:fn=>(update=fn,()=>{})});app.config.errorHandler=e=>errors.push(e.message);app.mount(w.document.querySelector('#english'));await tick();
 const base=new URL('../../app/src/main/assets/web/app-design/',import.meta.url),require=createRequire(import.meta.url);
 let knowledgeApp,controller;
 try{
  const root=w.document.querySelector('#english');
  for(const unit of [1,6]){
   model.unit={id:'english-8a-0'+unit,number:unit,title:'Test'};model.attempt={options:[q.options],result:null};update({...model});await tick();
   assert.equal(root.querySelector('[aria-label="查看题目来源、知识点与解析"]'),null);
   root.querySelector('[role=radio]').click();await tick();assert.equal(root.querySelector('[aria-label="查看题目来源、知识点与解析"]'),null);
   assert.equal(root.querySelector('[role=radio]').getAttribute('aria-checked'),'true');
   model.attempt={...model.attempt,result:{answers:['Sam'],correct:0,saved:false}};update({...model});await tick();
   assert.doesNotMatch(root.textContent,/正确答案：|本文明确介绍/);root.querySelector('[aria-label="查看题目来源、知识点与解析"]').click();await tick();
   const dialog=w.document.querySelector('[aria-label="题目详情"]');assert.doesNotMatch(dialog.textContent,/本文明确介绍/);assert.match(dialog.textContent,/已做错 1 次/);
   assert.deepEqual([...dialog.querySelectorAll('section h3')].map(el=>el.textContent),['考核知识点']);
   model.attempt.result.wrongCounts={'quiz-one':3};update({...model});await tick();
   assert.match(dialog.textContent,/本文明确介绍/);
   assert.deepEqual([...dialog.querySelectorAll('section h3')].map(el=>el.textContent),['考核知识点','答案','解析','题目来源']);
   w.document.querySelector('[aria-label="关闭题目详情"]').click();await tick();
  }
  w.GrowingKnowledge=require(fileURLToPath(new URL('math-data.js',base)));w.GrowingTrialSourceBank=require(fileURLToPath(new URL('trial-source-bank.js',base)));w.GrowingDiagnosis=require(fileURLToPath(new URL('diagnosis-engine.js',base)));w.GrowingPanoramaLayout=require(fileURLToPath(new URL('panorama-layout.js',base)));
  w.eval(await readFile(new URL('student-knowledge.js',base),'utf8'));
  const records=new Map();controller=w.GrowingStudentKnowledgePage.create({params:new w.URLSearchParams({chapter:'math-8a-05'}),storage:{getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)},active(){}});
  knowledgeApp=w.OtherHelpTest.mount('knowledge',controller);knowledgeApp.config.errorHandler=e=>errors.push(e.message);knowledgeApp.mount(w.document.querySelector('#knowledge'));await tick();controller.actions.prepare(controller.model.targets.find(n=>n.total===2).id);controller.actions.start();await tick();
  const diagnosis=w.document.querySelector('#knowledge');assert.ok(diagnosis.querySelector('[aria-label="查看题目来源、知识点与解析"]'));
  diagnosis.querySelector('[aria-label="查看题目来源、知识点与解析"]').click();await tick();assert.match(w.document.querySelector('[aria-label="题目详情"]').textContent,/考核知识点/);w.document.querySelector('[aria-label="关闭题目详情"]').click();await tick();
  controller.actions.answer(0);controller.actions.answer(0);await tick();assert.equal(controller.model.screen,'report');
  [...diagnosis.querySelectorAll('.van-collapse-item__title')].find(el=>el.textContent.includes('2 题')).click();await tick();
  assert.doesNotMatch(diagnosis.textContent,/参考答案：/);assert.equal(diagnosis.querySelectorAll('[aria-label="查看题目来源、知识点与解析"]').length,2);
  assert.deepEqual(errors,[]);
 }finally{app.unmount();knowledgeApp?.unmount();controller?.destroy();w.close();}
});
