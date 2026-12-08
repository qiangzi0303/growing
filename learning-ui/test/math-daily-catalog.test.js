import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {MATH_DAILY_CATALOG,mathDailyQuestions,selectMathDailyQuestions} from '../src/math-daily-all.js';
import {reviewedDailyPools} from '../src/math-daily-source-selector.js';
const require=createRequire(import.meta.url);
const root='../../app/src/main/assets/web/app-design/';
const data=require(root+'math-data.js'),trial=require(root+'trial-source-bank.js'),native=require(root+'math-source-bank.js'),figures=require(root+'math-source-figures.js');
const resolveBank=id=>trial.bank(id)||native.bank(id),figure=q=>figures.render(q);
const expected=data.chapters.flatMap(c=>c.nodes.map(n=>`${c.id}:${n.id}`));
test('daily catalog covers every math curriculum node exactly once, preserving the coordinate pilot',()=>{
 const actual=MATH_DAILY_CATALOG.map(c=>`${c.unitId}:${c.nodeId}`);
 assert.equal(new Set(actual).size,actual.length);
 assert.deepEqual([...actual,'math-8a-04:coordinates'].sort(),expected.slice().sort());
});
for(const chapter of data.chapters)for(const node of chapter.nodes)test(`${chapter.id}/${node.id}: reviewed source set and a fresh retry`,async()=>{
 const bank=resolveBank(chapter.id),context={unitId:chapter.id,nodeId:node.id,title:node.title,resolveBank};
 const config=MATH_DAILY_CATALOG.find(c=>c.unitId===chapter.id&&c.nodeId===node.id);
 if(config){
  assert.equal(config.title,node.title);
  const {rejected}=reviewedDailyPools({bank,profiles:config.profiles,context,figure,resolveBank});
  assert.deepEqual(rejected,[],JSON.stringify(rejected));
 }
 const first=mathDailyQuestions(bank,figure,context),before=JSON.stringify(first);
 const retry=await selectMathDailyQuestions(bank,[{questions:first}],{figure,context});
 for(const qs of [first,retry]){
  assert.equal(qs.length,4);assert.equal(new Set(qs.map(q=>q.id)).size,4);
  assert.deepEqual(qs.map(q=>q.type),['choice','fill','solution','solution']);
  assert.deepEqual(qs.map(q=>q.points),[2,2,2,4]);
  assert.deepEqual(qs.map(q=>q.level),['basic','basic','basic','improved']);
  for(const q of qs){
   const source=resolveBank(q.sourceUnitId||chapter.id).questions.find(s=>s.id===q.sourceQuestionId);
   assert.ok(source,`missing source ${q.id}`);assert.equal(source.reviewStatus,'verified');
   assert.ok(q.rubric&&q.answer!=null&&q.explanation);
   assert.deepEqual(q.source,source.source);
  }
 }
 assert.ok(retry.every(q=>!first.some(p=>p.sourceQuestionId===q.sourceQuestionId||p.prompt.replace(/\s/g,'')===q.prompt.replace(/\s/g,''))));
 assert.equal(JSON.stringify(first),before);
});
