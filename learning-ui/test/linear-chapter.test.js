import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {linearLessons,linearFilms} from '../src/linear-chapter.js';
import {mathStudyGuides} from '../src/math-study-guides.js';
import {mathDailyQuestions,selectMathDailyQuestions} from '../src/math-daily-all.js';
const require=createRequire(import.meta.url);
const asset=name=>require('../../app/src/main/assets/web/app-design/'+name+'.js');
const unitId='math-8a-05';
const {nodes}=asset('math-data').chapters.find(c=>c.id===unitId);
const videos=require('../src/math-lesson-video-catalog.json').filter(v=>v.unitId===unitId);
const resolveBank=id=>asset('trial-source-bank').bank(id)||asset('math-source-bank').bank(id);
const bank=resolveBank(unitId),figure=q=>asset('math-source-figures').render(q);

test('linear chapter connects each lesson and its own derivations once',()=>{
  assert.deepEqual(Object.keys(linearLessons).sort(),nodes.map(n=>n.id).sort());
  assert.deepEqual(nodes.flatMap(n=>linearLessons[n.id].models).sort(),Object.keys(linearFilms).sort());
  assert.equal(new Set(nodes.map(n=>n.recall)).size,nodes.length);
});
for(const n of nodes)test(n.id+' has a matching opening, rubric, exercises and two daily rounds',async()=>{
  const lesson=linearLessons[n.id];
  assert.ok(lesson.section.startsWith(n.sectionCode)&&lesson.section.endsWith(n.title));
  assert.equal(videos.filter(v=>v.id===n.id).length,1);
  assert.ok(lesson.models.length && lesson.graph.points.length);
  for(const [x,y] of lesson.graph.points){
    if(lesson.graph.lines)assert.ok(lesson.graph.lines.some(([k,b])=>k*x+b===y));
    else assert.equal(y,10+0.2*x);
  }
  assert.ok(n.recall.includes('？')&&!n.recall.includes('请合上讲解'));
  assert.deepEqual(asset('math-feedback').rubric(n).map(r=>r.max),[4,2,2,2]);
  assert.ok(asset('application-practice').questions(n,'math').length);
  for(const key of ['exam','mistake'])
    assert.ok(asset('math-study-focus')[n.id].segments.some(s=>s.endsWith(mathStudyGuides[n.id][key].text)));
  const context={unitId,nodeId:n.id,subject:'math',title:n.title,resolveBank};
  const first=mathDailyQuestions(bank,figure,context);
  const second=await selectMathDailyQuestions(bank,[{questions:first}],{context,figure});
  for(const set of [first,second]){
    assert.deepEqual(set.map(q=>q.type),['choice','fill','solution','solution']);
    assert.deepEqual(set.map(q=>q.points),[2,2,2,4]);
  }
  assert.equal(new Set([...first,...second].map(q=>q.sourceQuestionId)).size,8);
});
