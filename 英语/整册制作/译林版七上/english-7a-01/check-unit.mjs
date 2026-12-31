import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {unitId} from './greetings.mjs'
const window={}
window.window=window
for(const part of ['13','2','45','678']){
 runInNewContext(readFileSync('app/src/main/assets/web/app-design/english-sentence-units-'+part+'.js','utf8'),window)
}
const base='整册制作/本地课堂/七上/'
for(const name of ['grammar-scenes/course-registry','grammar-scenes/point-demo-data','english-lessons','english-sentence-data']){
 runInNewContext(readFileSync(base+name+'.js','utf8'),window)
}
for(const name of ['english-vocabulary','english-audio','english-word-study-data']){
 runInNewContext(readFileSync(base+name+'.js','utf8'),window)
}
const cards=window.GrowingEnglishWordStudyData.units[unitId].words
assert.equal(cards.length,40)
assert.equal(new Set(cards.map(w=>w.wordId)).size,40)
assert.deepEqual(cards.map(w=>w.word),window.GrowingEnglishVocabulary[unitId].map(w=>w.word))
for(const w of cards){
 assert(w.art && w.scene && w.example && w.translation)
 assert(window.GrowingEnglishAudio[w.word]?.duration>0,w.word)
}
const registry=window.GrowingEnglishPointCourses
const course=registry.get(unitId),practice=course.practice
window.GrowingEnglishPointDemos.validate(unitId,course)
const lessons=window.GrowingEnglishLessons[unitId]
const topics=window.SentenceDemo.units[unitId].topics
const keys=new Set(),sentences=new Set(),ids=new Set()
assert.equal(lessons.length,5)
for(const [i,lesson] of lessons.entries()){
 const topic=topics[i]
 assert(window.GrowingEnglishAudio[lesson.example.split('（')[0]]?.duration>0)
 assert.equal(topic.id,lesson.id)
 assert.equal(lesson.questions.length,2)
 for(const q of lesson.questions) assert(q.options.includes(q.answer))
 assert.equal(topic.sentences.length,10)
 for(const s of topic.sentences){
  assert.equal(s.groups.map(g=>g[1]).join(' '),s.en)
  assert.equal(s.chunks.join(' '),s.en)
  assert(!sentences.has(s.en),s.en);sentences.add(s.en)
  assert(!ids.has(s.id));ids.add(s.id)
 }
 for(const p of practice.groups[lesson.id]){
  assert(window.GrowingEnglishPointDemos.get(unitId,lesson.id,p.id))
  assert.equal(p.questions.length,10)
  assert.equal(p.questions.filter(q=>q.type==='fill').length,5)
  const answers={}
  for(const q of p.questions){
   assert(!keys.has(q.id));keys.add(q.id)
   const fill=q.type==='fill'
   const a=fill?{texts:q.answers.map(v=>v[0])}:{choice:q.answer}
   const wrong=fill?{texts:q.answers.map(()=>'?')}:{choice:(q.answer+1)%q.options.length}
   assert(!practice.correct(q,wrong))
   assert(practice.correct(q,a))
   answers[q.id]={...a,checked:true}
  }
  assert.equal(practice.score(p,{answers}),10)
 }
}
assert.equal(keys.size,110)
console.log('OK',lessons.length,'lessons',keys.size,'questions',sentences.size,'sentences',cards.length,'cards',cards.length+lessons.length,'audio')
