import test from 'node:test';
import assert from 'node:assert/strict';
import {sourceFingerprint} from '../src/math-daily-selection.js';
import {reviewedDailyPools,chooseReviewedDailySet} from '../src/math-daily-source-selector.js';
function fixture(){
 const questions=Array.from({length:8},(_,i)=>({id:'source-'+i,topic:'source-topic',type:['choice','fill','solution','solution'][i%4],prompt:'已核验原题 '+i,answer:i%4===0?1:'答案'+i,explanation:'核验过程'+i,options:i%4===0?['甲','乙']:[],reviewStatus:'verified',application:false,source:{title:'原卷'},level:'advanced'}));
 const profiles=questions.map((q,i)=>({id:q.id,slot:i%4,hash:sourceFingerprint(q),reason:'原题实际覆盖目标考点',rubric:i%4<2?'完全正确2分':'正确结果1分，对应过程1分'}));
 return {bank:{questions,bankExtrasOnly:true},profiles,context:{unitId:'unit',nodeId:'target-topic'}};
}
test('reviewed mapping selects four source snapshots without changing source data and excludes prior rounds',()=>{
 const f=fixture(),before=JSON.stringify(f.bank);
 const first=chooseReviewedDailySet(reviewedDailyPools(f));
 assert.deepEqual(first.map(q=>q.points),[2,2,2,4]);assert.deepEqual(first.map(q=>q.level),['basic','basic','basic','improved']);
 assert.ok(first.every(q=>q.dailyNodeId==='target-topic'&&q.topic==='source-topic'));
 const second=chooseReviewedDailySet(reviewedDailyPools({...f,attempts:[{questions:first}]}));
 assert.ok(second.every(q=>!first.some(p=>p.id===q.id)));
 assert.throws(()=>chooseReviewedDailySet(reviewedDailyPools({...f,attempts:[{questions:first},{questions:second}]})),/尚缺/);
 assert.equal(JSON.stringify(f.bank),before);
});
test('changed, hidden, pending and figure-incomplete candidates do not enter a set',()=>{
 for(const mutate of [q=>q.prompt+='changed',q=>q.application=true,q=>q.reviewStatus='pending',q=>{q.prompt='如图求面积';}]){
  const f=fixture();for(const q of f.bank.questions.filter(q=>q.type==='choice'))mutate(q);
  if(f.bank.questions[0].prompt==='如图求面积')for(const p of f.profiles)p.hash=sourceFingerprint(f.bank.questions.find(q=>q.id===p.id));
  assert.throws(()=>chooseReviewedDailySet(reviewedDailyPools(f)),/基础选择题/);
 }
});
test('topic-scoped selection rejects other subjects, incomplete excerpts and wrong question types',()=>{
 const f=fixture();assert.throws(()=>reviewedDailyPools({...f,context:{...f.context,subject:'physics'}}),/其他学科/);
 for(const p of f.profiles.filter(p=>p.slot===2))p.prompt='摘选小问';
 assert.throws(()=>chooseReviewedDailySet(reviewedDailyPools(f)),/基础解答题/);
});
test('cross-unit reviewed sources use the source bank visibility and keep original metadata',()=>{
 const f=fixture(),other=structuredClone(f.bank);
 other.resources=[{documentId:'paper'}];for(const q of other.questions){q.application=true;q.sourceAliases=[{resourceId:'paper'}];}
 for(const p of f.profiles)p.sourceUnitId='other-unit';
 const qs=chooseReviewedDailySet(reviewedDailyPools({...f,resolveBank:id=>id==='other-unit'?other:null}));
 assert.ok(qs.every(q=>q.sourceUnitId==='other-unit'&&q.dailyUnitId==='unit'));
 assert.throws(()=>chooseReviewedDailySet(reviewedDailyPools(f)),/尚缺/);
});
test('source collisions search for a valid alternative rather than returning duplicate questions',()=>{
 const f=fixture(),{pools}=reviewedDailyPools(f);
 pools[2].unshift({...pools[3][0],points:2,level:'basic'});
 const qs=chooseReviewedDailySet({pools});assert.equal(new Set(qs.map(q=>q.id)).size,4);
});
