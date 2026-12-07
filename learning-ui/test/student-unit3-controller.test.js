import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {JSDOM} from 'jsdom';
const require=createRequire(import.meta.url),base=new URL('../../app/src/main/assets/web/',import.meta.url),KEY='wordops_8A_unit3';
const learningClient=require('../../scripts/learning-test-client.cjs');

for(const passed of [true,false])test(`Unit3 oral result storage retry captures original event once (passed=${passed})`,async()=>{
 const saved={wordRuns:{w1:{phase:'verify',answers:Array(7).fill('learner'),mastery:{answers:Array(7).fill('learner'),pluralAnswer:'learners',draft:'名词，学习者'},seconds:15}}};
 const f=await fixture({saved,request:async()=>JSON.stringify({meaningPassed:passed,posPassed:true,feedback:passed?'准确':'词义不完整',errors:passed?[]:['补充词义']})}),client=learningClient();f.w.GrowingLearning=client.learning;
 try{const c=f.c;c.actions.word('w1');const write=f.w.Storage.prototype.setItem;
  f.w.Storage.prototype.setItem=function(key,value){if(key===KEY&&JSON.parse(value).wordRuns.w1?.mastery?.oral)throw Error('quota');return write.call(this,key,value);};
  await c.studyActions.gradeOral();const oral=c.snapshot().verification.oral;assert.ok(c.snapshot().storageError);assert.equal(client.events().length,0);
  c.studyActions.retryReviewSave();assert.equal(client.events().length,0);f.w.Storage.prototype.setItem=write;c.studyActions.retryOralSave();c.studyActions.retryReviewSave();c.actions.retrySave();
  assert.equal(client.events().length,1);assert.equal(client.events()[0].source,'word-oral');assert.equal(client.events()[0].answer,oral.answer);assert.equal(client.events()[0].verdict,passed?'correct':'incorrect');assert.equal(!!c.snapshot().mastered.w1,passed);
  const restored=await fixture({saved:JSON.parse(f.w.localStorage.getItem(KEY))});restored.w.GrowingLearning=client.learning;
  try{restored.c.actions.word('w1');restored.c.actions.retrySave();assert.equal(client.events().length,1);}finally{restored.close();}
 }finally{f.close();}
});

