const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const web=path.join(__dirname,'../app/src/main/assets/web/app-design');
const learningClient=require('./learning-test-client.cjs');

test('word stars toggle independently after foreground time is saved in the list and detail',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-06',true);
 try{
  const c=s.controller,key=c.model.storageKey,[a,b]=c.model.words;
  let view=c.model,now=Date.now();
  c.subscribe(model=>{view=model;});
  s.w.Date=class extends Date{static now(){return now;}};
  function tick(){
   now+=10000;
   c.beforeLeave();
   assert.ok(JSON.parse(s.records[key]).learningTime);
  }
  function toggle(word,expected){
   c.actions.markWord(word.id,!view.state.starredWordIds?.includes(word.id));
   assert.deepEqual([...view.state.starredWordIds],expected);
   assert.deepEqual(JSON.parse(s.records[key]).starredWordIds,expected);
  }
  toggle(a,[a.id]);
  tick();
  toggle(b,[a.id,b.id]);
  toggle(a,[b.id]);
  toggle(a,[b.id,a.id]);
  c.actions.word(b.id);
  tick();
  toggle(b,[a.id]);
  toggle(b,[a.id,b.id]);
 }finally{s.close();}
});

test('word stars merge with fresh account data, survive navigation and leave mastery untouched',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-06',true);
 try{
  const c=s.controller,key=c.model.storageKey,[first,second]=c.model.words;
  const read=()=>JSON.parse(s.records[key]);
  c.actions.word(second.id);
  const old=read();
  s.records[key]=JSON.stringify({...old,starredWordIds:[first.id],otherLesson:{draft:'kept'}});
  c.actions.markWord(second.id,true);
  assert.deepEqual(read().starredWordIds,[first.id,second.id]);
  assert.deepEqual(read().otherLesson,{draft:'kept'});
  assert.deepEqual(read().words,old.words);
  c.actions.navigate('words');
  assert.equal(c.model.returnWordId,second.id);
  const write=s.storage.setItem;
  s.storage.setItem=()=>{throw Error('quota');};
  c.actions.markWord(first.id,false);
  assert.ok(c.model.starError);
  assert.ok(c.model.state.starredWordIds.includes(first.id));
  s.storage.setItem=write;
  c.actions.markWord(first.id,false);
  assert.equal(c.model.starError,'');
  assert.deepEqual(read().starredWordIds,[second.id]);
  s.expire();
  assert.throws(()=>c.actions.markWord(second.id,false),/expired/);
  assert.deepEqual(read().starredWordIds,[second.id]);
 }finally{s.close();}
});

for(const review of [true,false])for(const passed of [true,false])test(`oral save retry captures original evidence once (review=${review}, passed=${passed})`,async()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01',review),client=learningClient(),captured=[],question=client.learning.question;
 s.w.GrowingLearning={...client.learning,question(event,evidence){captured.push({event,evidence});return question(event,evidence);}};
 try{
  const c=s.controller,w=c.model.words.find(w=>w.word==='patient');c.actions.word(w.id);c.actions.recall();for(let i=0;i<7;i++)submit(c,w.word);
  const answer=passed?'形容词，耐心的':'名词，耐心的';c.actions.oralDraft(answer);
  const write=s.storage.setItem;s.storage.setItem=()=>{throw Error('quota');};await c.actions.gradeOral();
  const oral=JSON.parse(JSON.stringify(c.model.run.oral));assert.equal(client.events().filter(e=>e.source==='word-oral').length,0);
  c.actions.retryOralSave();assert.equal(client.events().filter(e=>e.source==='word-oral').length,0);
  s.storage.setItem=write;if(review&&passed)c.actions.retryReviewSave();else c.actions.retryOralSave();
  assert.equal(client.events().filter(e=>e.source==='word-oral').length,1);
  c.actions.retryOralSave();c.actions.retryOralSave();c.actions.retryReviewSave();
  const events=client.events().filter(e=>e.source==='word-oral');assert.equal(events.length,1);assert.equal(events[0].answer,answer);assert.equal(events[0].feedback,oral.feedback);assert.equal(events[0].verdict,passed?'correct':'incorrect');assert.equal(c.model.completed,passed);assert.deepEqual(JSON.parse(JSON.stringify(c.model.run.oral)),oral);
  const capture=captured.find(e=>e.event.source==='word-oral');assert.ok(capture.evidence);question(capture.event,capture.evidence);assert.equal(client.events().filter(e=>e.source==='word-oral').length,1,'stable evidence is deduplicated by the real queue');
  const restored=setup(s.records,async()=>'', 'unit=english-8a-01',review);restored.w.GrowingLearning=client.learning;
  try{restored.controller.actions.word(w.id);restored.controller.actions.recall();restored.controller.actions.retryOralSave();assert.equal(client.events().filter(e=>e.source==='word-oral').length,1);}finally{restored.close();}
 }finally{s.close();}
});

test('unconfirmed oral meaning is review unless POS is wrong, without changing mastery gates',async()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01',true),client=learningClient();s.w.GrowingLearning=client.learning;
 try{const c=s.controller,w=c.model.words.find(w=>w.word==='patient');c.actions.word(w.id);c.actions.recall();for(let i=0;i<7;i++)submit(c,w.word);
  for(const [answer,verdict] of [['形容词，愿意等别人把话讲完','review'],['名词，愿意等别人把话讲完','incorrect'],['形容词，耐心的','correct']]){
   c.actions.oralDraft(answer);await c.actions.gradeOral();const e=client.events().filter(e=>e.source==='word-oral').at(-1);assert.equal(e.verdict,verdict);assert.equal(e.answer,answer);assert.equal(c.model.completed,verdict==='correct');
  }
  assert.equal(client.events().filter(e=>e.source==='word-oral').length,3);
 }finally{s.close();}
});

test('English point bridge captures newly checked answers only, including assisted retry',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-05'),client=learningClient();s.w.GrowingLearning=client.learning;
 try{vm.runInContext(fs.readFileSync(path.join(web,'grammar-scenes/unit5-practice.js'),'utf8'),s.w);const c=s.controller,P=s.w.GrowingUnit5Practice,lessonId=Object.keys(P.groups)[0],p=P.groups[lessonId][0],q=p.questions[0];c.actions.lesson(lessonId);const record=P.empty();record.answers[q.id]={choice:q.answer,checked:false};let saved=c.actions.pointSave(lessonId,p.id,record,null);assert.equal(client.events().length,0);record.answers[q.id].checked=true;saved=c.actions.pointSave(lessonId,p.id,record,saved);assert.equal(client.events().length,1);saved=c.actions.pointSave(lessonId,p.id,record,saved);assert.equal(client.events().length,1);record.answers[q.id].checked=false;saved=c.actions.pointSave(lessonId,p.id,record,saved);record.answers[q.id].checked=true;record.answers[q.id].assisted=true;c.actions.pointSave(lessonId,p.id,record,saved);assert.equal(client.events().length,2);assert.equal(client.events()[1].assisted,true);assert.equal(client.events()[0].verdict,'correct');}finally{s.close();}
});

