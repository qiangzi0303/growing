import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import vue from '@vitejs/plugin-vue';
import {JSDOM} from 'jsdom';

async function setup(componentName='StudentWordStudy'){
 const component=fileURLToPath(new URL('../src/'+componentName+'.vue',import.meta.url));
 const result=await build({configFile:false,logLevel:'silent',plugins:[vue(),{name:'study-test',enforce:'pre',resolveId:id=>id.endsWith('study-entry')?'\0study-entry':null,load:id=>id==='\0study-entry'?`import {createApp,h,reactive,nextTick} from 'vue';import C from ${JSON.stringify(component)};export {nextTick};export function mount(el,model,actions){const state=reactive(model);const app=createApp({render:()=>h(C,{model:state,actions})});app.config.errorHandler=e=>{throw e};app.mount(el);return {app,state};}`:null}],build:{write:false,lib:{entry:'study-entry',name:'StudyTest',formats:['iife'],cssFileName:'study-test'},minify:false},define:{'process.env.NODE_ENV':JSON.stringify('production')}});
 const dom=new JSDOM('<div id="root"></div>',{runScripts:'outside-only',pretendToBeVisual:true,url:'https://test.invalid'}),w=dom.window;
 w.HTMLElement.prototype.scrollIntoView=function(){};
 w.eval((Array.isArray(result)?result:[result]).flatMap(r=>r.output).find(o=>o.type==='chunk').code);
 const words=[{id:'friendship',word:'friendship',meaning:'n. 友谊'},{id:'patient',word:'patient',meaning:'adj. 有耐心的'},{id:'ponytail',word:'ponytail',meaning:'n. 马尾辫',optional:true}];
 const calls=[],actions=Object.fromEntries(['word','query','filter','startReview','startLearning','startWordReview','recall','navigate','speak','reviewInput','submitReview','reviewHint','reviewNext','retryReviewSave','reloadReview','recallInput','submitRecall','continueRecall','oralDraft','gradeOral','cancel','retryOralSave','nextWord'].map(name=>[name,(...args)=>calls.push([name,...args])]));
 const model={view:'words',words,word:words[0],wordPassed:{},query:'',filter:'all',state:{words:{}},description:{plurals:[]},reviewPlan:{dueIds:['friendship'],freshIds:['patient'],scheduledIds:[],nextDue:null},reviewStatus:{friendship:{label:'今天复习'},patient:{label:'待学习'}},studyCards:{friendship:{art:'friendship.webp',scene:'两位朋友坐在长椅上。',example:'Our friendship is strong.',translation:'我们的友谊很牢固。',collocation:'a close friendship',artSource:'https://github.com/designfuchen/word-atlas/blob/main/public/atlas/img/friendship.webp'},patient:{art:'patient.webp',scene:'老师耐心等孩子完成题目。',example:'Be patient with me.',translation:'请对我有耐心。',generated:true}},reviewSession:null,reviewUnsaved:false,reviewError:'',hideWordMeaning:false};
 const mounted=w.StudyTest.mount(w.document.querySelector('#root'),model,actions);
 return {w,calls,model:mounted.state,flush:async()=>{await w.StudyTest.nextTick();await w.StudyTest.nextTick();},close:()=>{mounted.app.unmount();w.close();}};
}

test('return focuses the current word with the search and filter still applied',async()=>{
 const s=await setup();
 try{
  const {document}=s.w,scrolled=[];
  s.w.HTMLElement.prototype.scrollIntoView=function(options){scrolled.push([this.dataset.studyWord,options.block]);};
  s.model.query='pat';
  s.model.state.starredWordIds=['patient'];
  s.model.filter='starred';
  s.model.word=s.model.words[1];
  s.model.view='word';await s.flush();
  s.model.view='words';await s.flush();
  assert.equal(document.querySelectorAll('[data-study-word]').length,1);
  assert.equal(document.activeElement.dataset.studyWord,'patient');
  assert.deepEqual(scrolled.at(-1),['patient','center']);
 }finally{s.close();}
});

