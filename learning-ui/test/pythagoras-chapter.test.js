import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {chapterLessons,proofFilms} from '../src/pythagoras-chapter.js';
import {mathDailyQuestions,selectMathDailyQuestions} from '../src/math-daily-all.js';
const require=createRequire(import.meta.url);
const asset=name=>require('../../app/src/main/assets/web/app-design/'+name+'.js');
const unitId='math-8a-03',bank=asset('trial-source-bank').bank(unitId)||asset('math-source-bank').bank(unitId);
const chapter=asset('math-data').chapters.find(c=>c.id===unitId);
const figure=q=>asset('math-source-figures').render(q);
for(const n of chapter.nodes)test(n.id+' retains proof films, recall and two distinct daily rounds',async()=>{
 const context={unitId,nodeId:n.id,subject:'math',bank};
 const qs=mathDailyQuestions(bank,figure,context),lesson=chapterLessons[n.id];
 const second=await selectMathDailyQuestions(bank,[{questions:qs}],{context,figure});
 for(const group of [qs,second]){
  assert.deepEqual(group.map(q=>q.type),['choice','fill','solution','solution']);
  assert.deepEqual(group.map(q=>q.points),[2,2,2,4]);
 }
 assert.ok(second.every(q=>qs.every(p=>q.sourceQuestionId!==p.sourceQuestionId)));
 for(const id of lesson.models)assert.ok(proofFilms[id]);
 assert.match(n.recall,/？/);
});
test('the three lessons offer all seven proof films exactly once',()=>{
 const ids=chapter.nodes.flatMap(n=>chapterLessons[n.id].models);
 assert.equal(ids.length,7);
 assert.deepEqual(ids.sort(),Object.keys(proofFilms).sort());
});