test('learning events capture actual English quiz submissions, never historical load, duplicates or failed saves',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-02'),client=learningClient();s.w.GrowingLearning=client.learning;
 try{const c=s.controller,l=c.model.lesson;c.actions.refresh();assert.equal(client.events().length,0);
  c.actions.quiz();const answers=l.questions.map(q=>q.answer);c.actions.submitQuiz(answers);c.actions.submitQuiz(answers);
  assert.equal(client.events().length,l.questions.length);assert.ok(client.events().every(e=>e.kind==='attempt'&&e.verdict==='correct'&&e.subject==='english'&&e.unitId==='english-8a-02'));
  assert.equal(client.events()[0].answer,answers[0]);assert.ok(client.events()[0].questionRevision);
  c.actions.quiz();s.storage.setItem=()=>{throw Error('quota');};c.actions.submitQuiz(answers);assert.equal(client.events().length,l.questions.length);
 }finally{s.close();}
});
test('word review uploads the real submitted wrong/hinted answer and ignores empty or duplicate review',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01',true),client=learningClient();s.w.GrowingLearning=client.learning;
 try{const c=s.controller;c.actions.startWordReview();c.actions.submitReview();assert.equal(client.events().length,0);c.actions.reviewHint();c.actions.reviewInput('incorrect-spelling');c.actions.submitReview();c.actions.submitReview();
  assert.equal(client.events().length,1);const [e]=client.events();assert.equal(e.answer,'incorrect-spelling');assert.equal(e.verdict,'incorrect');assert.equal(e.assisted,true);assert.equal(e.source,'word-review');
 }finally{s.close();}
});

