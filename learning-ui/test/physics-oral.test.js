import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {courseTopic,keyboardTask,parseTurn,recordTurn,reviewed,startExam,summary,voiceGuide,voiceTurn} from '../src/oral-assessment.js';
import {starters,restorePhysicsQuestion} from '../src/physics-oral.js';

const data=createRequire(import.meta.url)('../../app/src/main/assets/web/app-design/physics-data.js');
const topics=(data.allVolumes||data).chapters.flatMap(c=>c.nodes.map(n=>courseTopic('physics',c.id,n)));
const topic=topics.find(t=>t.nodeId==='phy-temperature');
function short(q){
 assert.ok(q.length<=20,q);
 assert.match(q,/^[^？?]+？$/u);
 assert.doesNotMatch(q,/围绕|换一个课本|选一个物理|并说明|10 项/);
}
function correct(s,text='正确短答'){
 const turn=voiceTurn(topic,s,text,'答对了！');
 recordTurn(s,text,turn);
}
test('each physics lesson opens directly with one concrete question and has a different review question',()=>{
 for(const t of topics){
  const s=startExam(t);
  const initial=s.question;
  assert.ok(starters[t.nodeId],t.nodeId);
  assert.equal(s.log[0].body,initial);
  short(initial);
  reviewed(t,s);short(s.question);assert.notEqual(s.question,initial);
  for(let i=1;i<10;i++){
   const state=startExam(t);state.index=i;
   state.question='旧题？';
   reviewed(t,state);short(state.question);
   const first=state.question;
   reviewed(t,state);short(state.question);assert.notEqual(state.question,first);
  }
 }
});
test('temperature probes test one thing at a time, including reasons, changed conditions and transfer',()=>{
 const s=startExam(topic),items=[];
 for(let i=0;i<10;i++){
  short(s.question);items.push(s.question);
  for(const guide of [voiceGuide(topic,s),keyboardTask(topic,s,'回答')]){
   assert.ok(guide.includes(s.question));
   assert.match(guide,/本题判据/);
  }
  correct(s);
 }
 assert.equal(new Set(items).size,10);
 assert.match(items[2],/原理/);assert.match(items[5],/更热/);assert.match(items[8],/每格/);
 assert.ok(summary(s).passed);
});
test('one-word answers can count, but echoing the question or acknowledging it cannot',()=>{
 const s=startExam(topic);
 for(const answer of [s.question,'我懂了。','我不知道']){
  const t=voiceTurn(topic,s,answer,'答对了！下一题呢？');
  recordTurn(s,answer,t);assert.equal(s.index,0);assert.equal(s.rows[0].score,null);
 }
 correct(s,'固态');
 assert.equal(s.index,1);assert.match(voiceGuide(topic,s),/跟着杯子变/);
});
test('long and stacked model questions, incomplete answers, and review keep the correct target',()=>{
 const s=startExam(topic);
 const old='换一个课本以外的例子，围绕“三态与温度计的使用”，你能举个具体例子，说明发生了什么变化吗？';
 const long=parseTurn(s,'答对了！'+old,topic,'固态');
 short(long.body);recordTurn(s,'固态',long);
 const original=s.question;
 const partial=voiceTurn(topic,s,'有变化','还没说全。跟什么变？体积呢？');
 recordTurn(s,'有变化',partial);
 assert.equal(s.question,'跟什么变？');assert.equal(s.index,1);
 assert.ok(voiceGuide(topic,s).includes('本项原题":"'+original));
 recordTurn(s,'不变',voiceTurn(topic,s,'不变','这次没答对。'+old));
 assert.equal(s.index,1);assert.equal(s.rows[1].score,0);
 reviewed(topic,s);short(s.question);assert.notEqual(s.question,original);
 correct(s);assert.equal(s.rows[1].independent,false);assert.equal(s.rows[1].score,70);
 correct(s);correct(s);assert.equal(s.index,1);
 assert.equal(s.question,original);assert.ok(!summary(s).passed);
});
test('existing unfinished prompts shorten on restore without touching scores, typed drafts or history',()=>{
 const s=startExam(topic);correct(s);
 const old='换一个课本以外的例子，围绕“三态与温度计的使用”，你能举个具体例子，说明发生了什么变化吗？';
 s.question=old;s.log.at(-1).body=old;s.draft='先想想';
 const prior=structuredClone(s);
 restorePhysicsQuestion(topic,s);
 short(s.question);assert.deepEqual(s.rows,prior.rows);
 assert.deepEqual(s.log.slice(0,-1),prior.log);assert.equal(s.draft,prior.draft);
 const after=structuredClone(s);restorePhysicsQuestion(topic,s);assert.deepEqual(s,after);
});
