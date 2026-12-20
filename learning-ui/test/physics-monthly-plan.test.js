import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {drills,checks} from '../src/physics-monthly-drills.js';
import {readPlan,savePlan,schedule,startCheck,grade,localDay} from '../src/math-monthly-plan.js';
import {physicsDailyKey} from '../src/physics-daily-all.js';
const require=createRequire(import.meta.url);
const web='../../app/src/main/assets/web/app-design/';
const exam=require(web+'physics-exam-review.js');
const progress=require(web+'practice-progress.js');
const lessons='growing-physics-lessons-v1';
function memory(){
 const values=new Map();
 return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
}
const read=s=>readPlan(s,progress.validPhysicsGrade,'physics');
const now=new Date(2026,11,19,18),later=new Date(2026,11,20,8);
const view=(state,date=now)=>schedule(state,localDay(date),progress.physicsNeedsReview);
test('verified monthly questions and three earlier exercise groups have real physics topics and separate retests',()=>{
 const s=read(memory());
 assert.equal(view(s).units,4);
 assert.equal(view(s).points,18);
 assert.deepEqual(view(s).queue.map(r=>r.no),[24,28]);
 assert.deepEqual(drills.filter(d=>typeof d.no==='number').map(d=>d.no).sort((a,b)=>a-b),[8,12,13,15,17,21,22,23,24,25,26,27,28,29]);
 assert.deepEqual(drills.filter(d=>typeof d.no==='string').map(d=>d.no),['paper','chase','ratio']);
 for(const d of drills){
  assert.equal(s.evidence[d.node].unit,d.unit);
  for(const id of [d.node,d.extra].filter(Boolean))assert.ok(s.evidence[id].title);
  if(typeof d.no==='number')assert.equal(exam.questions({subject:'physics',unit:d.unit}).find(q=>q.paperNumber===d.no)?.topic,d.node);
  for(let round=0;round<12;round++){
   const qs=checks(d.no,round);
   assert.equal(qs.length,2);
   assert.notDeepEqual(qs.map(q=>q.prompt),checks(d.no,round+1).map(q=>q.prompt));
   for(const q of qs){
    if(q.options){assert.equal(new Set(q.options).size,3);assert.ok(q.options.includes(q.answer));}
    else assert.match(q.answer,/^\d+$/);
   }
   const draft={no:d.no,round,answers:qs.map(q=>q.answer)};
   const next=grade({...s.plan,draft,records:{[d.no]:{round}}},now,'physics');
   assert.deepEqual(next.records[d.no].right,[true,true]);
  }
 }
 assert.deepEqual(checks(28,0).map(q=>q.answer),['5','温度不变，继续吸热']);
 assert.deepEqual(checks('paper',0).map(q=>q.answer),['150','30']);
 assert.deepEqual(checks('chase',0).map(q=>q.answer),['3','3']);
});
test('draft, deadline, delayed retest and assisted relapse stay within the physics account',()=>{
 const a=memory(),b=memory();
 assert.ok(require('../../platform-web/sync-core.js').allowed(lessons));
 const original=JSON.stringify({version:1,topics:{keep:{draft:'原稿'}},tools:{keep:true}});
 for(const key of [lessons,'growing-math-lessons-v1'])a.setItem(key,original);
 const start=read(a);
 const draft=startCheck(start.plan,view(start).lead);
 assert.throws(()=>grade(draft,now,'physics'));
 draft.draft.answers[0]='6';
 savePlan(a,start.plan,draft,'physics');
 assert.throws(()=>savePlan(a,start.plan,start.plan,'physics'));
 assert.equal(read(b).plan.draft,null);
 const saved=read(a);
 assert.equal(saved.plan.draft.answers[0],'6');
 saved.plan.exam='2026-12-20';
 assert.equal(view(saved).lead.no,24);
 saved.plan.draft.answers[1]='通过右焦点';
 const first={...saved,plan:grade(saved.plan,now,'physics')};
 assert.equal(view(first).lead.no,28);
 const row=view(first,later).lead;
 assert.ok(row.due);
 const retry=startCheck(first.plan,row);
 retry.draft.answers=checks(24,1).map(q=>q.answer);
 const result=grade(retry,later,'physics');
 savePlan(a,read(a).plan,result,'physics');
 const done=read(a);
 assert.equal(view(done,later).finished,1);
 assert.equal(done.data.topics.keep.draft,'原稿');
 assert.equal(a.getItem('growing-math-lessons-v1'),original);
 done.data.sourcePractice={'physics-8a-02':{review:{questions:{'physics-monthly-202612-q24':{attempts:[{at:+later+1,assisted:true,verdict:'correct'}]}}}}};
 assert.equal(view(done,later).finished,0);
});
test('both chapters of the drawing task require effective recall and four graded correct answers',()=>{
 const s=memory(),topics={};
 const pending=()=>view(read(s)).weak.some(r=>r.no===24);
 for(const [unitId,nodeId] of [['physics-8a-02','phy-mirror'],['physics-8a-03','phy-focus']]){
  const attempt={id:'practice',subject:'physics',unitId,nodeId,status:'graded',score:10,marker:'good',
   questions:[2,2,2,4].map((points,i)=>({id:'q'+i,points}))};
  attempt.results=Object.fromEntries(attempt.questions.map(q=>[q.id,{correct:true,score:q.points}]));
  const daily=()=>s.setItem(physicsDailyKey(unitId,nodeId),JSON.stringify({version:1,attempts:[attempt]}));
  daily();
  const recall={score:8,feedback:'达标',criticalErrors:['方向']};
  topics[nodeId]={attempts:[recall]};
  s.setItem(lessons,JSON.stringify({version:1,topics}));
  assert.ok(pending());
  recall.criticalErrors=[];
  attempt.results.q3.pending=true;daily();
  s.setItem(lessons,JSON.stringify({version:1,topics}));
  assert.ok(pending());
  attempt.results.q3.pending=false;daily();
  assert.equal(pending(),nodeId==='phy-mirror');
 }
 assert.equal(physicsDailyKey('physics-8a-05','phy-length'),'growing-physics-daily-pilot-v1:physics-8a-05:phy-length');
});