test('Unit3 actual recall and quiz produce separate answer snapshots; opening old mastery emits nothing',async()=>{
 const f=await fixture({saved:{mastered:{w2:{protocol:'seven-recalls',answers:Array(7).fill('feed'),at:1000}}}}),client=learningClient();f.w.GrowingLearning=client.learning;
 try{const c=f.c;c.actions.word('w1');assert.equal(client.events().length,0);c.actions.startWord();c.actions.finishMemory();c.actions.recallInput('wrong');c.actions.submitRecall();c.actions.submitRecall();assert.equal(client.events().length,1);assert.equal(client.events()[0].answer,'wrong');assert.equal(client.events()[0].verdict,'incorrect');
  c.actions.startQuiz('word','w1');const q=c.snapshot().quiz.items[0];if(q.type==='choice')c.actions.pick(q.answer);else c.actions.quizInput(q.answer[0]);c.actions.submitQuiz();assert.equal(client.events().length,2);assert.equal(client.events()[1].source,'unit3-quiz');assert.equal(client.events()[1].verdict,'correct');
 }finally{f.close();}
});
test('Unit3 consecutive recall clears errors immediately and shared study preserves old mastery',async()=>{
 const f=await fixture({saved:{mastered:{w2:{protocol:'seven-recalls',answers:Array(7).fill('feed'),at:1000}}}});
 try{const c=f.c;c.actions.word('w1');c.actions.startWord();c.actions.finishMemory();c.actions.recallInput('learner');c.actions.submitRecall();assert.equal(c.snapshot().wordRun.answers.length,1);c.actions.recallInput('wrong');c.actions.submitRecall();assert.equal(c.snapshot().wordRun.answers.length,0);assert.equal(c.snapshot().wordRun.phase,'recall');assert.equal(c.snapshot().study.wordPassed.w2,true);assert.equal(c.snapshot().study.words[0].id,'w1');}finally{f.close();}
});
async function fixture({saved,active=()=>true,request=async()=>''}={}){
 const dom=new JSDOM('<main></main>',{url:'https://learn.test/word-ops-unit3/index.html',runScripts:'outside-only'}),w=dom.window,html=await readFile(new URL('word-ops-unit3/index.html',base),'utf8'),scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)];
 for(const source of ['data.js','word-details.js','exam-data.js','word-practice.js','study.js','word-efficiency.js','learning-time.js']){const script=[...html.matchAll(/<script\b[^>]*data-source="([^"]+)"[^>]*>([\s\S]*?)<\/script>/gi)].find(match=>match[1]===source);assert.ok(script,source);w.eval(script[2]);}
 for(const [name,file] of Object.entries({WordMasteryRules:'word-mastery-rules.js',GrowingRewards:'reward-engine.js',GrowingEnglishUnitScore:'english-unit-score.js',GrowingEnglishScore:'english-score.js',GrowingEnglishWordReview:'english-word-review.js'}))w[name]=require('../../app/src/main/assets/web/app-design/'+file);
 w.UnitRewards={register(){},update(){}};w.GrowingCourseSpeech={create:()=>({play(){},stop(){}})};w.GrowingCourseAI={request};w.SentenceDemo={units:{'english-8a-03':{topics:[]}}};
 if(saved!==undefined)w.localStorage.setItem(KEY,typeof saved==='string'?saved:JSON.stringify(saved));w.eval(await readFile(new URL('app-design/student-unit3-course.js',base),'utf8'));
 const c=w.GrowingStudentUnit3Course.create({storage:w.localStorage,active});return {w,c,close(){c.destroy();w.close();}};
}
test('Unit3 core-error cap, full grade persistence and reset use the shared score',async()=>{
 const f=await fixture({request:async()=>JSON.stringify({score:98,criticalErrors:['核心错误'],good:[],gap:[],question:'',comment:'请订正'})});
 try{f.c.actions.feynman('adverbs');f.c.actions.feynmanDraft('副词比较级的解释与举例');await f.c.actions.gradeFeynman();
  const raw=JSON.parse(f.w.localStorage.getItem(KEY)),day=f.w.Unit3Study.today();assert.equal(raw.studyHistory.days[day].feynman.adverbs.best,75);
  const g=await fixture({saved:raw});try{const l=g.w.GrowingEnglishUnitScore.lessonResult({id:'adverbs'},raw,true);assert.equal(l.feynman,7.5);assert.equal(l.mastered,false);g.c.actions.reset(true);assert.deepEqual(JSON.parse(g.w.localStorage.getItem(KEY)).feynman,{});}finally{g.close();}
 }finally{f.close();}
});

test('Unit3 review schedules first answers only, keeps historic mastery and resumes saved sessions',async()=>{
 const f=await fixture({saved:{mastered:{w1:{protocol:'seven-recalls',answers:Array(7).fill('learner'),at:1000},w2:{protocol:'seven-recalls',answers:Array(7).fill('feed'),at:1000}}}});
 try{const c=f.c,a=c.studyActions;a.startReview();assert.equal(c.snapshot().study.view,'review');assert.equal(c.snapshot().study.word.id,'w1');a.reviewInput('wrong');a.submitReview();let saved=JSON.parse(f.w.localStorage.getItem(KEY));assert.equal(saved.wordReview.w1.level,0);assert.equal(saved.wordReviewSession.ids.length,3);const due=saved.wordReview.w1.due;a.submitReview();assert.equal(JSON.parse(f.w.localStorage.getItem(KEY)).wordReviewSession.ids.length,3);a.reviewNext();assert.equal(c.snapshot().study.word.id,'w2');a.reviewInput('feed');a.submitReview();a.reviewNext();a.reviewInput('learner');a.submitReview();a.reviewNext();saved=JSON.parse(f.w.localStorage.getItem(KEY));assert.equal(saved.wordReview.w1.due,due);assert.equal(saved.wordReview.w1.level,0);assert.equal(saved.wordReview.w2.level,1);assert.equal(saved.wordReviewSession.finished,true);assert.equal(c.snapshot().study.wordPassed.w1,true);assert.equal(c.snapshot().study.reviewSummary.correct,1);
  const again=await fixture({saved});try{assert.equal(again.c.snapshot().study.reviewPlan.dueIds.length,0);assert.equal(again.c.snapshot().study.wordPassed.w1,true);}finally{again.close();}
 }finally{f.close();}
});