test('daily word review and seven-spelling recall share one stable question revision',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01',true),client=learningClient();s.w.GrowingLearning=client.learning;
 try{const c=s.controller,word=c.model.word;c.actions.startWordReview();c.actions.reviewInput('incorrect-spelling');c.actions.submitReview();c.actions.navigate('words');c.actions.word(word.id);c.actions.recall();c.actions.recallInput(word.word);c.actions.submitRecall();
  const events=client.events();assert.equal(events.length,2);assert.equal(events[0].contentId,events[1].contentId);assert.equal(events[0].questionRevision,events[1].questionRevision);assert.equal(events[0].verdict,'incorrect');assert.equal(events[1].verdict,'correct');
 }finally{s.close();}
});
test('only valid saved feynman grades produce events',async()=>{
 for(const valid of [true,false]){const s=setup({},async()=>JSON.stringify(valid?{score:9,feedback:'有依据',criticalErrors:[]}:{score:9}), 'unit=english-8a-02'),client=learningClient();s.w.GrowingLearning=client.learning;
  try{const c=s.controller;c.actions.navigate('feynman');c.actions.feynmanDraft('这是我的解释和具体例子');await c.actions.gradeFeynman();assert.equal(client.events().length,valid?1:0);if(valid){assert.equal(client.events()[0].score,90);assert.equal(client.events()[0].source,'feynman');}}finally{s.close();}
 }
});
test('lesson quiz wrong counts persist per question, ignore duplicate or failed submits and preserve best evidence',()=>{
 const records={},s=setup(records,async()=>'', 'unit=english-8a-02');
 try{
  const c=s.controller,l=c.model.lesson,wrong=l.questions.map(q=>q.options.find(a=>a!==q.answer));
  for(let count=1;count<=3;count++){
   c.actions.quiz();c.actions.submitQuiz(wrong);c.actions.submitQuiz(wrong);
   const saved=JSON.parse(records[c.model.storageKey]).lessons[l.id];
   l.questions.forEach((q,i)=>assert.equal(saved.wrongCounts[q.id||l.id+':'+i],count));
   assert.deepEqual(JSON.parse(JSON.stringify(c.model.attempt.result.wrongCounts)),saved.wrongCounts);
  }
  c.actions.quiz();c.actions.submitQuiz(l.questions.map(q=>q.answer));
  const before=JSON.parse(records[c.model.storageKey]).lessons[l.id];assert.equal(before.bestQuiz.protocol,'three-correct');
  c.actions.quiz();const write=s.storage.setItem;s.storage.setItem=()=>{throw Error('quota');};c.actions.submitQuiz(wrong);s.storage.setItem=write;
  assert.deepEqual(JSON.parse(records[c.model.storageKey]).lessons[l.id],before);
  const restarted=setup(records,async()=>'', 'unit=english-8a-02');try{restarted.controller.actions.quiz();restarted.controller.actions.submitQuiz(wrong);const after=JSON.parse(records[c.model.storageKey]).lessons[l.id];assert.equal(after.bestQuiz.protocol,'three-correct');l.questions.forEach((q,i)=>assert.equal(after.wrongCounts[q.id||l.id+':'+i],4));}finally{restarted.close();}
 }finally{s.close();}
});
function submit(c,value){if(c.model.studyEnabled){c.actions.recallInput(value);c.actions.submitRecall();}else c.actions.submitRecall(value);}
test('formal recall immediately advances seven times, wrong spelling resets and empty repeated submit does nothing',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01',true);try{const c=s.controller,w=c.model.word;c.actions.recall();submit(c,w.word);submit(c,w.word);submit(c,'wrong');assert.equal(c.model.run.answers.length,0);assert.equal(c.model.recallDraft,'');assert.equal(c.model.recallFeedback,null);for(let i=1;i<=7;i++){submit(c,w.word);assert.equal(c.model.run.answers.length,i);assert.equal(c.model.recallDraft,'');assert.equal(c.model.recallFeedback,null);c.actions.submitRecall();assert.equal(c.model.run.answers.length,i);}assert.equal(c.model.stage,'plural');}finally{s.close();}
});
test('formal failed save preserves processed answer, retry never doubles count and old feedback resumes next attempt',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01',true);try{const c=s.controller,w=c.model.word;c.actions.recall();c.actions.recallInput(w.word);const write=s.storage.setItem;s.storage.setItem=()=>{throw Error('quota');};c.actions.submitRecall();assert.equal(c.model.run.answers.length,1);assert.equal(c.model.reviewUnsaved,true);assert.equal(c.model.recallDraft,'');c.actions.submitRecall();assert.equal(c.model.run.answers.length,1);s.storage.setItem=write;c.actions.retryReviewSave();assert.equal(c.model.reviewUnsaved,false);c.actions.submitRecall();assert.equal(c.model.run.answers.length,1);const raw=JSON.parse(s.records[c.model.storageKey]);raw.words[w.id].practice.recallFeedback={correct:true,answer:w.word,hinted:true};raw.words[w.id].practice.recallDraft=w.word;raw.words[w.id].practice.hinted=true;s.records[c.model.storageKey]=JSON.stringify(raw);const r=setup(s.records,async()=>'', 'unit=english-8a-01',true);try{assert.equal(r.controller.model.view,'recall');assert.equal(r.controller.model.run.answers.length,1);assert.equal(r.controller.model.recallDraft,'');assert.equal(r.controller.model.recallFeedback,null);assert.equal(r.controller.model.recallHinted,false);r.controller.actions.submitRecall();assert.equal(r.controller.model.run.answers.length,1);submit(r.controller,w.word);assert.equal(r.controller.model.run.answers.length,2);}finally{r.close();}}finally{s.close();}
});
test('direct word and node links expose pending daily or formal answers, unrelated links do not hint daily',()=>{
 for(const formal of [false,true])for(const parameter of ['word','node']){const s=setup({},async()=>'', 'unit=english-8a-01',true);try{const c=s.controller,w=c.model.word;if(formal){c.actions.recall();c.actions.recallInput('f');}else c.actions.startWordReview();const restored=setup(s.records,async()=>'',`unit=english-8a-01&${parameter}=${parameter==='node'?'word:':''}${w.id}`,true);try{const r=restored.controller;assert.equal(r.model.view,'word');if(formal){r.actions.recall();assert.equal(r.model.recallHinted,true);submit(r,w.word);assert.equal(r.model.run.answers.length,1);}else {r.actions.startWordReview();r.actions.reviewInput(w.word);r.actions.submitReview();assert.equal(r.model.reviewSession.feedback.hinted,true);assert.equal(r.model.reviewSession.correct,0);}}finally{restored.close();}}finally{s.close();}}
 const s=setup({},async()=>'', 'unit=english-8a-01',true);try{s.controller.actions.startWordReview();const other=s.controller.model.words[1],r=setup(s.records,async()=>'',`unit=english-8a-01&word=${other.id}`,true);try{assert.equal(r.controller.model.view,'word');assert.equal(r.controller.model.word.id,other.id);assert.equal(r.controller.model.reviewSession.hinted,false);}finally{r.close();}}finally{s.close();}
});
test('completed daily review returns to list without resetting its interval',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01',true);try{const c=s.controller,w=c.model.word;s.records[c.model.storageKey]=JSON.stringify({version:1,words:{},lessons:{},wordReview:{[w.id]:{level:1,due:'2020-01-01',lastDay:'2020-01-01'}}});c.actions.reloadReview();c.actions.startWordReview();c.actions.reviewInput(w.word);c.actions.submitReview();c.actions.reviewNext();const before=JSON.stringify(JSON.parse(s.records[c.model.storageKey]).wordReview);c.actions.navigate('words');assert.equal(JSON.stringify(JSON.parse(s.records[c.model.storageKey]).wordReview),before);assert.equal(JSON.parse(s.records[c.model.storageKey]).wordReview[w.id].level,2);}finally{s.close();}
});
test('old pilot URL directly restores daily draft without showing answers or marking hint; formal draft also resumes',()=>{
 for(const formal of [false,true]){const s=setup({},async()=>'', 'unit=english-8a-01&practice=word-pilot',true);try{const c=s.controller;if(formal){c.actions.recall();c.actions.recallInput('fri');}else {c.actions.startWordReview();c.actions.reviewInput('fri');}const restored=setup(s.records,async()=>'', 'unit=english-8a-01&practice=word-pilot',true);try{const m=restored.controller.model;assert.equal(m.view,formal?'recall':'review');assert.equal(formal?m.recallDraft:m.reviewSession.draft,'fri');assert.equal(formal?m.recallHinted:m.reviewSession.hinted,false);}finally{restored.close();}}finally{s.close();}}
});
test('invalid review dates, counters, feedback and unfinished end cursor are rejected without overwriting',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01',true);s.controller.actions.startWordReview();const key=s.controller.model.storageKey,base=JSON.parse(s.records[key]);s.close();
 for(const mutate of [r=>{r.wordReviewSession.index=r.wordReviewSession.ids.length;},r=>{r.wordReviewSession.correct=-1;},r=>{r.wordReviewSession.hintCount='1';},r=>{r.wordReviewSession.feedback={correct:true};},r=>{r.wordReview={u1w1:{level:0,due:'2026-02-30',lastDay:'2026-02-20'}};}]){const raw=JSON.parse(JSON.stringify(base));mutate(raw);const records={[key]:JSON.stringify(raw)},before=records[key],restored=setup(records,async()=>'', 'unit=english-8a-01',true);try{assert.equal(restored.controller.model.kind,'error');assert.equal(records[key],before);}finally{restored.close();}}
});
test('leaving an unanswered daily review exposes answers, schedules tomorrow and cannot earn independent credit',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01',true);try{const c=s.controller,w=c.model.word;c.actions.startWordReview();c.actions.navigate('words');let saved=JSON.parse(s.records[c.model.storageKey]);assert.equal(saved.wordReviewSession.hinted,true);assert.equal(saved.wordReview[w.id].level,0);assert.ok(saved.wordReview[w.id].due);c.actions.word(w.id);c.actions.startWordReview();c.actions.reviewInput(w.word);c.actions.submitReview();assert.equal(c.model.reviewSession.feedback.hinted,true);assert.equal(c.model.reviewSession.correct,0);saved=JSON.parse(s.records[c.model.storageKey]);assert.equal(saved.words[w.id].practice.answers.length,0);}finally{s.close();}
});
test('formal and daily hints schedule tomorrow immediately without submission',()=>{
 for(const formal of [true,false]){const s=setup({},async()=>'', 'unit=english-8a-01',true);try{const c=s.controller,w=c.model.word;if(formal)c.actions.recall();else c.actions.startWordReview();c.actions.reviewHint();const saved=JSON.parse(s.records[c.model.storageKey]);assert.equal(saved.wordReview[w.id].level,0);assert.ok(saved.wordReview[w.id].due);assert.equal(formal?saved.words[w.id].practice.hinted:saved.wordReviewSession.hinted,true);}finally{s.close();}}
});
test('formal recall persists drafts and feedback, blocks duplicate submissions and keeps plural gate',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01',true);try{const c=s.controller,w=c.model.word;c.actions.recall();c.actions.recallInput('fri');let restored=setup(s.records,async()=>'', 'unit=english-8a-01',true);try{restored.controller.actions.recall();assert.equal(restored.controller.model.recallDraft,'fri');}finally{restored.close();}submit(c,w.word);c.actions.submitRecall();assert.equal(c.model.run.answers.length,1);restored=setup(s.records,async()=>'', 'unit=english-8a-01',true);try{restored.controller.actions.recall();assert.equal(restored.controller.model.recallFeedback,null);}finally{restored.close();}for(let i=1;i<7;i++){c.actions.continueRecall();submit(c,w.word);}assert.equal(c.model.stage,'plural');assert.equal(c.model.recallFeedback,null);c.actions.recallInput('friendships');submit(c,'friendships');assert.equal(c.model.stage,'oral');assert.equal(c.model.wordFullyPassed,false);}finally{s.close();}
});
test('returning through word list to a pending word card marks answer exposed and hint survives refresh',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01',true);try{const c=s.controller,w=c.model.word;c.actions.recall();c.actions.recallInput('f');c.actions.navigate('words');c.actions.word(w.id);c.actions.recall();assert.equal(c.model.recallHinted,true);submit(c,w.word);assert.equal(c.model.run.answers.length,1);assert.equal(c.model.recallFeedback,null);c.actions.continueRecall();assert.equal(c.model.recallHinted,false);submit(c,w.word);assert.equal(c.model.run.answers.length,2);}finally{s.close();}
});
test('daily spelling contributes only one actual recall per day and never replaces formal mastery',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01',true);try{const c=s.controller,w=c.model.word;for(let i=0;i<2;i++){c.actions.startWordReview();c.actions.reviewInput(w.word);c.actions.submitReview();c.actions.reviewNext();}assert.equal(JSON.parse(s.records[c.model.storageKey]).words[w.id].practice.answers.length,1);assert.equal(c.model.wordPassed[w.id],false);c.actions.navigate('words');c.actions.recall();c.actions.reviewHint();submit(c,w.word);assert.equal(c.model.run.answers.length,2);submit(c,w.word);assert.equal(c.model.run.answers.length,3);const next=JSON.parse(s.records[c.model.storageKey]);next.words[w.id]={protocol:'seven-recalls',answers:Array(7).fill(w.word)};next.wordPilot={keep:true};s.records[c.model.storageKey]=JSON.stringify(next);c.actions.reloadReview();c.actions.navigate('words');c.actions.startWordReview();c.actions.reviewInput('wrong');c.actions.submitReview();const saved=JSON.parse(s.records[c.model.storageKey]);assert.equal(saved.words[w.id].protocol,'seven-recalls');assert.equal(saved.words[w.id].answers.length,7);assert.equal(saved.wordPilot.keep,true);}finally{s.close();}
});
test('merged review saves draft feedback and plan while preserving historical mastery',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01&practice=word-pilot',true);try{const c=s.controller;assert.equal(c.model.view,'words');c.actions.startWordReview();c.actions.reviewInput('wrong');c.actions.submitReview();assert.equal(c.model.reviewSession.feedback.correct,false);assert.equal(c.model.reviewSession.ids.length,2);const raw=JSON.parse(s.records[c.model.storageKey]);assert.equal(raw.words[c.model.word.id].practice.answers.length,0);assert.ok(raw.wordReview[c.model.word.id].due);const restored=setup(s.records,async()=>'', 'unit=english-8a-01',true);try{restored.controller.actions.startReview();assert.equal(restored.controller.model.reviewSession.feedback.answer,'wrong');restored.controller.actions.reviewNext();assert.equal(restored.controller.model.reviewSession.index,1);}finally{restored.close();}}finally{s.close();}
});
test('failed review save retains feedback and retry writes once; conflicts and account expiry protect storage',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01',true);try{const c=s.controller;c.actions.startWordReview();c.actions.reviewInput(c.model.word.word);const set=s.storage.setItem;s.storage.setItem=()=>{throw Error('quota');};c.actions.submitReview();assert.equal(c.model.reviewUnsaved,true);assert.equal(c.model.reviewSession.feedback.correct,true);c.actions.navigate('words');assert.equal(c.model.view,'review');s.storage.setItem=set;c.actions.retryReviewSave();assert.equal(c.model.reviewUnsaved,false);const before=s.records[c.model.storageKey];c.actions.retryReviewSave();assert.equal(s.records[c.model.storageKey],before);c.actions.reviewNext();c.actions.startWordReview();const external=JSON.parse(s.records[c.model.storageKey]);external.words.other={practice:{answers:[]}};s.records[c.model.storageKey]=JSON.stringify(external);c.actions.reviewInput('x');assert.equal(c.model.reviewUnsaved,true);assert.ok(JSON.parse(s.records[c.model.storageKey]).words.other);s.expire();assert.throws(()=>c.actions.retryReviewSave(),/expired/);}finally{s.close();}
});
test('Unit 6 daily entry restores through URL and shares guarded account storage',()=>{
 const f=setup({},async()=>'', 'unit=english-8a-06&daily=1&from=parent#keep');
 try{const c=f.controller;assert.equal(c.model.view,'daily');assert.equal(c.model.dailyAvailable,true);assert.equal(c.dailyPractice.unitId,'english-8a-06');assert.equal(c.dailyPractice.storage,f.storage);c.actions.navigate('lessons');assert.equal(new URL(f.w.location.href).searchParams.has('daily'),false);c.actions.navigate('daily');const url=new URL(f.w.location.href);assert.equal(url.searchParams.get('daily'),'1');assert.equal(url.searchParams.get('from'),'parent');assert.equal(url.hash,'#keep');f.expire();assert.throws(()=>c.dailyPractice.active(),/expired/);}finally{f.close();}
});
test('other English units do not expose an unconfigured daily entry',()=>{
 const f=setup({},async()=>'', 'unit=english-8a-03&daily=1');try{assert.equal(f.controller.model.dailyAvailable,false);assert.equal(f.controller.dailyPractice,null);const before=f.controller.model.view;assert.equal(f.controller.actions.navigate('daily'),false);assert.equal(f.controller.model.view,before);}finally{f.close();}
});
test('each configured English unit restores its own daily route and context',()=>{
 for(const unitId of Object.keys(require('../learning-ui/src/english-daily-units.json'))){const f=setup({},async()=>'', 'unit='+unitId+'&daily=1');try{assert.equal(f.controller.model.dailyAvailable,true);assert.equal(f.controller.model.view,'daily');assert.equal(f.controller.dailyPractice.unitId,unitId);assert.equal(f.controller.dailyPractice.storage,f.storage);}finally{f.close();}}
});
function setup(records={},request=async()=>'',query='unit=english-8a-01',review=false,cards=null,sourceBank=null){
 const w={URLSearchParams,AbortController,Date,Math,setTimeout,clearTimeout,setInterval,clearInterval,document:{hidden:false,hasFocus:()=>true,querySelector:()=>null,addEventListener(){},removeEventListener(){}},addEventListener(){},removeEventListener(){},dispatchEvent(){},CustomEvent:class{constructor(type,value){this.type=type;this.detail=value?.detail;}},UnitRewards:{register(){},update(){}},GrowingCourseSpeech:{create:()=>({stop(){},play(){}})}};w.window=w;
 w.URL=URL;w.location={href:'https://learn.test/english-course.html?'+query};w.history={state:{course:true},replaceState(state,title,url){this.state=state;w.location.href=String(url);}};
 w.GrowingVantHome={englishDailyUnits:Object.fromEntries([...Object.entries(require('../learning-ui/src/english-daily-units.json')).map(([id,c])=>[id,c.title]),['english-8a-06','Unit 6 Seasons']])};
 const context=vm.createContext(w);for(const file of ['curriculum.js','word-mastery-rules.js','english-sentence-progress.js','english-unit-score.js','english-score.js','english-engine.js','english-vocabulary.js','english-lessons.js','english-word-pilot-data.js','english-word-pilot-core.js','student-word-pilot.js','student-english-course.js'])vm.runInContext(fs.readFileSync(path.join(web,file),'utf8'),context);
 if(query.includes('english-8a-03'))vm.runInContext(fs.readFileSync(path.join(web,'english-unit3-data.js'),'utf8'),context);
 if(review)vm.runInContext(fs.readFileSync(path.join(web,'english-word-review.js'),'utf8'),context);
 if(cards)w.GrowingEnglishWordStudyData=cards;
 if(sourceBank){
  w.GrowingJiangnanhuiSource={bank:id=>id===sourceBank.unit?sourceBank:null};
  for(const [name,file] of [['GrowingMathSourceSession','math-source-session.js'],['GrowingMathSourceFigures','math-source-figures.js'],['GrowingMathSourceAnswer','math-source-answer.js'],['GrowingHandwriting','handwriting-core.js'],['GrowingApplicationPractice','application-practice.js']])w[name]=require(path.join(web,file));
  vm.runInContext(fs.readFileSync(path.join(web,'math-source-practice.js'),'utf8'),context);
 }
 const storage={getItem:key=>records[key]??null,setItem:(key,value)=>records[key]=value,removeItem:key=>delete records[key]};let alive=true;
 const controller=w.GrowingStudentEnglishCourse.create({params:new URL(w.location.href).searchParams,storage,active(){if(!alive)throw Error('session expired');},request});
 return {w,records,storage,controller,expire(){alive=false;},close(){controller.destroy();}};
}

