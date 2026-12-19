import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createDailyPractice,dailyStorageKey,dayKey} from '../src/math-daily-practice.js';
import {readPlan,schedule,startCheck} from '../src/math-monthly-plan.js';
import {subjectTask} from '../src/today-tasks.js';
import {drills} from '../src/math-monthly-drills.js';
const require=createRequire(import.meta.url);
const folder='../../app/src/main/assets/web/app-design/';
const {validGrade}=require(folder+'math-feedback.js');
const progress=require(folder+'practice-progress.js');
const key='growing-math-lessons-v1',now=Date.parse('2026-12-18T11:00:00+08:00');
const pass={score:8,feedback:'好',criticalErrors:[]};
function store(){
 const map=new Map();
 return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
}
const plan=s=>schedule(readPlan(s,validGrade),dayKey(now),progress.mathNeedsReview);
const weak=(s,n)=>plan(s).weak.some(r=>r.no===n);
function recall(s,id,attempts=[pass]){
 const data=JSON.parse(s.getItem(key)||'{"version":1,"topics":{}}');
 data.topics[id]={attempts,practice10:{version:1,total:10,best:10}};
 s.setItem(key,JSON.stringify(data));
}
async function practice(storage,unitId,nodeId,score=100){
 const questions=['choice','fill','solution','solution'].map((type,i)=>({id:'test-'+i,type,level:i===3?'improved':'basic',points:[2,2,2,4][i],prompt:'题目',answer:0,options:['A','B'],rubric:'评分'}));
 const daily=createDailyPractice({storage,unitId,nodeId,questions,now:()=>now,grade:async()=>({score})});
 assert.ok(daily.start());
 daily.answer('test-0',0);daily.answer('test-1','1');
 for(const id of ['test-2','test-3'])daily.document(id,{pages:[[{tool:'pen',points:[[1,2]]}]]});
 await daily.submit();
 daily.destroy();
}
test('requires an effective recall and a graded all-correct daily for the same student and topic',async()=>{
 const a=store(),b=store(),id='perp-bisector';
 recall(a,id);
 assert.ok(weak(a,4),'ordinary application cannot replace daily');
 await practice(b,'math-8a-01',id);
 assert.ok(weak(b,4));
 await practice(a,'math-8a-01','isosceles');
 assert.ok(weak(a,4));
 await practice(a,'math-8a-01',id);
 assert.equal(weak(a,4),false);
 assert.equal(weak(a,15),false);
 assert.ok(weak(a,24));
 assert.equal(plan(a).points,8);
 assert.equal(plan(a).lead.no,17);
 assert.ok(weak(b,4));
 for(const grade of [{...pass,score:7},{...pass,criticalErrors:['错误']},{...pass,schema:'invalid'}]){
  recall(b,id,[grade]);assert.ok(weak(b,4));
 }
 recall(b,id,[pass,...Array(20).fill({...pass,score:7})]);
 assert.ok(weak(b,4));
});
test('pending, partial, mismatched or unsuccessful daily cannot clear a weakness',async()=>{
 for(const score of [0,90,null]){
  const s=store();
  recall(s,'square-root');await practice(s,'math-8a-02','square-root',score);
  assert.ok(weak(s,9));
 }
 const s=store(),k=dailyStorageKey('math-8a-02','square-root');
 recall(s,'square-root');await practice(s,'math-8a-02','square-root');
 const a=JSON.parse(s.getItem(k)).attempts[0];
 for(const change of [{status:'submitted'},{results:{}},{nodeId:'other'},{unitId:'wrong'},{subject:'english'}]){
  s.setItem(k,JSON.stringify({version:1,attempts:[{...a,...change}]}));assert.ok(weak(s,9));
 }
});
test('dual-topic group needs both points, cleared groups leave queue but do not erase an unfinished check',async()=>{
 const s=store();
 const state=readPlan(s);
 state.data.monthlyPlan202612=startCheck(state.plan,plan(s).lead);
 s.setItem(key,JSON.stringify(state.data));
 for(const {unit,node,extra} of drills){
  for(const id of [node,extra].filter(Boolean)){
   if(id==='radical-add')assert.ok(weak(s,17));
   if(!JSON.parse(s.getItem(key)).topics[id]){recall(s,id);await practice(s,unit,id);}
  }
 }
 const result=plan(s);
 assert.equal(result.weak.length,0);assert.equal(result.points,0);
 assert.ok(result.lead.active);assert.equal(result.queue.length,1);
 const data=JSON.parse(s.getItem(key));data.monthlyPlan202612.draft=null;s.setItem(key,JSON.stringify(data));
 assert.equal(plan(s).lead,undefined);assert.equal(plan(s).next,undefined);
});
test('independent retests never replace the two required activities or restart a completed check',()=>{
 const s=store();
 const records=Object.fromEntries(drills.map(({no})=>[no,{round:2,day:'2026-12-17',at:1,count:1,repeat:true,right:[true,true],answers:['1','2']}]));
 s.setItem(key,JSON.stringify({version:1,topics:{},monthlyPlan202612:{minutes:25,exam:'',records,draft:null}}));
 const result=plan(s);
 assert.equal(result.weak.length,10);
 assert.equal(result.lead,undefined);
 assert.equal(result.followup.status,'待学习');
 assert.equal(result.remaining,0);
});
test('English and physics use their own in-progress activities and real links',()=>{
 const s=store();
 const select=id=>subjectTask(id,s,progress.physicsNeedsReview,now);
 assert.match(select('physics').href,/phy-length&daily=1/);
 s.setItem('growing-english-daily-v1:english-8a-06',JSON.stringify({version:1,attempts:[{id:'e',status:'running'}]}));
 s.setItem('growing-physics-daily-v1:physics-8a-01:phy-source',JSON.stringify({version:1,attempts:[{id:'p',status:'submitted'}]}));
 assert.match(select('english').href,/english-8a-06&daily=1/);
 assert.match(select('physics').href,/phy-source&daily=1/);
 assert.equal(select('english').action,'继续练习');
});