test('Unit3 interrupted old recall keeps only correct suffix and formal save failures block duplicate answers',async()=>{
 const f=await fixture({saved:{wordRuns:{w1:{phase:'recall',answers:['learner','bad','learner'],input:'learner',seconds:15}}}});
 try{const c=f.c,a=c.studyActions;a.word('w1');a.recall();assert.equal(c.snapshot().study.run.answers.length,1);assert.equal(c.snapshot().study.recallDraft,'learner');const original=f.w.Storage.prototype.setItem;f.w.Storage.prototype.setItem=function(key,value){if(key===KEY)throw Error('quota');return original.call(this,key,value);};a.submitRecall();assert.equal(c.snapshot().study.run.answers.length,2);assert.equal(c.snapshot().study.reviewUnsaved,true);a.recallInput('learner');a.submitRecall();assert.equal(c.snapshot().study.run.answers.length,2);f.w.Storage.prototype.setItem=original;a.retryReviewSave();assert.equal(c.snapshot().study.reviewUnsaved,false);assert.equal(JSON.parse(f.w.localStorage.getItem(KEY)).wordRuns.w1.answers.length,2);a.submitRecall();assert.equal(c.snapshot().study.run.answers.length,2);
 }finally{f.close();}
});

test('Unit3 malformed review archive stays untouched and inactive study actions cannot write',async()=>{
 const raw={wordReviewSession:{ids:['missing'],index:0,draft:'',finished:false,firstCount:1,correct:0}},f=await fixture({saved:raw});try{f.c.studyActions.startReview();assert.equal(f.w.localStorage.getItem(KEY),JSON.stringify(raw));assert.ok(f.c.snapshot().study.reviewError);}finally{f.close();}
 let active=true;const g=await fixture({active:()=>active});try{g.c.studyActions.word('w1');g.c.studyActions.recall();const before=g.w.localStorage.getItem(KEY);active=false;g.c.studyActions.recallInput('learner');g.c.studyActions.submitRecall();assert.equal(g.w.localStorage.getItem(KEY),before);}finally{g.close();}
});

test('Unit3 rejects invalid calendar dates, null plans and malformed review feedback without rewriting',async()=>{
 const cases=[{wordReview:null},{wordReviewSession:false},{wordReview:{w1:{level:1,due:'2026-02-30',lastDay:'2026-02-01'}}},{wordReviewSession:{ids:['w1'],index:0,draft:'learner',hinted:false,finished:false,firstCount:1,correct:0,feedback:{correct:true,hinted:false,retry:false,answer:'learner',wordId:'w2'}}}];
 for(const saved of cases){const f=await fixture({saved});try{assert.ok(f.c.snapshot().study.reviewError);f.c.studyActions.startReview();assert.equal(f.w.localStorage.getItem(KEY),JSON.stringify(saved));}finally{f.close();}}
});

test('Unit3 refuses to overwrite another page changes during recall',async()=>{
 const f=await fixture();try{const a=f.c.studyActions;a.word('w1');a.recall();const external=JSON.parse(f.w.localStorage.getItem(KEY));external.extension='another page';f.w.localStorage.setItem(KEY,JSON.stringify(external));a.recallInput('learner');a.submitRecall();assert.equal(f.c.snapshot().study.reviewUnsaved,true);assert.equal(f.w.localStorage.getItem(KEY),JSON.stringify(external));a.retryReviewSave();assert.equal(f.w.localStorage.getItem(KEY),JSON.stringify(external));}finally{f.close();}
});

test('Unit3 first formal answer schedules review and refresh restores closed-book draft without exposing card',async()=>{
 const f=await fixture();try{const a=f.c.studyActions;a.word('w1');a.recall();a.recallInput('learner');a.submitRecall();a.recallInput('lear');const saved=JSON.parse(f.w.localStorage.getItem(KEY));assert.equal(saved.wordReview.w1.level,1);assert.equal(saved.activeWordRecall,'w1');assert.equal(new URL(f.w.location.href).searchParams.has('node'),false);const g=await fixture({saved});try{assert.equal(g.c.snapshot().study.view,'recall');assert.equal(g.c.snapshot().study.run.answers.length,1);assert.equal(g.c.snapshot().study.recallDraft,'lear');g.c.studyActions.navigate('word');const peeked=JSON.parse(g.w.localStorage.getItem(KEY));assert.equal(peeked.wordRuns.w1.hinted,true);assert.equal(peeked.wordReview.w1.level,0);}finally{g.close();}}finally{f.close();}
});