test('English source routes preserve unrelated URL state and restore topic choice drafts after refresh',()=>{
 const q={id:'route-choice',signature:'route-choice',subject:'english',unitId:'english-8a-07',topic:'eng7-conjunctions',type:'choice',answer:1,options:['and','but','or','so'],prompt:'He is tired, ___ he keeps working.',explanation:'转折',level:'basic',application:true,minutes:1,reviewStatus:'verified',source:{documentId:'conj',title:'连词'}};
 const bank={unit:'english-8a-07',subject:'english',revision:'jnh-20261202-v1',preserveHistory:true,variableCount:true,nodes:['eng7-conjunctions'],questions:[q],resources:[{documentId:'conj',title:'连词',resourceType:'专题资料'}]};
 const records={},first=setup(records,async()=>'', 'unit=english-8a-07&from=parent&lesson=reading#keep',false,null,bank);let restored;
 try{
  assert.ok(first.controller.sourcePractice,first.controller.model.notice);first.controller.actions.sourceTopics();assert.equal(new URL(first.w.location.href).searchParams.get('sourceView'),'topics');
  first.controller.actions.sourceResource('conj');first.controller.sourcePractice.actions.filter('eng7-conjunctions','basic');first.controller.sourcePractice.actions.answer(q.id,1);
  let url=new URL(first.w.location.href);assert.equal(url.searchParams.get('unit'),'english-8a-07');assert.equal(url.searchParams.get('from'),'parent');assert.equal(url.searchParams.get('lesson'),'reading');assert.equal(url.hash,'#keep');assert.equal(url.searchParams.get('sourceResource'),'conj');assert.equal(url.searchParams.get('sourceTopic'),'eng7-conjunctions');
  restored=setup(records,async()=>'',url.search.slice(1)+url.hash,false,null,bank);
  assert.equal(restored.controller.model.view,'source-topic');assert.equal(restored.controller.sourcePractice.snapshot().questions[0].choice,1);assert.equal(restored.controller.sourcePractice.snapshot().filterLevel,'basic');
  restored.controller.actions.practice('source:eng7-conjunctions');url=new URL(restored.w.location.href);assert.equal(url.searchParams.get('sourceView'),'application');assert.equal(url.searchParams.get('sourceNode'),'eng7-conjunctions');assert.equal(url.searchParams.has('sourceResource'),false);
  restored.close();restored=setup(records,async()=>'',url.search.slice(1)+url.hash,false,null,bank);assert.equal(restored.controller.model.view,'source-application');
  restored.controller.actions.sourceBank();assert.equal(new URL(restored.w.location.href).searchParams.get('sourceView'),'bank');
  restored.controller.actions.navigate('words');url=new URL(restored.w.location.href);assert.equal(url.searchParams.has('sourceView'),false);assert.equal(url.searchParams.has('sourceNode'),false);assert.equal(url.searchParams.get('from'),'parent');assert.equal(url.hash,'#keep');
 }finally{first.close();restored?.close();}
});

