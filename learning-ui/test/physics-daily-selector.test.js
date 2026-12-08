import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {reviewedPhysicsDailyPools,chooseReviewedDailySet} from '../src/physics-daily-selector.js';
import {sourceFingerprint} from '../src/math-daily-selection.js';
import {createDailyPractice} from '../src/math-daily-practice.js';
const require=createRequire(import.meta.url),bank=require('../../app/src/main/assets/web/app-design/trial-source-bank.js').bank('physics-8a-05');
const context={subject:'physics',unitId:'physics-8a-05',nodeId:'phy-length',title:'刻度尺读数与单位'};
const ids=['jnhphysics-157008-4','jnhphysics-157007-13','jnhphysics-171019-focus1-example-2','jnhphysics-157007-22'];
const profiles=ids.map((id,slot)=>({id,slot,hash:sourceFingerprint(bank.questions.find(q=>q.id===id)),reason:'测试使用原已核验题源',rubric:'按对应原题分项计分'}));
test('physics selector preserves immutable sources, filters revisions and tracks original snapshots',()=>{
 const before=JSON.stringify(bank),candidates=reviewedPhysicsDailyPools({bank,profiles,context});
 assert.equal(candidates.rejected.length,0);const qs=chooseReviewedDailySet(candidates);assert.deepEqual(qs.map(q=>q.points),[2,2,2,4]);
 for(const q of qs){assert.equal(q.sourceSnapshot.id,q.id);assert.equal(q.dailyNodeId,context.nodeId);assert.equal(q.subject,'physics');}
 assert.equal(JSON.stringify(bank),before);
 const changed=structuredClone(bank);changed.questions.find(q=>q.id===ids[0]).answer=0;
 const bad=reviewedPhysicsDailyPools({bank:changed,profiles,context});assert.match(bad.rejected[0].reason,/变更/);assert.throws(()=>chooseReviewedDailySet(bad),/基础选择题/);
 assert.throws(()=>reviewedPhysicsDailyPools({bank,profiles,context:{...context,subject:'math'}}),/正确的学科/);
});
test('adaptations require scope, current answer and explanation; current diagram replaces whole source',()=>{
 const profile={...profiles[1],slot:2,type:'solution',prompt:'换算1nm到cm并说明依据。'};
 assert.equal(reviewedPhysicsDailyPools({bank,profiles:[profile],context}).pools[2].length,0);
 const result=reviewedPhysicsDailyPools({bank,profiles:[{...profile,sourcePart:'仅第一空，改为过程说明',answer:'10^-7 cm',explanation:'1nm=10^-9m=10^-7cm',diagram:'',questionImages:[]}],context});
 const q=result.pools[2][0];assert.equal(q.type,'solution');assert.equal(q.answer,'10^-7 cm');assert.equal(q.fillRule,undefined);assert.equal(q.diagram,'');assert.equal(q.sourceSnapshot.answer,'10^-7；70');
});
test('history removes source IDs and equivalent prompts; exhaustion does not invent replacements',()=>{
 const first=chooseReviewedDailySet(reviewedPhysicsDailyPools({bank,profiles,context}));
 const used=reviewedPhysicsDailyPools({bank,profiles,context,attempts:[{questions:first}]});assert.ok(used.pools.every(p=>p.length===0));assert.throws(()=>chooseReviewedDailySet(used),/尚缺/);
 const promptOnly=reviewedPhysicsDailyPools({bank,profiles,context,attempts:[{questions:[{id:'another',prompt:first[0].prompt.replace(/ /g,'')}]}]});assert.equal(promptOnly.pools[0].length,0);
});
test('two physical node clocks, drafts, results and markers remain independent in shared account storage',async()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)},questions=chooseReviewedDailySet(reviewedPhysicsDailyPools({bank,profiles,context}));
 let now=Date.parse('2026-12-08T08:00:00Z');
 const make=nodeId=>createDailyPractice({...context,nodeId,key:'physics-test:'+nodeId,storage,questions,now:()=>now,grade:async()=>({score:100})});
 const a=make('phy-length'),b=make('phy-error');a.start();a.answer(ids[0],2);now+=60000;b.start();b.answer(ids[0],0);
 assert.equal(a.snapshot().elapsed,60000);assert.equal(b.snapshot().elapsed,0);assert.equal(make('phy-length').snapshot().attempt.answers[ids[0]].value,2);
 await a.submit();assert.equal(a.snapshot().attempt.status,'graded');assert.equal(b.snapshot().attempt.status,'running');assert.equal(b.snapshot().marker,null);
 assert.equal(make('phy-error').snapshot().attempt.answers[ids[0]].value,0);
});