test('unified word study exposes due review, illustrated cards and existing dictation',async()=>{
 const s=await setup();try{
  assert.equal(s.w.document.querySelectorAll('[data-study-word]').length,3);
  s.w.document.querySelector('[data-action="review-due"]').click();assert.deepEqual(s.calls.at(-1),['startReview']);
  s.model.view='word';await s.flush();
  assert.ok(s.w.document.querySelector('.study-art img'));
  assert.equal(s.w.document.querySelector('.study-art-credit'),null);
  s.w.document.querySelector('[data-action="formal-recall"]').click();assert.deepEqual(s.calls.at(-1),['recall']);
  s.model.word=s.model.words[1];await s.flush();assert.ok(s.w.document.querySelector('.study-art img'));assert.equal(s.w.document.querySelector('.study-art-credit'),null);
  s.model.hideWordMeaning=true;await s.flush();assert.equal(s.w.document.querySelector('.study-art img'),null);
  assert.ok(!s.w.document.body.textContent.includes('Be patient with me.'));
 }finally{s.close();}
});

test('formal dictation keeps its input visible between attempts and hides meaning during oral verification',async()=>{
 const s=await setup('StudentWordFormal');try{
  s.model.view='recall';s.model.stage='recall';s.model.run={answers:[],draft:''};s.model.recallDraft='frien';await s.flush();
  assert.equal(s.w.document.querySelector('.study-art'),null);
  assert.equal(s.w.document.querySelector('[data-formal-answer]').value,'frien');
  assert.ok(!s.w.document.body.textContent.includes('friendship'));
  s.model.recallFeedback={correct:true,answer:'friendship'};await s.flush();
  assert.equal(s.w.document.querySelector('.study-art img'),null);
  assert.ok(s.w.document.querySelector('[data-formal-answer]'));
  assert.equal(s.w.document.querySelector('[data-continue-recall]'),null);
  s.model.reviewUnsaved=true;await s.flush();assert.ok(s.w.document.querySelector('[data-formal-answer]').disabled);
  s.model.reviewUnsaved=false;await s.flush();
  s.model.recallFeedback=null;s.model.recallDraft='';await s.flush();assert.equal(s.w.document.querySelector('.study-art'),null);
  s.model.stage='oral';await s.flush();assert.ok(s.w.document.querySelector('textarea'));assert.equal(s.w.document.querySelector('.study-art'),null);
  assert.ok(!s.w.document.body.textContent.includes('友谊'));
 }finally{s.close();}
});

test('new-word entry and formal next label use the shared navigation model',async()=>{
 const s=await setup();try{
  s.model.newWordIds=['patient'];await s.flush();const button=[...s.w.document.querySelectorAll('button')].find(b=>b.textContent.includes('学习新词'));
  assert.match(button.textContent,/1/);button.click();assert.equal(s.calls.at(-1)[0],'startLearning');
  s.model.newWordIds=[];await s.flush();assert.equal(button.disabled,true);
 }finally{s.close();}
 const f=await setup('StudentWordFormal');try{
  f.model.stage='oral';f.model.run={answers:Array(7).fill('friendship'),draft:'名词，友谊',oral:{meaningPassed:true,posPassed:true,errors:[]}};f.model.oralSaved=true;f.model.completed=true;f.model.nextWordId=null;await f.flush();
  assert.ok([...f.w.document.querySelectorAll('button')].some(b=>b.textContent==='返回单词表'));
  f.model.nextWordId='patient';await f.flush();const next=[...f.w.document.querySelectorAll('button')].find(b=>b.textContent==='下一个单词');assert.ok(next);next.click();assert.equal(f.calls.at(-1)[0],'nextWord');
 }finally{f.close();}
});