test('English source topics and application drafts stay additive and use their own account storage',async()=>{
 const records={'growing-math-lessons-v1':'{"version":1,"topics":{},"sentinel":"math"}','growing-physics-lessons-v1':'{"version":1,"topics":{},"sentinel":"physics"}'},original={...records};
 const q={id:'jnh-test-english',signature:'unique-test-english',unitId:'english-8a-02',subject:'english',topic:'eng2-amount',type:'fill',answer:'fewer',answers:[['fewer']],aliases:['fewer'],prompt:'We have ___ tests than last term. (few)',explanation:'tests is countable, so the comparative is fewer.',level:'basic',application:true,reviewStatus:'verified',minutes:1,source:{documentId:'test-source',title:'数量比较专题'}};
 q.fillRule={kind:'aliases',exhaustive:true,values:['fewer']};
 const bank={unit:'english-8a-02',subject:'english',revision:'jnh-20261202-v1',preserveHistory:true,variableCount:true,nodes:['eng2-amount'],questions:[q],resources:[{documentId:'test-source',title:'数量比较专题',resourceType:'专题资料'}]};
 const s=setup(records,async()=>'', 'unit=english-8a-02',false,null,bank);
 try{
  const c=s.controller,oldGroups=c.model.practiceGroups.filter(g=>g.kind!=='source');assert.ok(oldGroups.length);assert.ok(c.sourcePractice);
  const old=records[c.model.storageKey];c.actions.sourceTopics();assert.equal(c.model.view,'source-topics');
  c.actions.sourceResource('test-source');assert.equal(c.sourcePractice.snapshot().filterResource,'test-source');assert.equal(c.sourcePractice.snapshot().questions.length,1);
  c.actions.practice('source:eng2-amount');assert.equal(c.model.view,'source-application');assert.equal(c.sourcePractice.snapshot().questions[0].id,q.id);
  c.sourcePractice.actions.answer(q.id,'more');await c.sourcePractice.actions.submit();assert.equal(c.sourcePractice.snapshot().questions[0].feedback,'incorrect',c.sourcePractice.snapshot().message);assert.equal(c.sourcePractice.snapshot().questions[0].result.needsReview,false);
  c.sourcePractice.actions.answer(q.id,'fewer');await c.sourcePractice.actions.submit();assert.equal(c.sourcePractice.snapshot().score,1);
  assert.equal(records[c.model.storageKey],old);for(const [key,value]of Object.entries(original))assert.equal(records[key],value);
  assert.equal(JSON.parse(records['growing-english-source-lessons-v1']).topics['eng2-amount'].practiceRound.items[0].passed,true);
  const r=setup(records,async()=>'', 'unit=english-8a-02&sourceNode=eng2-amount',false,null,bank);
  try{assert.equal(r.controller.model.view,'source-application');assert.equal(r.controller.sourcePractice.snapshot().questions[0].text,'fewer');}finally{r.close();}
  s.expire();assert.throws(()=>c.sourcePractice.snapshot(),/expired/);
 }finally{s.close();}
});
test('Feynman clears only scores below eight, persists the reset and keeps feedback',async()=>{
 for(const score of [0,7,8,10]){
  const answer='解释定义、使用条件和自己的例子',s=setup({},async()=>JSON.stringify({score,feedback:'复述反馈',criticalErrors:[]}));
  try{const c=s.controller;c.actions.navigate('feynman');c.actions.feynmanDraft(answer);await c.actions.gradeFeynman();const record=c.model.state.feynman[c.model.lesson.id];assert.equal(record.draft,score<8?'':answer);assert.equal(record.attempts.at(-1).answer,answer);assert.equal(record.attempts.at(-1).score,score);assert.equal(record.attempts.at(-1).feedback,'复述反馈');const restored=setup(s.records);try{assert.equal(restored.controller.model.state.feynman[c.model.lesson.id].draft,record.draft);}finally{restored.close();}c.actions.feynmanDraft('重新输入的解释和例子');assert.equal(c.model.state.feynman[c.model.lesson.id].draft,'重新输入的解释和例子');}finally{s.close();}
 }
});

