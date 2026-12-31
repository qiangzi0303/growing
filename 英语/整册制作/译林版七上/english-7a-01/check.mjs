import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {unitId,data,fills,lesson,demos} from './greetings.mjs'
import {topic,vocabulary} from './extension.mjs'
const window={}
runInNewContext(readFileSync('app/src/main/assets/web/app-design/grammar-scenes/course-registry.js','utf8'),{window})
const registry=window.GrowingEnglishPointCourses
registry.define(unitId,data)
registry.mix(unitId,fills)
const {practice}=registry.get(unitId)
const ids=new Set()
for(const point of practice.groups[lesson.id]){
 const source=data.lessons[lesson.id].points.find(p=>p.id===point.id)
 assert.equal(source.oral.length,10)
 assert.equal(demos[point.id].type,'sentence')
 assert.equal(point.questions.length,10)
 const answers={}
 for(const q of point.questions){
  assert(!ids.has(q.id))
  ids.add(q.id)
  const fill=q.type==='fill'
  const a=fill?{texts:q.answers.map(row=>row[0])}:{choice:q.answer}
  answers[q.id]={...a,checked:true}
  assert(!practice.correct(q,fill?{texts:q.answers.map(()=>'<wrong>')}:{choice:(q.answer+1)%q.options.length}))
 }
 assert.equal(practice.score(point,{answers}),10)
}
assert.equal(ids.size,20)
assert.equal(new Set(topic.sentences.map(s=>s.en)).size,10)
for(const s of topic.sentences)assert.equal(s.groups.map(g=>g[1]).join(' '),s.en)
assert.equal(new Set(vocabulary.map(v=>v.wordId)).size,7)
console.log('OK',unitId,lesson.id,ids.size,'mixed questions',topic.sentences.length,'sentences',vocabulary.length,'words')
