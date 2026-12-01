const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const web=path.join(__dirname,'../app/src/main/assets/web/app-design');
function setup(records={},unit=1,extra='',request=async()=>JSON.stringify({meaningPassed:true,posPassed:true,feedback:'正确',errors:[]})){
 let at=1800000000000,alive=true,fail=false;const intervals=new Map(),events=new Map();let seq=0,writes=0;
 class Clock extends Date {static now(){return at;}}
 const w={Date:Clock,Math,URLSearchParams,AbortController,setTimeout,clearTimeout,setInterval(fn){intervals.set(++seq,fn);return seq;},clearInterval(id){intervals.delete(id);},document:{hidden:false,hasFocus:()=>true,querySelector:()=>null,addEventListener(){},removeEventListener(){}},addEventListener(n,fn){events.set(n,fn);},removeEventListener(n){events.delete(n);},dispatchEvent(e){events.get(e.type)?.(e);},CustomEvent:class {constructor(type){this.type=type;}},GrowingCourseSpeech:{create:()=>({stop(){},play(){}})}};w.window=w;
 const context=vm.createContext(w);
 for(const file of ['curriculum.js','word-mastery-rules.js','english-sentence-progress.js','english-unit-score.js','english-score.js','english-engine.js','english-vocabulary.js','trial-english-bank.js','english-lessons.js','english-unit3-data.js','english-word-review.js','english-pomodoro.js','student-english-course.js'])if(fs.existsSync(path.join(web,file)))vm.runInContext(fs.readFileSync(path.join(web,file),'utf8'),context,{filename:file});
 for(const file of ['grammar-scenes/course-registry.js','grammar-scenes/unit1-content.js','english-sentence-units-13.js','english-sentence-units-2.js','english-sentence-units-45.js','english-sentence-units-678.js','english-sentence-data.js'])vm.runInContext(fs.readFileSync(path.join(web,file),'utf8'),context,{filename:file});
 const storage={getItem:k=>records[k]??null,setItem(k,v){if(fail)throw Error('quota');writes++;records[k]=v;}};
 const controller=w.GrowingStudentEnglishCourse.create({params:new URLSearchParams('unit=english-8a-'+String(unit).padStart(2,'0')+extra),storage,now:()=>at,active(){if(!alive)throw Error('expired');},request});
 return {w,controller,records,storage,get writes(){return writes;},get at(){return at;},fail(v){fail=v;},elapse(ms){at+=ms;for(const fn of intervals.values())fn();},expire(){alive=false;},close(){controller.destroy();},saved(){return JSON.parse(records[controller.model.storageKey]);}};
}
async function master(s,w=s.controller.model.word){const c=s.controller;c.actions.word(w.id);c.actions.recall();for(let i=0;i<7;i++){c.actions.recallInput(w.word);c.actions.submitRecall();}if(c.model.stage==='plural'){c.actions.recallInput(c.model.description.plurals[0]);c.actions.submitRecall();}c.actions.oralDraft((c.model.description.pos==='短语'?'短语，':'')+w.meaning);await c.actions.gradeOral();}
test('timer checkpoints every 30 seconds, flushes on leave and destroy, and ignores event objects as force',()=>{
 const s=setup();try{
  s.w.document.hidden=true;s.controller.actions.pomodoroStart();const writes=s.writes;
  s.elapse(29000);s.w.dispatchEvent(new s.w.CustomEvent('english:sentence-saved'));assert.equal(s.writes,writes);
  s.elapse(1000);assert.equal(s.saved().pomodoro.rounds[0].elapsedMs,30000);
  s.elapse(5000);s.controller.beforeLeave();assert.equal(s.saved().pomodoro.rounds[0].elapsedMs,35000);
  s.elapse(5000);s.close();assert.equal(s.saved().pomodoro.rounds[0].elapsedMs,40000);
 }finally{s.close();}
 const expired=setup();expired.controller.actions.pomodoroStart();expired.elapse(5000);expired.expire();const raw=JSON.stringify(expired.records);expired.controller.beforeLeave();expired.close();assert.equal(JSON.stringify(expired.records),raw);
});
test('all eight units persist independent timer and only successful complete mastery enters its round',async()=>{
 const records={other:'keep'};
 for(let unit=1;unit<=8;unit++){const s=setup(records,unit);try{const c=s.controller;assert.equal(c.model.kind,'english');assert.deepEqual(Array.from(c.model.pomodoro.rounds),[]);c.actions.startLearning();assert.equal(c.model.view,'word');assert.equal(c.model.pomodoro.rounds[0].items.length,0);await master(s);assert.equal(c.model.completed,true);const r=s.saved().pomodoro.rounds[0];assert.equal(r.goal,10);assert.equal(r.items.length,1);assert.equal(r.items[0].newWord,true);c.actions.nextWord();assert.equal(s.saved().pomodoro.rounds[0].items.length,1);}finally{s.close();}}
 assert.equal(records.other,'keep');assert.equal(Object.keys(records).length,9);
});
test('pause limit, background catchup, reload and finished next round wait without per-second writes',()=>{
 const s=setup();try{const c=s.controller;c.actions.pomodoroStart();c.actions.pomodoroPause();s.w.document.hidden=true;const count=s.writes;s.elapse(299000);assert.ok(c.model.pomodoro.rounds[0].pauseUntil);assert.equal(s.writes,count);s.elapse(1000);assert.equal(c.model.pomodoro.rounds[0].pauseUntil,null);s.elapse(30*60000);assert.equal(c.model.pomodoro.rounds[0].phase,'finished');assert.equal(c.model.pomodoro.rounds.length,1);const restored=setup(s.records);try{assert.equal(restored.controller.model.pomodoro.rounds[0].phase,'finished');restored.controller.actions.pomodoroStart();assert.equal(restored.controller.model.pomodoro.rounds.length,2);assert.equal(restored.controller.model.pomodoro.rounds[1].items.length,0);}finally{restored.close();}}finally{s.close();}
});
test('failed mastery save cannot add completion and retry counts once',async()=>{
 const s=setup();try{const c=s.controller;c.actions.startLearning();const w=c.model.word;c.actions.recall();for(let i=0;i<7;i++){c.actions.recallInput(w.word);c.actions.submitRecall();}if(c.model.stage==='plural'){c.actions.recallInput(c.model.description.plurals[0]);c.actions.submitRecall();}c.actions.oralDraft(w.meaning);const original=s.storage.setItem;s.storage.setItem=(k,v)=>{if(JSON.parse(v).words[w.id]?.protocol==='word-mastery-v2')throw Error('quota');original(k,v);};await c.actions.gradeOral();assert.equal(c.model.completed,false);assert.equal(s.saved().pomodoro.rounds[0].items.length,0);s.storage.setItem=original;c.actions.retryOralSave();assert.equal(c.model.completed,true);assert.equal(s.saved().pomodoro.rounds[0].items.length,1);c.actions.retryOralSave();assert.equal(s.saved().pomodoro.rounds[0].items.length,1);}finally{s.close();}
});
test('correct independent review is not a new word; failed save retry is atomic',()=>{
 const s=setup();try{const c=s.controller;c.actions.startWordReview();c.actions.reviewInput(c.model.word.word);s.fail(true);c.actions.submitReview();assert.equal(c.model.reviewUnsaved,true);assert.equal(s.saved().pomodoro.rounds[0].items.length,0);s.fail(false);c.actions.retryReviewSave();const r=s.saved().pomodoro.rounds[0];assert.equal(r.goal,0);assert.equal(r.items.length,1);assert.equal(r.items[0].newWord,false);c.actions.retryReviewSave();assert.equal(s.saved().pomodoro.rounds[0].items.length,1);}finally{s.close();}
});
test('timer saves retain unknown data and expired accounts cannot mutate',()=>{
 const s=setup();try{const c=s.controller;s.records[c.model.storageKey]=JSON.stringify({version:1,words:{},lessons:{},custom:{keep:true}});c.actions.pomodoroStart();assert.deepEqual(s.saved().custom,{keep:true});const before=s.records[c.model.storageKey];s.expire();assert.throws(()=>c.actions.pomodoroPause(),/expired/);s.elapse(60000);assert.equal(s.records[c.model.storageKey],before);}finally{s.close();}
});
test('historical full-score point navigation is not new learning, while fresh full answers count',()=>{
 const s=setup();try{const c=s.controller,P=s.w.GrowingEnglishPointCourses.get('english-8a-01').practice,l=c.model.lessons[0],p=P.groups[l.id][0];c.actions.lesson(l.id);const record=P.empty();for(const q of p.questions)record.answers[q.id]=q.type==='fill'?{texts:q.answers.map(forms=>forms[0]),checked:true}:{choice:q.answer,checked:true};const saved=c.actions.pointSave(l.id,p.id,record,null);assert.equal(s.saved().pomodoro.rounds[0].items.length,1);s.elapse(30*60000);c.actions.pomodoroStart();c.actions.pointSave(l.id,p.id,{...saved,index:1},saved);assert.equal(s.saved().pomodoro.rounds[1].items.length,0);}finally{s.close();}
});
test('quiz only enters upon current correct answers and failing later cannot re-use historical best',()=>{
 const s=setup();try{const c=s.controller,l=c.model.lessons[0];c.actions.lesson(l.id);c.actions.quiz();c.actions.submitQuiz(l.questions.map(q=>q.answer));assert.equal(s.saved().pomodoro.rounds[0].items.length,1);s.elapse(30*60000);c.actions.pomodoroStart();c.actions.quiz();c.actions.submitQuiz(l.questions.map(()=>'wrong'));assert.equal(s.saved().pomodoro.rounds[1].items.length,0);}finally{s.close();}
});
test('sentence completion comes from saved valid records, recovers failed course write, and never imports old history',()=>{
 const s=setup();try{const c=s.controller,unit=s.w.SentenceDemo.units['english-8a-01'],sentences=unit.topics.flatMap(t=>t.sentences),SP=s.w.EnglishSentenceProgress,key=SP.key('english-8a-01');let raw=SP.complete(null,sentences[0],{wrong:0,hints:0,revealed:false},s.at-100);s.records[key]=JSON.stringify(raw);c.actions.navigate('sentences');s.elapse(1000);assert.equal(c.model.pomodoro.rounds[0].items.length,0);raw=SP.complete(raw,sentences[1],{wrong:0,hints:0,revealed:false},s.at);s.records[key]=JSON.stringify(raw);s.fail(true);s.w.dispatchEvent(new s.w.CustomEvent('english:sentence-saved'));assert.equal(s.saved().pomodoro.rounds[0].items.length,0);s.fail(false);c.actions.pomodoroRetry();assert.equal(s.saved().pomodoro.rounds[0].items.length,1);s.elapse(1000);assert.equal(s.saved().pomodoro.rounds[0].items.length,1);const restored=setup(s.records);try{assert.equal(restored.controller.model.pomodoro.rounds[0].items.length,1);}finally{restored.close();}}finally{s.close();}
});
test('corrupt pomodoro does not get erased and exposes a retryable error',()=>{
 const key='growing-english-course-v1:english-8a-01',raw=JSON.stringify({version:1,words:{},lessons:{},pomodoro:{version:1,unitId:'english-8a-02',rounds:[]}}),s=setup({[key]:raw});try{assert.match(s.controller.model.pomodoro.error,/单元/);s.controller.actions.pomodoroStart();assert.equal(s.records[key],raw);}finally{s.close();}
});
test('legacy recalled draft and directly linked lesson start timing on real learning actions',()=>{
 const s=setup();const c=s.controller;c.actions.recall();c.actions.recallInput('fri');const raw=s.saved();delete raw.pomodoro;s.records[c.model.storageKey]=JSON.stringify(raw);s.close();
 const restored=setup(s.records);try{const r=restored.controller;assert.equal(r.model.view,'recall');assert.equal(r.model.pomodoro.rounds.length,0);r.actions.recallInput(r.model.word.word);r.actions.submitRecall();assert.equal(r.model.pomodoro.rounds[0].goal,10);}finally{restored.close();}
 const linked=setup({},1,'&lesson='+c.model.lesson.id);try{const l=linked.controller;assert.equal(l.model.view,'lesson');l.actions.quiz();l.actions.submitQuiz(l.model.lesson.questions.map(q=>q.answer));assert.equal(linked.saved().pomodoro.rounds[0].items.length,1);}finally{linked.close();}
});
test('Feynman valid new grade counts but drafts and historical best do not',async()=>{
 let score=9;const s=setup({},1,'',async()=>JSON.stringify({score,feedback:'已核对',gaps:[],criticalErrors:[]}));try{const c=s.controller;c.actions.navigate('feynman');c.actions.feynmanDraft('定义、适用条件、例子和易错点');assert.equal(s.saved().pomodoro.rounds[0].items.length,0);await c.actions.gradeFeynman();assert.equal(s.saved().pomodoro.rounds[0].items.length,1);s.elapse(30*60000);c.actions.pomodoroStart();c.actions.feynmanDraft('修改我的解释和例子');assert.equal(s.saved().pomodoro.rounds[1].items.length,0);score=2;await c.actions.gradeFeynman();assert.equal(s.saved().pomodoro.rounds[1].items.length,0);}finally{s.close();}
});
test('concurrent timer changes preserve a formal draft and manual early resume cancels the old deadline',()=>{
 const s=setup();try{const c=s.controller;c.actions.recall();c.actions.recallInput('fri');const other=setup(s.records);try{other.controller.actions.pomodoroPause();c.actions.recallInput('frien');assert.equal(c.model.reviewUnsaved,false);assert.equal(c.model.recallDraft,'frien');assert.ok(s.saved().pomodoro.rounds[0].pauseUntil);s.elapse(10000);c.actions.pomodoroResume();s.elapse(290000);assert.equal(c.model.pomodoro.rounds[0].pauseUntil,null);assert.equal(c.model.pomodoro.rounds[0].elapsedMs,290000);}finally{other.close();}}finally{s.close();}
});
