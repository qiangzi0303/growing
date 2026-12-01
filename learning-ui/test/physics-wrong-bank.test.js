import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),dir='../../app/src/main/assets/web/app-design/';
const W=require(dir+'physics-wrong-bank.js'),D=require(dir+'physics-data.js'),A=require(dir+'application-practice.js'),P=require(dir+'practice-progress.js');
const at='2026-12-01T06:00:00.000Z',key='growing-handwriting-v1:12345678-1234-1234-1234-123456789abc';
function setup(chapterId='physics-8a-02'){
 const chapter=D.chapters.find(c=>c.id===chapterId),node=chapter.nodes[0],qs=A.questions(node,'physics');
 const items=qs.map(q=>({id:q.id,type:q.type,unanswered:true,choice:null,score:null,passed:false}));
 const record={draft:'保留复述',self:[],attempts:[],practiceRound:{version:1,total:10,at,items}},records={[node.id]:record};
 return {chapter,node,qs,items,record,records,collect:()=>W.collect({chapter,records,questions:n=>n.id===node.id?qs:A.questions(n,'physics'),progress:P})};
}
test('ordinary physics chapters index submitted mistakes without touching records or other subjects',()=>{
 for(const id of ['physics-8a-02','physics-8a-03','physics-8a-04','physics-8a-05']){
  const f=setup(id);f.items[0]={id:f.qs[0].id,type:'choice',choice:(f.qs[0].answer+1)%4,passed:false};
  f.records['coordinates']={practiceFeedback:{[f.qs[1].id]:{passed:false}}};
  const before=JSON.stringify(f.records),rows=f.collect();
  assert.deepEqual(rows.map(q=>q.id),[f.qs[0].id]);assert.equal(rows[0].nodeId,f.node.id);assert.equal(rows[0].questionId,f.qs[0].id);assert.equal(rows[0].source.title,'课程应用练习');assert.equal(JSON.stringify(f.records),before);
  f.items[0].passed=true;assert.deepEqual(f.collect(),[]);
 }
 assert.deepEqual(W.collect({chapter:{id:'math-8a-02',nodes:[]},records:{},questions:()=>[],progress:P}),[]);
});
test('pending, unanswered, unknown IDs and stale photo revisions never become physics mistakes',()=>{
 const f=setup();f.items[0]={id:f.qs[0].id,type:'choice',choice:0,passed:false,needsReview:true};assert.deepEqual(f.collect(),[]);
 f.items[0].needsReview=false;f.items[0].sourceKey='photo-1:1:2';f.items[0].gradeId='grade-1';f.qs[0].sourceKey='photo-1:2:2';f.qs[0].sourcePhoto={latestGrade:{id:'grade-1'}};assert.deepEqual(f.collect(),[]);
 f.qs[0].sourceKey='photo-1:1:2';assert.equal(f.collect().length,1);
 f.qs[0].sourcePhoto.latestGrade.id='grade-2';assert.deepEqual(f.collect(),[]);
 f.record.practiceFeedback={'not-a-current-question':{passed:false}};f.record.practiceRound=null;assert.deepEqual(f.collect(),[]);
});
test('written mistakes require the exact current original and valid grade, not an old red marker',()=>{
 const f=setup(),q=f.qs[8];f.items[8]={id:q.id,type:'solution',key,revision:2,at,score:60,passed:false};
 assert.deepEqual(f.collect(),[]);
 q.currentOriginal={key,revision:2,at,status:'graded',passed:false};assert.deepEqual(f.collect().map(q=>q.id),[q.id]);
 q.currentOriginal.revision=3;assert.deepEqual(f.collect(),[]);
 q.currentOriginal.revision=2;q.currentOriginal.status='pending';assert.deepEqual(f.collect(),[]);
 q.currentOriginal.status='graded';q.currentOriginal.passed=true;assert.deepEqual(f.collect(),[]);
 f.record.practiceRound=null;f.record.practiceFeedback={[q.id]:{passed:false}};assert.deepEqual(f.collect(),[]);
});
