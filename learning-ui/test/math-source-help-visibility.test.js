import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';

const tick=()=>new Promise(resolve=>setTimeout(resolve,30));
let compiled;
async function bundle(){
 if(!compiled)compiled=(async()=>{
  const component=fileURLToPath(new URL('../src/MathSourcePractice.vue',import.meta.url));
  const result=await build({root:fileURLToPath(new URL('..',import.meta.url)),configFile:false,logLevel:'silent',plugins:[vue(),{name:'source-help-test',enforce:'pre',resolveId:id=>id.endsWith('source-help-test')?'\0source-help-test':null,load:id=>id==='\0source-help-test'?`import {createApp} from 'vue';import Component from ${JSON.stringify(component)};export const mount=(controller,props)=>createApp(Component,{controller,...props});`:null}],build:{write:false,lib:{entry:'source-help-test',name:'SourceHelpTest',formats:['iife']},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
  return (Array.isArray(result)?result:[result]).flatMap(item=>item.output).find(item=>item.type==='chunk').code;
 })();
 return compiled;
}
async function fixture(props={}){
 const dom=new JSDOM('<div id="root"></div>',{runScripts:'outside-only',pretendToBeVisual:true,url:'https://course.test/'}),w=dom.window;
 w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});w.eval(await bundle());
 let update;const errors=[],helped=[];
 const state={mode:'application',view:'application',questions:[0,1].map(i=>({id:'q'+i,type:'choice',topic:'coordinates',level:'basic',prompt:'点的横坐标是多少？',options:['1','2'],answer:1,explanation:'横坐标为2。',source:{title:'坐标测试卷',questionNumber:i+1},photos:[],result:null})),targetIds:[],completed:0,total:2,busy:false,message:'',filterTopic:'',filterLevel:'',wrongCount:0,enabled:true,score:0,submitted:false,nodes:[{id:'coordinates',title:'有序数对与坐标'}]};
 const emit=()=>update({...state});
 const controller={snapshot:()=>state,subscribe:fn=>(update=fn,()=>{}),actions:{
  answer(id,value){const q=state.questions.find(q=>q.id===id);q.choice=value;q.result=null;state.completed=state.questions.filter(q=>q.choice!==undefined).length;emit();},
  submit(){state.questions.forEach(q=>{q.result={type:q.type,unanswered:q.choice===undefined,passed:q.choice===q.answer};});state.submitted=true;emit();},
  help(id){helped.push(id);},open(view){state.view=view;emit();},filter(){},cancel(){state.busy=false;emit();}
 }};
 const app=w.SourceHelpTest.mount(controller,props);app.config.errorHandler=e=>errors.push(e.message);app.mount(w.document.querySelector('#root'));await tick();
 const root=w.document.querySelector('.source-practice');
 return {w,root,state,emit,helped,errors,close(){app.unmount();w.close();},help:()=>root.querySelectorAll('.question-help-trigger'),submit:()=>[...root.querySelectorAll('button')].find(b=>b.textContent==='提交已作答题目')};
}

test('review details are available only for answered submissions and close when editing or submitting',async()=>{
 const f=await fixture({reviewDetails:true});
 try{
  assert.equal(f.root.querySelector('h2'),null,'application has no duplicate title');
  assert.equal(f.help().length,0,'unanswered practice hides answer help');
  const radios=f.root.querySelectorAll('[role=radio]');radios[0].click();await tick();
  assert.equal(f.state.questions[0].choice,0);assert.equal(f.help().length,0,'choosing alone does not reveal answers');
  f.submit().click();await tick();
  assert.equal(f.help().length,1,'unanswered results do not reveal their answers');
  assert.ok(f.root.querySelector('[data-question-id="q0"] .question-help-trigger'));
  f.help()[0].click();await tick();
  const popup=f.w.document.querySelector('[aria-label="题目详情"]');assert.ok(popup);assert.match(popup.textContent,/横坐标为2/);assert.deepEqual(f.helped,['q0']);
  radios[1].click();await tick();
  assert.equal(f.state.questions[0].result,null);assert.equal(f.help().length,0,'changed draft hides previous result help');
  assert.equal(f.w.document.querySelector('[aria-label="题目详情"]'),null,'an open popup is removed with its trigger');
  f.submit().click();await tick();assert.equal(f.help().length,1);
  f.state.busy=true;f.emit();await tick();assert.equal(f.help().length,0,'grading cannot expose previous answers');
  f.state.busy=false;f.emit();await tick();assert.equal(f.help().length,1,'saved submitted result remains available');
  f.state.questions=f.state.questions.map(q=>({...q,result:null,choice:undefined,feedback:'incorrect'}));f.state.submitted=false;f.emit();await tick();
  assert.equal(f.help().length,0,'historical incorrect feedback does not unlock a new draft');
  assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});

test('multiple-choice Vue UI toggles sets and exposes original documents and answer diagrams',async()=>{
 const f=await fixture();
 try{
  f.state.view='bank';f.state.resources=[{documentId:'1',title:'原始试卷',url:'thermal-source-documents/1.docx'}];
  f.state.questions=[{...f.state.questions[0],type:'multiple',originalType:'multiple',answer:[0,1],choice:[],explanationDiagram:'<img src="thermal-source-assets/answer.png" alt="答案图">'}];f.emit();await tick();
  const boxes=f.root.querySelectorAll('[role=checkbox]');assert.equal(boxes.length,2);boxes[0].click();await tick();boxes[1].click();await tick();
  assert.deepEqual(Array.from(f.state.questions[0].choice),[0,1]);assert.match(f.root.textContent,/多选题/);
  assert.equal(f.root.querySelector('.source-resources a').getAttribute('href'),'thermal-source-documents/1.docx');
  f.help()[0].click();await tick();assert.match(f.w.document.querySelector('.question-help-answer').textContent,/A\. 1；B\. 2/);assert.ok(f.w.document.querySelector('.source-explanation-figure img'));
  assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});
test('default practice and source bank keep their existing title and help access',async()=>{
 const original=await fixture();
 try{assert.match(original.root.querySelector('h2').textContent,/应用练习/);assert.equal(original.help().length,2);assert.deepEqual(original.errors,[]);}finally{original.close();}
 const scoped=await fixture({reviewDetails:true});
 try{
  scoped.state.view='bank';scoped.emit();await tick();
  assert.match(scoped.root.querySelector('h2').textContent,/真题题库/);assert.equal(scoped.help().length,2);
  scoped.state.view='wrong';scoped.emit();await tick();
  assert.match(scoped.root.querySelector('h2').textContent,/错题库/);assert.equal(scoped.help().length,2);
  assert.deepEqual(scoped.errors,[]);
 }finally{scoped.close();}
});