test('Feynman low score preserves a newer draft from another controller',async()=>{
 let resolve;const s=setup({},()=>new Promise(r=>resolve=r));let other;
 try{const c=s.controller;c.actions.navigate('feynman');c.actions.feynmanDraft('Submitted explanation');const task=c.actions.gradeFeynman();other=setup(s.records);other.controller.actions.feynmanDraft('New explanation from another page');resolve(JSON.stringify({score:7,feedback:'try again',criticalErrors:[]}));await task;const record=c.model.state.feynman[c.model.lesson.id];assert.equal(record.draft,'New explanation from another page');assert.equal(record.attempts.at(-1).answer,'Submitted explanation');}finally{other?.close();s.close();}
});
test('Feynman preserves the draft when grading or saving fails',async()=>{
 for(const failure of ['invalid','network','storage']){
  const s=setup({},async()=>{if(failure==='network')throw Error('offline');return JSON.stringify(failure==='invalid'?{score:1}:{score:1,feedback:'重写',criticalErrors:[]});});
  try{const c=s.controller,answer='解释定义、使用条件和自己的例子';c.actions.navigate('feynman');c.actions.feynmanDraft(answer);if(failure==='storage')s.storage.setItem=()=>{throw Error('quota');};await c.actions.gradeFeynman();assert.equal(c.model.state.feynman[c.model.lesson.id].draft,answer);assert.equal((c.model.state.feynman[c.model.lesson.id].attempts||[]).length,0);}finally{s.close();}
 }
});

test('partial quiz credit and best Feynman survive later failures and reload',async()=>{
 let mark=9;const s=setup({},async()=>JSON.stringify({score:mark,feedback:'valid',criticalErrors:[]}),'unit=english-8a-02');
 try{const c=s.controller,l=c.model.lesson,answers=l.questions.map(q=>q.answer);
  c.actions.quiz();c.actions.submitQuiz([answers[0],answers[1],'wrong']);
  c.actions.quiz();c.actions.submitQuiz(['wrong','wrong','wrong']);
  c.actions.navigate('feynman');c.actions.feynmanDraft('解释定义、使用条件和例子');await c.actions.gradeFeynman();mark=1;
  for(let i=0;i<21;i++){c.actions.feynmanDraft('解释定义、使用条件和例子');await c.actions.gradeFeynman();}
  const raw=JSON.parse(s.records[c.model.storageKey]);assert.equal(raw.feynman[l.id].attempts.length,20);assert.equal(raw.feynman[l.id].bestFeynman.score,9);
  const r=setup(s.records,async()=>'', 'unit=english-8a-02');try{const result=r.w.GrowingEnglishUnitScore.lessonResult(l,raw,false);assert.equal(result.quiz,2/3);assert.equal(result.feynman,9);assert.equal(result.mastered,false);}finally{r.close();}
 }finally{s.close();}
});
test('real words, linked lessons and historical cursor restore without rewriting records',()=>{const records={'growing-english-course-v1:english-8a-01':'{"version":1,"words":{},"lessons":{},"feynman":{},"wordCursor":"u1w2"}'},before=JSON.stringify(records),s=setup(records);try{assert.equal(s.controller.model.kind,'english');assert.ok(s.controller.model.words.length>20);assert.equal(JSON.stringify(records),before);}finally{s.close();}});

