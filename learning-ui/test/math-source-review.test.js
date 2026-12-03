import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),R=require('../../app/src/main/assets/web/app-design/math-source-review.js');
const attempt=(id,at,verdict,extra={})=>({id,at,verdict,mode:'practice',...extra});

test('answers unlock on the next valid attempt after two errors, regardless of its verdict',()=>{
 for(const final of ['correct','incorrect']){
  let state=R.empty();
  for(const [i,verdict] of ['incorrect','incorrect'].entries())state=R.applyAttempt(state,'q',attempt(String(i),i,verdict));
  assert.equal(R.answerUnlocked(state.questions.q),false,'two errors alone do not unlock');
  state=R.applyAttempt(state,'q',attempt('pending',3,'pending'));
  state=R.applyAttempt(state,'q',attempt('blank',4,'unanswered'));
  assert.equal(R.answerUnlocked(state.questions.q),false);
  state=R.applyAttempt(state,'q',attempt('2',5,final));
  assert.equal(R.answerUnlocked(state.questions.q),true);
  assert.equal(R.answerUnlocked(JSON.parse(JSON.stringify(state.questions.q))),true,'existing saved history is sufficient');
 }
 let state=R.empty();
 for(const [i,verdict] of ['incorrect','correct','incorrect'].entries())state=R.applyAttempt(state,'q',attempt(String(i),i,verdict));
 assert.equal(R.answerUnlocked(state.questions.q),false,'a correct attempt before the second error does not satisfy the next attempt');
 state=R.applyAttempt(state,'q',attempt('next',4,'correct'));assert.equal(R.answerUnlocked(state.questions.q),true);
 assert.equal(R.answerUnlocked({wrongCount:3}),true,'old already-unlocked histories remain unlocked');
 assert.equal(R.answerUnlocked(undefined),false);
});
test('wrong questions are unique and only two independent review sessions establish mastery',()=>{
 let s=R.empty();
 s=R.applyAttempt(s,'q',attempt('a',1,'incorrect'));
 s=R.applyAttempt(s,'q',attempt('b',2,'incorrect'));
 assert.deepEqual(R.wrongIds(s,[{id:'q'}]),['q']);
 const before=s;s=R.applyAttempt(s,'q',attempt('b',2,'incorrect'));assert.equal(s,before);
 s=R.applyAttempt(s,'q',attempt('c',3,'correct',{mode:'review',roundId:'r1',assisted:true}));
 assert.equal(s.questions.q.independentRounds.length,0);
 s=R.applyAttempt(s,'q',attempt('d',4,'correct',{mode:'review',roundId:'r2'}));
 s=R.applyAttempt(s,'q',attempt('e',5,'correct',{mode:'review',roundId:'r2'}));
 assert.equal(R.isWrong(s.questions.q),true);
 s=R.applyAttempt(s,'q',attempt('f',6,'correct',{mode:'review',roundId:'r3'}));
 assert.equal(R.isWrong(s.questions.q),false);
 s=R.applyAttempt(s,'q',attempt('g',7,'incorrect',{mode:'review',roundId:'r4'}));
 assert.equal(R.isWrong(s.questions.q),true);assert.equal(s.questions.q.independentRounds.length,0);
});
test('pending grades and unfinished answers do not create wrong records',()=>{
 const s=R.empty();assert.equal(R.applyAttempt(s,'q',attempt('a',1,'pending')),s);assert.equal(R.applyAttempt(s,'q',attempt('b',2,'unanswered')),s);
});
test('review selection prioritizes mistakes, respects time and preserves long questions for another round',()=>{
 const qs=[['new',2],['wrong',3],['long',8],['unlearned',1]].map(([id,minutes])=>({id,minutes,topic:id==='unlearned'?'next':'learned',reviewStatus:'verified'}));
 let s=R.applyAttempt(R.empty(),'wrong',attempt('w',1,'incorrect'));s=R.applyAttempt(s,'long',attempt('l',2,'incorrect'));
 const short=R.selectReview(qs,s,{minutes:5,learnedNodes:['learned'],now:20});
 assert.deepEqual(short.questions.map(q=>q.id),['wrong','new']);assert.equal(short.minutes,5);assert.deepEqual(short.deferred.map(q=>q.id),['long']);
 const next=R.selectReview(qs,s,{minutes:20,learnedNodes:['learned'],excludeIds:['wrong','new'],now:21});assert.deepEqual(next.questions.map(q=>q.id),['long']);
});