test('formal Enter and Space submit once while phrase separators and composition remain editable',async()=>{
 const s=await setup('StudentWordFormal');try{
  s.model.view='recall';s.model.stage='recall';s.model.run={answers:[],draft:''};s.model.recallDraft='friendship';await s.flush();
  const field=s.w.document.querySelector('[data-formal-answer]');
  const press=(key,extra={})=>{const e=new s.w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...extra});field.dispatchEvent(e);return e;};
  assert.equal(press('Enter').defaultPrevented,true);await s.flush();assert.deepEqual(s.calls.at(-1),['submitRecall']);
  let count=s.calls.length;press('Enter',{repeat:true});press('Enter',{isComposing:true});await s.flush();assert.equal(s.calls.length,count);
  assert.equal(press(' ').defaultPrevented,true);await s.flush();assert.equal(s.calls.length,count+1);
  s.model.word={id:'keep secrets',word:'keep secrets',meaning:'保守秘密'};s.model.recallDraft='keep';await s.flush();field.setSelectionRange(4,4);
  count=s.calls.length;assert.equal(press(' ').defaultPrevented,false);await s.flush();assert.equal(s.calls.length,count);
  s.model.recallDraft='keep secrets';await s.flush();field.setSelectionRange(12,12);
  assert.equal(press(' ').defaultPrevented,true);await s.flush();assert.equal(s.calls.length,count+1);
  s.model.recallDraft='keep secretz';await s.flush();field.setSelectionRange(12,12);
  assert.equal(press(' ').defaultPrevented,true);await s.flush();assert.equal(s.calls.length,count+2);
 }finally{s.close();}
});

test('local description results show an unconfirmed meaning without marking it wrong or revealing the answer',async()=>{
 const s=await setup('StudentWordFormal');try{
  s.model.stage='oral';s.model.run={answers:Array(7).fill('friendship'),draft:'名词，朋友之间的关系',oral:{meaningPassed:false,posPassed:true,meaningStatus:'unconfirmed',feedback:'请修改后重新提交。',errors:['有词义表述暂时无法确认，请换成教材中的简短释义。'],at:12}};s.model.oralSaved=true;await s.flush();
  assert.match(s.w.document.querySelector('.mark-pending').textContent,/待确认/);
  assert.equal(s.w.document.querySelector('textarea').value,'名词，朋友之间的关系');
  assert.ok(!s.w.document.body.textContent.includes('友谊'));
  const form=s.w.document.querySelector('textarea').closest('form');form.dispatchEvent(new s.w.Event('submit',{bubbles:true,cancelable:true}));
  assert.deepEqual(s.calls.at(-1),['gradeOral']);
 }finally{s.close();}
});

test('description Enter submits once, Shift+Enter edits lines, and IME or blocked states never submit',async()=>{
 const s=await setup('StudentWordFormal');try{
  s.model.view='recall';s.model.stage='oral';s.model.run={answers:Array(7).fill('friendship'),draft:'名词，友谊'};await s.flush();
  const field=s.w.document.querySelector('#formal-oral');
  const press=(extra={})=>{const e=new s.w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true,...extra});field.dispatchEvent(e);return e;};
  const count=()=>s.calls.filter(c=>c[0]==='gradeOral').length;
  assert.equal(press({shiftKey:true}).defaultPrevented,false);assert.equal(count(),0);
  assert.equal(press({isComposing:true}).defaultPrevented,false);assert.equal(count(),0);
  assert.equal(press({keyCode:229}).defaultPrevented,false);assert.equal(count(),0);
  field.dispatchEvent(new s.w.CompositionEvent('compositionstart',{bubbles:true}));press();assert.equal(count(),0);
  field.dispatchEvent(new s.w.CompositionEvent('compositionend',{bubbles:true}));
  assert.equal(press().defaultPrevented,true);press();field.form.dispatchEvent(new s.w.Event('submit',{bubbles:true,cancelable:true}));
  await s.flush();assert.equal(count(),1,'Enter and form submission cannot duplicate a pending grade');
  press({repeat:true});await s.flush();assert.equal(count(),1);
  for(const state of [{busy:true},{completed:true},{reviewUnsaved:true},{reviewError:'未保存'}]){
   Object.assign(s.model,state);await s.flush();press();field.form.dispatchEvent(new s.w.Event('submit',{bubbles:true,cancelable:true}));await s.flush();assert.equal(count(),1);
   Object.assign(s.model,{busy:false,completed:false,reviewUnsaved:false,reviewError:''});
  }
  s.model.run.draft=' \n ';await s.flush();press();await s.flush();assert.equal(count(),1);
  s.model.run.draft='名词，友谊';await s.flush();
  field.form.dispatchEvent(new s.w.Event('submit',{bubbles:true,cancelable:true}));await s.flush();assert.equal(count(),2,'the submit button retains the same grading path');
 }finally{s.close();}
});

