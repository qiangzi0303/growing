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
  submit(){state.questions.forEach(q=>{q.result={type:q.type,unanswered:q.choice===undefined,passed:q.choice===q.answer};q.incorrect=!q.result.unanswered&&!q.result.passed;if(q.incorrect)q.wrongCount=(q.wrongCount||0)+1;});state.submitted=true;emit();},
  help(id){helped.push(id);},open(view){state.view=view;emit();},filter(){},cancel(){state.busy=false;emit();}
 }};
 const app=w.SourceHelpTest.mount(controller,props);app.config.errorHandler=e=>errors.push(e.message);app.mount(w.document.querySelector('#root'));await tick();
 const root=w.document.querySelector('.source-practice');
 return {w,root,state,emit,controller,helped,errors,close(){app.unmount();w.close();},help:()=>root.querySelectorAll('.question-help-trigger'),submit:()=>[...root.querySelectorAll('button')].find(b=>b.textContent==='提交已作答题目')};
}

test('English source help uses review sections with readable safe text and preserves submission behavior',async()=>{
 const f=await fixture();
 try{
  f.state.subject='english';f.state.view='bank';
  Object.assign(f.state.questions[0],{prompt:'Choose the season.',source:{title:'英语单元卷',url:'https://example.test/paper',questionNumber:2},sourceAliases:[{title:'英语复习卷',questionNumber:2}],explanation:'先定位季节。再核对语境；保留 Dr. Smith 和 3.5。\n<img src=x onerror=alert(1)>'});
  f.emit();await tick();
  const radios=f.root.querySelectorAll('[data-question-id=q0] [role=radio]');radios[1].click();await tick();
  f.help()[0].focus();f.help()[0].click();await tick();
  const popup=f.w.document.querySelector('[aria-label="题目详情"]');
  assert.deepEqual([...popup.querySelectorAll('section h3')].map(e=>e.textContent),['考核知识点','答案','解析','题目来源']);
  assert.ok(popup.classList.contains('review-details'));assert.match(popup.textContent,/英语复习卷/);
  assert.equal(popup.querySelector('.question-help-source a').href,'https://example.test/paper');
  assert.deepEqual([...popup.querySelectorAll('.solution-paragraph')].map(e=>e.textContent),['先定位季节。','再核对语境；','保留 Dr. Smith 和 3.5。','<img src=x onerror=alert(1)>']);
  assert.equal(popup.querySelector('img'),null);assert.equal(f.state.questions[0].choice,1);assert.ok(f.submit());
  popup.querySelector('[aria-label="关闭题目详情"]').click();await tick();assert.equal(f.w.document.activeElement,f.help()[0]);
  for(const count of [1,2,3]){
   Object.assign(f.state.questions[0],{incorrect:true,wrongCount:count});f.emit();await tick();f.help()[0].click();await tick();
   assert.equal(!!f.w.document.querySelector('.question-help-answer'),count===3,'English retains its existing three-error review gate');
   f.w.document.querySelector('[aria-label="关闭题目详情"]').click();await tick();
  }
  assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});

test('math bank reveals a third correct answer after two mistakes and keeps it unlocked when the draft changes',async()=>{
 const f=await fixture({reviewDetails:true});
 try{
  f.state.subject='math';f.state.view='bank';
  const q=f.state.questions[0];Object.assign(q,{wrongCount:2,answerUnlocked:false,incorrect:true,choice:0});f.emit();await tick();
  f.help()[0].click();await tick();assert.equal(f.w.document.querySelector('.question-help-answer'),null);
  f.w.document.querySelector('[aria-label="关闭题目详情"]').click();await tick();
  let checks=0,finish;
  f.controller.actions.help=async()=>{checks++;await new Promise(resolve=>{finish=resolve;});Object.assign(q,{answerUnlocked:true,incorrect:false,result:{passed:true}});f.emit();};
  f.root.querySelectorAll('[data-question-id=q0] [role=radio]')[1].click();await tick();
  assert.equal(checks,0,'changing an option saves the draft without grading');
  f.help()[0].click();await tick();assert.equal(checks,1);assert.equal(f.w.document.querySelector('[aria-label="题目详情"]'),null);
  finish();await tick();
  assert.equal(q.wrongCount,2,'the third correct answer must not be counted as an error');
  for(const name of ['answer','explanation','source'])assert.ok(f.w.document.querySelector('.question-help-'+name));
  f.w.document.querySelector('[aria-label="关闭题目详情"]').click();await tick();
  f.root.querySelectorAll('[data-question-id=q0] [role=radio]')[1].click();await tick();
  assert.equal(checks,1,'deselecting does not grade or relock');assert.equal(q.answerUnlocked,true);
  f.controller.actions.help=()=>{};f.help()[0].click();await tick();assert.ok(f.w.document.querySelector('.question-help-answer'));
  assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});

test('math answer markers belong to the submitted draft, not the historical question color',async()=>{
 const f=await fixture({reviewDetails:true});
 try{
  f.state.subject='math';f.state.view='bank';
  const q=f.state.questions[0];Object.assign(q,{choice:0,feedback:'incorrect',result:{type:'choice',passed:false},wrongCount:1});f.emit();await tick();
  const row=f.root.querySelector('[data-question-id=q0]'),marks=()=>row.querySelectorAll('.practice-feedback-mark');
  assert.match(marks()[0].textContent,/答错/);
  f.help()[0].click();await tick();f.w.document.querySelector('[aria-label="关闭题目详情"]').click();await tick();
  row.querySelectorAll('[role=radio]')[1].click();await tick();
  assert.equal(marks().length,0,'an unsubmitted option must not inherit the last wrong verdict');
  assert.equal(row.dataset.feedback,'incorrect','history color is preserved');assert.equal(q.wrongCount,1);assert.equal(f.helped.length,1,'editing does not grade');
  Object.assign(q,{feedback:'correct',result:{type:'choice',passed:true}});f.emit();await tick();
  assert.match(marks()[0].textContent,/答对/);
  row.querySelectorAll('[role=radio]')[0].click();await tick();assert.equal(marks().length,0,'a new wrong option must not inherit the last correct verdict');
  row.querySelectorAll('[role=radio]')[0].click();await tick();assert.equal(q.choice,null);assert.equal(marks().length,0,'deselecting keeps the draft ungraded');
  Object.assign(q,{type:'fill',choice:'2',text:'2',result:{type:'fill',passed:true}});f.emit();await tick();assert.match(marks()[0].textContent,/答对/);
  f.controller.actions.answer(q.id,'3');await tick();assert.equal(marks().length,0,'edited fill answers also clear the old verdict');
  for(const result of [{type:'fill',passed:false,needsReview:true},{type:'fill',passed:false,unanswered:true}]){
   q.result=result;f.emit();await tick();assert.equal(marks().length,0,'pending or unanswered results are not correct/incorrect');
  }
  assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});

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
  const popup=f.w.document.querySelector('[aria-label="题目详情"]');assert.ok(popup);assert.doesNotMatch(popup.textContent,/横坐标为2/);assert.match(popup.textContent,/1\s*次/);assert.equal(popup.querySelector('.question-help-answer'),null);assert.deepEqual(f.helped,['q0']);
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

test('multiple-choice Vue UI keeps answer diagrams without original document downloads',async()=>{
 const f=await fixture();
 try{
  f.state.view='bank';f.state.resources=[{documentId:'1',title:'原始试卷',url:'thermal-source-documents/1.docx'}];
  f.state.questions=[{...f.state.questions[0],type:'multiple',originalType:'multiple',answer:[0,1],choice:[],explanationDiagram:'<img src="thermal-source-assets/answer.png" alt="答案图">'}];f.emit();await tick();
  const boxes=f.root.querySelectorAll('[role=checkbox]');assert.equal(boxes.length,2);boxes[0].click();await tick();boxes[1].click();await tick();
  assert.deepEqual(Array.from(f.state.questions[0].choice),[0,1]);assert.match(f.root.textContent,/多选题/);
  assert.equal(f.root.querySelector('.source-resources'),null);
  f.help()[0].click();await tick();assert.match(f.w.document.querySelector('.question-help-answer').textContent,/A\. 1；B\. 2/);assert.ok(f.w.document.querySelector('.source-explanation-figure img'));
  assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});

for(const subject of ['math','physics'])test(subject+' application help unlocks answers at two mistakes, including the initial zero-count state',async()=>{
 const f=await fixture({reviewDetails:true});
 try{
  f.state.subject=subject;f.state.questions=[{...f.state.questions[0],type:'solution',answer:'42',result:{passed:false},explanationDiagram:'<img src="answer-figure.png" alt="解答图">'}];
  for(const count of [0,1,2]){
   Object.assign(f.state.questions[0],{wrongCount:count,incorrect:count>0});f.emit();await tick();f.help()[0].click();await tick();
   const popup=f.w.document.querySelector('[aria-label="题目详情"]');
   assert.equal(!!popup.querySelector('.question-help-answer'),count===2);assert.equal(!!popup.querySelector('.question-help-explanation'),count===2);assert.equal(!!popup.querySelector('.source-explanation-figure'),count===2);
   popup.querySelector('[aria-label="关闭题目详情"]').click();await tick();
  }
  assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});

test('wrong source details show only knowledge for two mistakes and reveal answers and diagrams on the third',async()=>{
 const f=await fixture({reviewDetails:true});
 try{
  f.state.view='wrong';f.state.questions=[{...f.state.questions[0],type:'multiple',answer:[0,1],incorrect:true,result:{passed:false},explanationDiagram:'<img src="answer-figure.png" alt="解答图">'}];
  for(const count of [1,2,3]){
   f.state.questions[0].wrongCount=count;f.emit();await tick();f.help()[0].click();await tick();
   const popup=f.w.document.querySelector('[aria-label="题目详情"]');assert.match(popup.textContent,new RegExp(count+'\\s*次'));assert.match(popup.textContent,/有序数对与坐标/);
   assert.equal(!!popup.querySelector('.question-help-answer'),count===3);assert.equal(!!popup.querySelector('.question-help-explanation'),count===3);assert.equal(!!popup.querySelector('.source-explanation-figure'),count===3);assert.equal(!!popup.querySelector('.question-help-source'),count===3);
   popup.querySelector('[aria-label="关闭题目详情"]').click();await tick();
  }
  f.state.questions[0].incorrect=false;f.state.questions[0].wrongCount=1;f.emit();await tick();f.help()[0].click();await tick();assert.ok(f.w.document.querySelector('.question-help-answer'),'a correct outcome retains answer review');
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
  scoped.state.resources=[{documentId:'legacy',title:'旧原卷',url:'thermal-source-documents/legacy.docx'}];
  scoped.state.questions[0].source.documentUrl='thermal-source-documents/legacy.docx';scoped.emit();await tick();
  assert.equal(scoped.root.querySelector('.source-resources'),null);
  scoped.help()[0].click();await tick();
  const details=scoped.w.document.querySelector('[aria-label="题目详情"]');
  assert.ok(details.querySelector('.question-help-source'));
  assert.equal(details.querySelector('a[download]'),null);
  details.querySelector('[aria-label="关闭题目详情"]').click();await tick();
  scoped.state.view='wrong';scoped.emit();await tick();
  assert.match(scoped.root.querySelector('h2').textContent,/错题库/);assert.equal(scoped.help().length,2);
  assert.deepEqual(scoped.errors,[]);
 }finally{scoped.close();}
});

for(const subject of ['math','physics'])test(subject+' bank, wrong bank and topic training use per-question help with a strict three-mistake gate',async()=>{
 const f=await fixture({reviewDetails:true});
 try{
  f.state.subject=subject;
  for(const [view,resource] of [['bank',''],['wrong',''],['bank','topic-paper']]){
   f.state.view=view;f.state.filterResource=resource;
   for(const count of [0,1,2,3]){
    Object.assign(f.state.questions[0],{wrongCount:count,incorrect:count>0});f.emit();await tick();
    assert.equal(f.submit(),undefined,'no group submission in the three math review entries');
    f.help()[0].click();await tick();
    const popup=f.w.document.querySelector('[aria-label="题目详情"]');assert.ok(popup);
    assert.equal(!!popup.querySelector('.question-help-answer'),count>=3);
    assert.equal(!!popup.querySelector('.question-help-explanation'),count>=3);
    popup.querySelector('[aria-label="关闭题目详情"]').click();await tick();
   }
  }
  f.state.view='application';f.emit();await tick();assert.ok(f.submit(),'application keeps its submission action');
  assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});

test('help waits for the current question grading and opens with its updated count; failed checks stay closed',async()=>{
 const f=await fixture({reviewDetails:true});
 try{
  f.state.subject='math';f.state.view='bank';Object.assign(f.state.questions[0],{choice:0,wrongCount:2,incorrect:true});
  let finish,calls=0;
  f.controller.actions.help=()=>{calls++;f.state.busy=true;f.emit();return new Promise(resolve=>{finish=resolve;});};
  f.emit();await tick();f.help()[0].click();await tick();f.help()[0].click();await tick();
  assert.equal(calls,1);assert.equal(f.w.document.querySelector('[aria-label="题目详情"]'),null);
  assert.ok([...f.help()].every(button=>button.disabled),'all other grading triggers are disabled while checking');
  Object.assign(f.state.questions[0],{wrongCount:3,result:{passed:false}});f.state.busy=false;f.emit();finish(true);await tick();
  const popup=f.w.document.querySelector('[aria-label="题目详情"]');assert.match(popup.textContent,/已做错 3 次/);assert.ok(popup.querySelector('.question-help-answer'));
  popup.querySelector('[aria-label="关闭题目详情"]').click();await tick();
  f.controller.actions.help=async()=>false;f.help()[0].click();await tick();
  assert.equal(f.w.document.querySelector('[aria-label="题目详情"]'),null);
  assert.equal(f.help()[0].disabled,false);assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});

test('math single-choice clicks select, deselect and switch without affecting other subjects or disabled groups',async()=>{
 const f=await fixture({reviewDetails:true});
 try{
  f.state.subject='math';f.state.view='bank';f.emit();await tick();
  const radios=f.root.querySelectorAll('[data-question-id=q0] [role=radio]');
  radios[0].querySelector('.van-radio__label').click();await tick();assert.equal(f.state.questions[0].choice,0);
  radios[0].querySelector('.van-radio__icon').click();await tick();assert.equal(f.state.questions[0].choice,null);
  assert.ok([...radios].every(el=>el.getAttribute('aria-checked')==='false'));
  radios[0].click();await tick();radios[1].click();await tick();assert.equal(f.state.questions[0].choice,1);
  f.state.busy=true;f.emit();await tick();radios[1].click();await tick();assert.equal(f.state.questions[0].choice,1);
  f.state.busy=false;f.state.subject='physics';f.emit();await tick();radios[1].click();await tick();assert.equal(f.state.questions[0].choice,null);
  radios[1].click();await tick();assert.equal(f.state.questions[0].choice,1);
  f.state.subject='english';f.emit();await tick();radios[1].click();await tick();assert.equal(f.state.questions[0].choice,1);
  assert.deepEqual(f.errors,[]);
 }finally{f.close();}
});