test('Unit3 review grants one daily formal credit, resets unmastered mistakes, and records answer exposure',async()=>{
 const today=new Date().toISOString().slice(0,10),saved={wordReview:{w1:{level:0,due:'2020-01-01',lastDay:'2020-01-01'}},wordRuns:{w1:{phase:'recall',answers:['learner'],input:'',seconds:15}}};
 const f=await fixture({saved});try{const a=f.c.studyActions;a.startReview();a.reviewInput('learner');a.submitReview();assert.equal(f.c.snapshot().study.reviewSummary.correct,1);let raw=JSON.parse(f.w.localStorage.getItem(KEY));assert.equal(raw.wordRuns.w1.answers.length,2);a.submitReview();assert.equal(JSON.parse(f.w.localStorage.getItem(KEY)).wordRuns.w1.answers.length,2);a.reviewNext();raw=JSON.parse(f.w.localStorage.getItem(KEY));raw.wordReview.w1.due='2020-01-01';raw.wordReviewSession=null;
  const g=await fixture({saved:raw});try{const b=g.c.studyActions;b.startReview();b.reviewInput('learner');b.submitReview();assert.equal(JSON.parse(g.w.localStorage.getItem(KEY)).wordRuns.w1.answers.length,2);}finally{g.close();}
  const h=await fixture({saved});try{const b=h.c.studyActions;b.startReview();b.reviewInput('lea');const resumed=await fixture({saved:JSON.parse(h.w.localStorage.getItem(KEY))});try{assert.equal(resumed.c.snapshot().study.view,'review');assert.equal(resumed.c.snapshot().study.reviewSession.draft,'lea');}finally{resumed.close();}b.navigate('words');b.startReview();b.reviewInput('learner');b.submitReview();const r=JSON.parse(h.w.localStorage.getItem(KEY));assert.equal(r.wordReviewSession.hintCount,1);assert.equal(r.wordReviewSession.correct,0);assert.equal(r.wordRuns.w1.answers.length,0);assert.equal(r.wordReview.w1.level,0);}finally{h.close();}
 }finally{f.close();}
});
test('Unit3 preserves exact word/question IDs, five-question plans and historical data',async()=>{
 const f=await fixture({saved:{seen:[],best:{adverbs:80},wrongs:{},records:[{title:'旧考核',score:4,total:5}],drafts:{adverbs:'旧复述'},extension:'保留'}});try{const m=f.c.snapshot();assert.equal(m.words.length,f.w.UNIT3.words.length);f.c.actions.word('w1');assert.equal(f.c.snapshot().practice.length,5);assert.equal(JSON.stringify(f.c.snapshot().practice.map(p=>p.question.id)),JSON.stringify(f.w.UNIT3.wordPractice.w1.items.map(p=>p.id)));f.c.actions.feynman('adverbs');assert.equal(f.c.snapshot().feynmanDraft,'旧复述');f.c.actions.feynmanDraft('新复述');assert.equal(JSON.parse(f.w.localStorage.getItem(KEY)).extension,'保留');assert.equal(JSON.parse(f.w.localStorage.getItem(KEY)).records[0].title,'旧考核');}finally{f.close();}
});
test('Unit3 keeps w34 case-sensitive across seven recalls and requires plural/oral verification',async()=>{
 const f=await fixture({request:async()=>JSON.stringify({meaningPassed:true,posPassed:true,feedback:'词义词类准确',errors:[]})});try{const c=f.c;c.actions.word('w34');c.actions.startWord();c.actions.finishMemory();for(let i=0;i<7;i++){c.actions.recallInput(f.w.UNIT3.words.find(w=>w.id==='w34').en.toLowerCase());c.actions.submitRecall();}assert.equal(c.snapshot().wordRun.phase,'recall');assert.equal(c.snapshot().wordRun.answers.length,0);assert.equal(c.snapshot().mastered.w34,undefined);
  c.actions.word('w1');c.actions.startWord();c.actions.finishMemory();for(let i=0;i<7;i++){c.actions.recallInput('learner');c.actions.submitRecall();}assert.equal(c.snapshot().wordRun.phase,'verify');assert.equal(c.snapshot().verifyStage,'plural');c.actions.verifyInput('learners');c.actions.submitVerify();assert.equal(c.snapshot().verifyStage,'oral');c.actions.oralDraft('名词，学习者');await c.actions.gradeOral();assert.equal(c.snapshot().wordRun.phase,'result');assert.equal(c.snapshot().mastered.w1.protocol,'word-mastery-v2');assert.ok(c.snapshot().studyHistory.days[f.w.Unit3Study.today()].words.w1.passes);assert.ok(c.snapshot().wordEfficiency.w1.last);
 }finally{f.close();}
});
test('Unit3 wrongbook, five-question result and best/history keep original semantics',async()=>{
 const f=await fixture();try{const c=f.c;c.actions.startQuiz('word','w1');const ids=c.snapshot().quiz.items.map(q=>q.id);let wrongId;while(c.snapshot().view!=='result'){const m=c.snapshot(),q=m.quiz.items[m.quiz.index];if(!m.quiz.answered){if(q.type==='choice')c.actions.pick(m.quiz.index===0?(q.answer+1)%q.opts.length:q.answer);else c.actions.quizInput(m.quiz.index===0?'incorrect':q.answer[0]);if(m.quiz.index===0)wrongId=q.id;}c.actions.submitQuiz();}let saved=JSON.parse(f.w.localStorage.getItem(KEY));assert.equal(saved.records.at(-1).score,4);assert.equal(saved.records.at(-1).total,5);assert.equal(saved.wrongs[wrongId].count,1);assert.equal(JSON.stringify(c.snapshot().quiz.answers.map(a=>a.id)),JSON.stringify(ids));c.actions.startQuiz('single',wrongId);const q=c.snapshot().quiz.items[0];if(q.type==='choice')c.actions.pick(q.answer);else c.actions.quizInput(q.answer[0]);c.actions.submitQuiz();assert.equal(c.snapshot().wrongs.length,0);assert.equal(JSON.parse(f.w.localStorage.getItem(KEY)).records.length,1);}finally{f.close();}
});
test('Unit3 corrupt archive remains untouched and inactive account rejects late oral grade',async()=>{
 const bad=await fixture({saved:'{bad'});try{bad.c.actions.word('w1');bad.c.actions.startWord();assert.equal(bad.w.localStorage.getItem(KEY),'{bad');assert.match(bad.c.snapshot().storageError,/原|读取/);}finally{bad.close();}
 let resolve,valid=true;const f=await fixture({active:()=>valid,request:()=>new Promise(r=>resolve=r),saved:{wordRuns:{w1:{phase:'verify',answers:Array(7).fill('learner'),mastery:{answers:Array(7).fill('learner'),pluralAnswer:'learners',draft:'名词，学习者'},seconds:15}}}});try{f.c.actions.word('w1');const task=f.c.actions.gradeOral(),before=f.w.localStorage.getItem(KEY);valid=false;f.c.destroy();resolve('{}');await task;assert.equal(f.w.localStorage.getItem(KEY),before);}finally{f.close();}
});
test('Unit3 failed plural or oral validation never grants mastery; retry save completes without losing draft',async()=>{
 let passed=false;const f=await fixture({request:async()=>JSON.stringify({meaningPassed:passed,posPassed:passed,feedback:'请检查词类',errors:passed?[]:['词义词类未完整']})});try{const c=f.c;c.actions.word('w1');c.actions.startWord();c.actions.finishMemory();for(let i=0;i<7;i++){c.actions.recallInput('learner');c.actions.submitRecall();}c.actions.verifyInput('learneres');c.actions.submitVerify();assert.equal(c.snapshot().verifyStage,'plural');c.actions.verifyInput('learners');c.actions.submitVerify();c.actions.oralDraft('名词，学习者');await c.actions.gradeOral();assert.equal(c.snapshot().mastered.w1,undefined);assert.equal(c.snapshot().wordRun.phase,'verify');passed=true;const original=f.w.Storage.prototype.setItem;f.w.Storage.prototype.setItem=function(key,value){if(key===KEY&&JSON.parse(value).wordRuns.w1?.phase==='result')throw Error('quota');return original.call(this,key,value);};await c.actions.gradeOral();assert.equal(c.snapshot().mastered.w1,undefined);assert.equal(c.snapshot().verification.draft,'名词，学习者');assert.match(c.snapshot().storageError,/quota/);f.w.Storage.prototype.setItem=original;c.actions.retrySave();assert.equal(c.snapshot().mastered.w1.protocol,'word-mastery-v2');assert.equal(c.snapshot().wordRun.phase,'result');}finally{f.close();}
});
test('Unit3 feynman retains 100-point schema and refuses a result arriving after timeout',async()=>{
 let deferred=false,resolve;const f=await fixture({request:async()=>deferred?new Promise(r=>resolve=r):JSON.stringify({score:88,criticalErrors:[],good:['清楚'],gap:['例子'],question:'怎样应用',comment:'继续努力'})});try{const c=f.c;c.actions.feynman('adverbs');c.actions.feynmanDraft('副词修饰动作，比较级用于两者比较。');await c.actions.gradeFeynman();assert.equal(c.snapshot().feynmanResult.score,88);const today=f.w.Unit3Study.today();assert.equal(c.snapshot().studyHistory.days[today].feynman.adverbs.attempts,1);deferred=true;const realTimeout=f.w.setTimeout;let expire;f.w.setTimeout=(fn,ms)=>ms===90000?(expire=fn,12345):realTimeout(fn,ms);const task=c.actions.gradeFeynman();expire();resolve(JSON.stringify({score:100,criticalErrors:[],good:[],gap:[],question:'',comment:'迟到'}));await task;assert.equal(c.snapshot().studyHistory.days[today].feynman.adverbs.attempts,1);assert.match(c.snapshot().message,/超时|取消/);f.w.setTimeout=realTimeout;}finally{f.close();}
});
test('Unit3 Feynman resets only below 80, retaining submitted answers and previous attempts',async()=>{
 for(const score of [79,80]){
  const f=await fixture({saved:{feynman:{adverbs:{attempts:[{score:9,feedback:'old'}]}}},request:async()=>JSON.stringify({score,criticalErrors:[],good:[],gap:[],question:'',comment:'feedback'})});
  try{const c=f.c;c.actions.feynman('adverbs');c.actions.feynmanDraft('My explanation and example');await c.actions.gradeFeynman();const saved=JSON.parse(f.w.localStorage.getItem(KEY));assert.equal(saved.drafts.adverbs,score<80?'':'My explanation and example');assert.equal(saved.feynman.adverbs.attempts.length,2);assert.equal(saved.feynman.adverbs.attempts[0].score,9);assert.equal(saved.feynman.adverbs.attempts.at(-1).answer,'My explanation and example');}finally{f.close();}
 }
});
test('Unit3 low Feynman result preserves the input if saving fails',async()=>{
 const f=await fixture({request:async()=>JSON.stringify({score:79,criticalErrors:[],good:[],gap:[],question:'',comment:'feedback'})});
 try{const c=f.c;c.actions.feynman('adverbs');c.actions.feynmanDraft('My explanation and example');const original=f.w.Storage.prototype.setItem;f.w.Storage.prototype.setItem=()=>{throw Error('quota');};await c.actions.gradeFeynman();assert.equal(c.snapshot().feynmanDraft,'My explanation and example');f.w.Storage.prototype.setItem=original;}finally{f.close();}
});
test('Unit3 reset preserves shared rewards and separate doubts while clearing original learning keys',async()=>{
 const f=await fixture({saved:{mastered:{w1:{protocol:'seven-recalls',answers:Array(7).fill('learner'),at:1000}},records:[{title:'旧成绩',score:5,total:5}],drafts:{adverbs:'旧复述'}}});try{const c=f.c;c.actions.doubtDraft('独立答疑应保留');assert.ok(c.snapshot().score.points>0);c.actions.saveReward(120,200,true);const before=JSON.parse(f.w.localStorage.getItem('growing-unit-rewards-v1:english-8a-03'));assert.ok(before.peak>0);assert.equal(c.actions.reset(true),true);assert.equal(c.snapshot().records.length,0);assert.equal(Object.keys(c.snapshot().mastered).length,0);assert.equal(c.snapshot().rewardLedger.peak,before.peak);assert.equal(JSON.parse(f.w.localStorage.getItem('growing-english-doubts-v1:english-8a-03')).draft,'独立答疑应保留');}finally{f.close();}
});
test('Unit3 quiz cancel, knowledge reading and day summaries keep separate evidence',async()=>{
 let resolve;const f=await fixture({request:()=>new Promise(r=>resolve=r)});try{const c=f.c;c.actions.cards(f.w.UNIT3.lessons[0].id);const card=c.snapshot().card;assert.ok(c.snapshot().seen.includes(card.id));assert.ok(c.snapshot().studyHistory.days[f.w.Unit3Study.today()].cards.includes(card.id));c.actions.doubtDraft('这个句式是什么意思？');const asking=c.actions.ask();c.actions.cancel();resolve('迟到解释');await asking;assert.equal(c.snapshot().doubt.messages.length,0);assert.equal(c.snapshot().doubt.draft,'这个句式是什么意思？');c.actions.range(7);c.actions.metric('points');assert.equal(c.snapshot().range,7);assert.equal(c.snapshot().metric,'points');}finally{f.close();}
});
