import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {existsSync,readFileSync} from 'node:fs';
import {physicsDailyQuestions,selectPhysicsDailyQuestions,PHYSICS_DAILY_CATALOG,physicsDailyKey} from '../src/physics-daily-all.js';
import {reviewedPhysicsDailyPools} from '../src/physics-daily-selector.js';
import {physicsDailyQuestions as pilot} from '../src/physics-daily-practice.js';
import {blankLayout} from '../src/inline-blanks.js';
const require=createRequire(import.meta.url),root='../../app/src/main/assets/web/app-design/';
const D=require(root+'physics-data.js'),B=require(root+'trial-source-bank.js');
test('catalog has exactly one reviewed configuration for each nonpilot physical node',()=>{
 const expected=D.chapters.flatMap(c=>c.nodes.filter(n=>n.id!=='phy-length').map(n=>`${c.id}:${n.id}`));
 assert.equal(expected.length,39);assert.deepEqual(PHYSICS_DAILY_CATALOG.map(c=>`${c.unitId}:${c.nodeId}`).sort(),expected.sort());
});
for(const c of D.chapters)for(const n of c.nodes)test(c.id+'/'+n.id+' has complete traceable rounds and reliable exhaustion',async()=>{
 const bank=B.bank(c.id),original=JSON.stringify(bank),context={subject:'physics',unitId:c.id,nodeId:n.id,title:n.title};
 const config=PHYSICS_DAILY_CATALOG.find(x=>x.unitId===c.id&&x.nodeId===n.id);
 if(config)assert.deepEqual(reviewedPhysicsDailyPools({bank,profiles:config.profiles,context}).rejected,[]);
 let questions=physicsDailyQuestions(bank,context);const seen=new Set(),attempts=[];
 if(n.id==='phy-length')assert.deepEqual(questions,pilot(bank));
 for(let round=0;round<10;round++){
  assert.deepEqual(questions.map(q=>q.type),['choice','fill','solution','solution']);assert.deepEqual(questions.map(q=>q.points),[2,2,2,4]);
  for(const q of questions){
   assert.ok(!seen.has(q.sourceQuestionId),q.id+' repeated');seen.add(q.sourceQuestionId);
   assert.equal(q.subject,'physics');assert.equal(q.unitId,c.id);assert.equal(q.reviewStatus,'verified');assert.ok(q.rubric);assert.ok(q.sourceSnapshot?.source?.title);
   for(const path of q.questionImages||[])assert.ok(existsSync(new URL(root+path,import.meta.url)),path);
   const srcs=[...q.diagram.matchAll(/src=["']([^"']+)["']/g)].map(m=>m[1]);for(const path of srcs)assert.ok((q.questionImages||[]).includes(path),q.id+' figure missing from AI/preview images');
   if(q.type==='fill')assert.ok(blankLayout(q.prompt).slots.length>0);
  }
  attempts.push({questions});
  try{questions=await selectPhysicsDailyQuestions(bank,attempts,{context});}
  catch(e){assert.match(e.message,/尚缺|已用完|来源重复/);break;}
 }
 assert.ok(attempts.length>=1);assert.equal(JSON.stringify(bank),original);
 const key=physicsDailyKey(c.id,n.id);assert.ok(key.includes(c.id+':'+n.id));
});
