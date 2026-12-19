import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readPlan,savePlan,schedule,startCheck,grade,localDay} from '../src/math-monthly-plan.js';
import {checks,drills} from '../src/math-monthly-drills.js';
const require=createRequire(import.meta.url);
const path='../../app/src/main/assets/web/app-design/';
const exam=require(path+'math-exam-review.js');
const progress=require(path+'practice-progress.js');
const sync=require('../../platform-web/sync-core.js');
const key='growing-math-lessons-v1';
const memory=()=>({value:null,getItem(k){assert.equal(k,key);return this.value;},setItem(k,v){assert.equal(k,key);this.value=v;}});
const now=new Date(2026,11,18,23,59),day=localDay(now);
const view=(s,date=day)=>schedule(s,date,progress.mathNeedsReview);
function submit(s,date=now,miss=false){
 const p=startCheck(s.plan,view(s,localDay(date)).lead);
 p.draft.answers=checks(p.draft.no,p.draft.round).map(q=>q.answer);
 if(miss)p.draft.answers[1]='999';
 return {...s,plan:grade(p,date)};
}
test('ten verified monthly items across six units, nine topics, distinct retests',()=>{
 assert.equal(new Set(drills.map(d=>d.unit)).size,6);
 assert.equal(new Set(drills.flatMap(d=>[d.node,d.extra].filter(Boolean))).size,9);
 assert.deepEqual(drills.map(d=>d.no).sort((a,b)=>a-b),[3,4,6,9,15,16,17,23,24,25]);
 for(const d of drills){
  assert.equal(exam.questions({subject:'math',unit:d.unit}).find(q=>q.paperNumber===d.no).topic,d.node);
  for(const topic of [d.node,d.extra].filter(Boolean))assert.ok(progress.mathNeedsReview(topic));
  for(let r=0;r<12;r++){
   const qs=checks(d.no,r);
   assert.equal(qs.length,2);
   assert.notDeepEqual(qs.map(q=>q.prompt),checks(d.no,r+1).map(q=>q.prompt));
   for(const q of qs){
    if(q.options){assert.equal(new Set(q.options).size,q.options.length);assert.ok(q.options.includes(q.answer));}
    else assert.match(q.answer,/^\d+$/);
   }
  }
 }
 assert.deepEqual(checks(23,0).map(q=>q.answer),['4','3']);
 assert.deepEqual(checks(25,0).map(q=>q.answer),['18','96']);
 assert.deepEqual(checks(16,1).map(q=>q.answer),['9','15']);
});
test('time, deadline, assistance, course completion and pinned draft',()=>{
 const s=readPlan(memory());
 assert.deepEqual(view(s).queue.map(r=>r.no),[4,17]);
 s.plan.minutes=40;s.plan.exam='2026-12-20';
 assert.equal(view(s).capacity,8);
 assert.equal(view(s).queue.length,4);
 assert.equal(view(s).lead.no,24);
 s.plan.exam='2026-12-17';
 assert.equal(view(s).lead.no,4);
 const attempt={at:+now,assisted:true,verdict:'correct'};
 s.data.sourcePractice={'math-8a-02':{review:{questions:{'math-monthly-202612-q9':{attempts:[attempt]}}}}};
 assert.equal(view(s).lead.no,9);
 s.plan=startCheck(s.plan,view(s).lead);
 attempt.assisted=false;
 assert.equal(view(s).lead.no,9);
 assert.throws(()=>grade(s.plan,now));
 s.plan.draft=null;
 s.data.topics['perp-bisector']={attempts:[{score:8,feedback:'ok',criticalErrors:[]}],practice10:{version:1,total:10,best:10}};
 assert.equal(view(s).lead.no,17);
 assert.equal(view(s).finished,0);
});
test('one check per topic per day, delayed pass, later original mistake reopens',()=>{
 const s=readPlan(memory());s.plan.minutes=10;
 const first=submit(s);
 assert.equal(view(first).finished,0);
 assert.equal(view(first).lead,undefined);
 assert.equal(view(first).next.no,4);
 const later=new Date(2026,11,19,0,1);
 assert.equal(view(first,localDay(later)).lead.due,true);
 const again=submit(first,later);
 assert.equal(view(again,localDay(later)).finished,1);
 again.data.sourcePractice={'math-8a-01':{review:{questions:{'math-monthly-202612-q4':{attempts:[{at:+later+1,verdict:'incorrect'}]}}}}};
 assert.equal(view(again,localDay(later)).finished,0);
 const miss=submit(first,later,true);
 assert.equal(view(miss,'2026-12-20').lead.failed,true);
 assert.equal(view(miss,'2026-12-20').finished,0);
});
test('ten groups can finish without changing course records, retry and account isolation',()=>{
 const a=memory(),b=memory(),s=readPlan(a);
 assert.ok(sync.allowed(key));
 a.value=JSON.stringify({version:1,topics:{},tools:{keep:true},sourcePractice:{keep:true}});
 savePlan(a,s.plan,{...s.plan,minutes:40});
 assert.throws(()=>savePlan(a,s.plan,{...s.plan,minutes:10}));
 assert.equal(readPlan(b).plan.minutes,25);
 let state=readPlan(a);
 for(let dt=18;dt<28;dt++){
  const date=new Date(2026,11,dt,12);
  for(let i=0;i<4&&view(state,localDay(date)).lead;i++){
   const next=submit(state,date);
   savePlan(a,state.plan,next.plan);state=readPlan(a);
  }
 }
 assert.equal(view(state,'2026-12-28').finished,10);
 assert.deepEqual(state.data.tools,{keep:true});
 assert.deepEqual(state.data.sourcePractice,{keep:true});
 assert.deepEqual(state.data.topics,{});
 assert.throws(()=>savePlan({...a,setItem(){}},state.plan,{...state.plan,minutes:10}));
 a.value='{bad';assert.throws(()=>readPlan(a));assert.equal(a.value,'{bad');
});