for(const number of [1,2,4,5,6,7,8])test('Unit '+number+' shares continuous dictation, review and isolated illustrated cards',()=>{
 const id='english-8a-'+String(number).padStart(2,'0'),other='growing-english-course-v1:other',records={[other]:'untouched',['growing-english-course-v1:'+id]:JSON.stringify({version:1,words:{},lessons:{},extension:{keep:true}})};
 const cards={unitId:'english-8a-01',words:[{id:'unit1-only',word:'friendship'}],units:{[id]:{words:[{id:'unit-card',word:'example',example:'This card belongs to '+id}]}}};
 const s=setup(records,async()=>'', 'unit='+id,true,cards);
 try{
  const c=s.controller,w=c.model.word;
  assert.equal(c.model.studyEnabled,true);
  assert.equal(c.model.studyCards['unit-card'].example,'This card belongs to '+id);
  assert.equal(c.model.studyCards['unit1-only'],undefined);
  c.actions.recall();submit(c,w.word);submit(c,w.word);submit(c,'wrong');
  assert.equal(c.model.run.answers.length,0);
  assert.equal(c.model.recallDraft,'');
  for(let i=0;i<7;i++)submit(c,w.word);
  assert.notEqual(c.model.stage,'recall');
  assert.equal(c.model.wordPassed[w.id],false);
  const saved=JSON.parse(records[c.model.storageKey]);assert.ok(saved.wordReview[w.id].due);assert.deepEqual(saved.extension,{keep:true});
  assert.equal(records[other],'untouched');
  const restored=setup(records,async()=>'', 'unit='+id,true,cards);
  try{assert.equal(restored.controller.model.view,'recall');assert.equal(restored.controller.model.run.answers.length,7);assert.equal(restored.controller.model.recallDraft,'');}finally{restored.close();}
 }finally{s.close();}
});

test('Unit 1 pilot entry resumes and classroom saves preserve its progress',()=>{
 const s=setup({},async()=>'', 'unit=english-8a-01&practice=word-pilot');
 try{const c=s.controller;assert.equal(c.model.view,'pilot');const child=c.model.pilot;
 child.actions.start();child.actions.next();c.actions.navigate('words');assert.throws(()=>child.actions.next(),/关闭/);
 c.actions.recall();c.actions.submitRecall(c.model.word.word);c.actions.navigate('pilot');c.model.pilot.actions.start();assert.equal(c.model.pilot.model.state.session.index,1);
 assert.equal(s.w.GrowingDuckContext.mode,'exam');
 const saved=JSON.parse(s.records[c.model.storageKey]);assert.equal(saved.wordPilot.session.index,1);assert.equal(saved.words[c.model.word.id].practice.answers.length,1);
 }finally{s.close();}
 const other=setup({},async()=>'', 'unit=english-8a-02&practice=word-pilot');try{other.controller.actions.navigate('pilot');assert.equal(other.controller.model.view,'words');assert.equal(other.controller.model.pilot,undefined);}finally{other.close();}
});

test('unsaved pilot blocks internal navigation until its answer is saved',()=>{
 const s=setup();try{const c=s.controller;c.actions.navigate('pilot');const p=c.model.pilot;p.actions.start();const raw=JSON.parse(s.records[c.model.storageKey]);raw.wordPilot=null;s.records[c.model.storageKey]=JSON.stringify(raw);p.actions.next();assert.equal(p.model.unsaved,true);c.actions.navigate('words');assert.equal(c.model.view,'pilot');assert.equal(c.model.pilot,p);assert.match(c.model.notice,/保存/);}finally{s.close();}
});
test('seven recalls reset on errors and local description grading completes mastery without an AI request',async()=>{let requests=0;const s=setup({},async()=>{requests++;throw Error('AI must not be called');});try{const c=s.controller,w=c.model.words.find(w=>w.word==='honest');c.actions.word(w.id);c.actions.recall();c.actions.submitRecall('wrong');assert.equal(c.model.run.answers.length,0);for(let i=0;i<7;i++)submit(c,w.word);assert.equal(c.model.stage,'oral');c.actions.oralDraft('形容词，诚实的');await c.actions.gradeOral();const stored=JSON.parse(s.records[c.model.storageKey]);assert.equal(stored.words[w.id].protocol,'word-mastery-v2');assert.equal(stored.words[w.id].oral.grader,'local-description-v1');assert.equal(stored.wordCursor,w.id);assert.ok(s.w.WordMasteryRules.passed(w,stored.words[w.id]));assert.equal(requests,0);}finally{s.close();}});
test('non-trial quiz persists three correct answers through original engine',()=>{const s=setup({},async()=>'', 'unit=english-8a-02');try{const c=s.controller,l=c.model.lessons[0];c.actions.lesson(l.id);c.actions.quiz();c.actions.submitQuiz(l.questions.map(q=>q.answer));const raw=JSON.parse(s.records[c.model.storageKey]);assert.equal(raw.lessons[l.id].protocol,'three-correct');assert.ok(s.w.GrowingEnglishEngine.lessonPassed(l,raw.lessons[l.id]));}finally{s.close();}});