test('mobile Enter229 and line-break actions submit once without submitting IME candidates',async()=>{
 const s=await setup('StudentWordFormal');try{
  s.model.view='recall';s.model.stage='recall';s.model.run={answers:[],draft:''};s.model.recallDraft='friendship';await s.flush();
  const field=s.w.document.querySelector('[data-formal-answer]');
  const enter=()=>field.dispatchEvent(new s.w.KeyboardEvent('keydown',{key:'Enter',keyCode:229,bubbles:true,cancelable:true}));
  const line=(extra={})=>field.dispatchEvent(new s.w.InputEvent('beforeinput',{inputType:'insertLineBreak',bubbles:true,cancelable:true,...extra}));
  enter();line();field.form.dispatchEvent(new s.w.Event('submit',{bubbles:true,cancelable:true}));await s.flush();assert.equal(s.calls.filter(c=>c[0]==='submitRecall').length,1);
  line();await s.flush();assert.equal(s.calls.filter(c=>c[0]==='submitRecall').length,2);
  field.dispatchEvent(new s.w.CompositionEvent('compositionstart',{bubbles:true}));enter();line();await s.flush();assert.equal(s.calls.filter(c=>c[0]==='submitRecall').length,2);
  field.dispatchEvent(new s.w.CompositionEvent('compositionend',{bubbles:true}));line({isComposing:true});await s.flush();assert.equal(s.calls.filter(c=>c[0]==='submitRecall').length,2);
  s.model.recallDraft='';await s.flush();line();await s.flush();assert.equal(s.calls.filter(c=>c[0]==='submitRecall').length,2);
 }finally{s.close();}
});

test('formal step track waits for successful persistence and resets after an incorrect recall',async()=>{
 const s=await setup('StudentWordFormal');try{
  s.model.view='recall';s.model.stage='recall';s.model.run={answers:['friendship','friendship'],draft:''};await s.flush();
  const track=s.w.document.querySelector('.study-step-track');
  assert.equal(track.querySelectorAll('.is-done').length,2);
  s.model.run.answers.push('friendship');s.model.reviewUnsaved=true;await s.flush();
  assert.equal(track.querySelectorAll('.is-done').length,2,'in-memory answer must not appear saved');
  assert.match(track.getAttribute('aria-label'),/保存未完成/);
  s.model.reviewUnsaved=false;await s.flush();assert.equal(track.querySelectorAll('.is-done').length,3);
  s.model.run.answers=[];await s.flush();assert.equal(track.querySelectorAll('.is-done').length,0);
 }finally{s.close();}
});

test('daily recall hides English and artwork until submitted and retains drafts on save failure',async()=>{
 const s=await setup();try{
  s.model.view='review';s.model.reviewSession={ids:['friendship'],index:0,draft:'frien',hinted:false,feedback:null,finished:false};await s.flush();
  assert.equal(s.w.document.querySelector('.study-art img'),null);
  assert.ok(!s.w.document.querySelector('.word-study').textContent.includes('friendship'));
  const input=s.w.document.querySelector('#study-review-answer');assert.equal(input.value,'frien');
  input.value='friendship';input.dispatchEvent(new s.w.Event('input',{bubbles:true}));assert.deepEqual(s.calls.at(-1),['reviewInput','friendship']);
  input.form.dispatchEvent(new s.w.Event('submit',{bubbles:true,cancelable:true}));assert.deepEqual(s.calls.at(-1),['submitReview']);
  s.model.reviewSession.feedback={correct:true,answer:'friendship',hinted:false,retry:false};s.model.reviewUnsaved=true;s.model.reviewError='本次未保存';await s.flush();
  assert.ok(s.w.document.querySelector('.study-art img'));assert.ok(s.w.document.querySelector('[data-action="review-next"]').disabled);
  s.w.document.querySelector('[data-action="retry-save"]').click();assert.deepEqual(s.calls.at(-1),['retryReviewSave']);
  assert.equal(s.w.document.querySelector('#study-review-answer').value,'frien');
  s.model.reviewUnsaved=false;s.model.reviewError='';await s.flush();s.w.document.querySelector('[data-action="review-next"]').click();assert.deepEqual(s.calls.at(-1),['reviewNext']);
 }finally{s.close();}
});