test('local descriptions preserve drafts, reject unknown answers and retry failed storage without a request or duplicate mastery',async()=>{
 let requests=0;const s=setup({},async()=>{requests++;throw Error('offline');},'unit=english-8a-01',true);
 try{
  const c=s.controller,w=c.model.words.find(w=>w.word==='patient');c.actions.word(w.id);c.actions.recall();
  for(let i=0;i<7;i++)submit(c,w.word);
  c.actions.oralDraft('形容词，愿意等别人把话讲完');await c.actions.gradeOral();
  assert.equal(c.model.run.oral.meaningStatus,'unconfirmed');assert.equal(c.model.wordFullyPassed,false);
  assert.equal(c.model.run.draft,'形容词，愿意等别人把话讲完');
  c.actions.oralDraft('形容词，耐心的');const set=s.storage.setItem;
  s.storage.setItem=()=>{throw Error('quota');};await c.actions.gradeOral();
  assert.equal(c.model.reviewUnsaved,true);assert.equal(c.model.oralSaved,false);assert.equal(c.model.completed,false);
  assert.equal(JSON.parse(s.records[c.model.storageKey]).words[w.id].protocol,undefined);
  const gradeAt=c.model.run.oral.at;await c.actions.gradeOral();assert.equal(c.model.run.oral.at,gradeAt);
  s.storage.setItem=set;c.actions.retryReviewSave();c.actions.retryOralSave();
  assert.equal(c.model.completed,true);assert.equal(c.model.run.oral.at,gradeAt);
  const saved=s.records[c.model.storageKey];c.actions.retryOralSave();assert.equal(s.records[c.model.storageKey],saved);
  const restored=setup(s.records,async()=>{throw Error('offline');},'unit=english-8a-01',true);
  try{assert.equal(restored.controller.model.wordPassed[w.id],true);}finally{restored.close();}
  assert.equal(requests,0);
 }finally{s.close();}
});
test('invalid AI result never counts and destroyed requests cannot save late grades',async()=>{let finish,signal;const s=setup({},({signal:s})=>{signal=s;return new Promise(r=>finish=r);});const c=s.controller;c.actions.navigate('feynman');c.actions.feynmanDraft('自己的解释和例子');const promise=c.actions.gradeFeynman();s.close();assert.equal(signal.aborted,true);finish(JSON.stringify({score:10,feedback:'fine',criticalErrors:[]}));await promise;const raw=JSON.parse(s.records[c.model.storageKey]);assert.equal(raw.feynman[c.model.lesson.id].attempts,undefined);});
test('corrupt learning and doubt records are never overwritten',async()=>{const records={'growing-english-course-v1:english-8a-01':'{broken'},s=setup(records);try{assert.equal(s.controller.model.kind,'error');assert.equal(records['growing-english-course-v1:english-8a-01'],'{broken');}finally{s.close();}const d=setup({'growing-english-doubts-v1:english-8a-01':'{broken'});try{d.controller.actions.doubtDraft('question');await d.controller.actions.askDoubt();assert.equal(d.records['growing-english-doubts-v1:english-8a-01'],'{broken');assert.match(d.controller.model.doubtNotice,/无法读取/);}finally{d.close();}});
test('expired account prevents writes',()=>{const s=setup();try{s.expire();assert.throws(()=>s.controller.actions.feynmanDraft('text'),/session expired/);assert.equal(Object.keys(s.records).length,0);}finally{s.close();}});
test('noun plural and local description checks cannot be bypassed; historical seven-recalls survive',async()=>{
 const s=setup({},async()=>{throw Error('offline');});try{const c=s.controller,w=c.model.words.find(w=>s.w.WordMasteryRules.describe(w).plurals.length),key=c.model.storageKey;
 s.records[key]=JSON.stringify({version:1,words:{[w.id]:{protocol:'seven-recalls',answers:Array(7).fill(w.word)}},lessons:{},feynman:{}});c.actions.refresh();c.actions.word(w.id);c.actions.recall();for(let i=0;i<7;i++)submit(c,w.word);assert.equal(c.model.stage,'plural');c.actions.oralDraft('名词，友情');await c.actions.gradeOral();assert.equal(c.model.run.oral,undefined);c.actions.submitRecall('incorrect');assert.equal(c.model.stage,'plural');c.actions.submitRecall(s.w.WordMasteryRules.describe(w).plurals[0]);assert.equal(c.model.stage,'oral');c.actions.oralDraft('词义及所有词类');await c.actions.gradeOral();assert.equal(c.model.run.oral.meaningPassed,false);assert.equal(JSON.parse(s.records[key]).words[w.id].protocol,'seven-recalls');c.actions.oralDraft('名词，友情');await c.actions.gradeOral();const stored=JSON.parse(s.records[key]).words[w.id];assert.equal(stored.history.protocol,'seven-recalls');assert.ok(s.w.WordMasteryRules.passed(w,stored));
 }finally{s.close();}
});
test('cancelling a doubt request preserves draft and ignores late response',async()=>{
 let finish,signal;const s=setup({},({signal:value})=>{signal=value;return new Promise(r=>finish=r);});try{const c=s.controller;c.actions.navigate('doubts');c.actions.doubtDraft('这个词如何使用？');const pending=c.actions.askDoubt();c.actions.cancel();assert.equal(signal.aborted,true);finish('迟到解答');await pending;assert.equal(c.model.doubt.messages.length,0);assert.equal(c.model.doubt.draft,'这个词如何使用？');}finally{s.close();}
});
test('all seven current classroom units and direct node links retain actual content',()=>{
 for(const number of [1,2,4,5,6,7,8]){const s=setup({},async()=>'',`unit=english-8a-0${number}`);try{assert.equal(s.controller.model.kind,'english');assert.ok(s.controller.model.lessons.length);const target=s.controller.model.lessons[0],linked=setup({},async()=>'',`unit=english-8a-0${number}&node=lesson:${target.id}`);try{assert.equal(linked.controller.model.view,'lesson');assert.equal(linked.controller.model.lesson.id,target.id);}finally{linked.close();}}finally{s.close();}}
});
test('failed quiz does not create mastery and feynman validation rejects malformed result',async()=>{const s=setup({},async()=>'{"score":10,"feedback":"missing critical errors"}','unit=english-8a-02');try{const c=s.controller;c.actions.quiz();c.actions.submitQuiz(c.model.lesson.questions.map(()=> 'wrong'));assert.equal(c.model.attempt.result.saved,false);assert.equal(JSON.parse(s.records[c.model.storageKey]).lessons[c.model.lesson.id].protocol,"three-question-attempt");c.actions.navigate('feynman');c.actions.feynmanDraft('解释定义使用条件并举例');await c.actions.gradeFeynman();assert.match(c.model.notice,/格式不完整/);assert.equal(JSON.parse(s.records[c.model.storageKey]).feynman[c.model.lesson.id].attempts,undefined);}finally{s.close();}});
test('beforeLeave flushes foreground study time while destroy after session invalidation only cleans up',()=>{const s=setup(),now=Date.now();s.w.Date=class extends Date{static now(){return now+5000;}};s.controller.beforeLeave();const saved=s.records[s.controller.model.storageKey];assert.ok(Object.values(JSON.parse(saved).learningTime.days)[0]>=4900);s.expire();s.close();assert.equal(s.records[s.controller.model.storageKey],saved);});
test('actual 90-second timeout rejects late resolved grades while preserving the draft',async()=>{
 let finish,signal,timeout;const s=setup({},({signal:value})=>{signal=value;return new Promise(resolve=>finish=resolve);});
 s.w.setTimeout=(fn,ms)=>{assert.equal(ms,90000);timeout=fn;return 99;};s.w.clearTimeout=()=>{};
 try{const c=s.controller;c.actions.navigate('feynman');c.actions.feynmanDraft('自己的解释和例子');const pending=c.actions.gradeFeynman();timeout();assert.equal(signal.aborted,true);finish(JSON.stringify({score:10,feedback:'迟到评分',criticalErrors:[]}));await pending;const saved=JSON.parse(s.records[c.model.storageKey]).feynman[c.model.lesson.id];assert.equal(saved.attempts,undefined);assert.equal(saved.draft,'自己的解释和例子');assert.match(c.model.notice,/取消|超时/);assert.equal(c.model.busy,false);}finally{s.close();}
});
