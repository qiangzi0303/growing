import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const w={}
w.window=w
const base='整册制作/本地课堂/七上/'
function load(file){runInNewContext(readFileSync(file+'.js','utf8'),w,{filename:file})}
for(const suffix of ['13','2','45','678'])load('app/src/main/assets/web/app-design/english-sentence-units-'+suffix)
for(const name of ['grammar-scenes/course-registry','grammar-scenes/point-demo-data','english-lessons','english-sentence-data','english-vocabulary','english-audio','english-word-study-data'])load(base+name)
const registry=w.GrowingEnglishPointCourses
for(const t of ['7a','7b','8b','9a','9b'])for(let i=1;i<=(t==='9b'?4:8);i++){
 const unit='english-'+t+'-0'+i
 test(unit+' 词卡与例句',()=>{
  const words=w.GrowingEnglishWordStudyData.units[unit].words
  assert.equal(new Set(words.map(v=>v.wordId)).size,words.length)
  assert.deepEqual(words.map(v=>v.word),w.GrowingEnglishVocabulary[unit].map(v=>v.word))
  for(const word of words){
   assert.ok(word.scene&&word.meaning&&word.art&&word.example&&word.translation,word.word)
   if(word.art.startsWith('word-study-scenes/g7-'))assert.ok(statSync(base+word.art).size)
   assert.ok(w.GrowingEnglishAudio[word.word]?.duration>0,word.word)
  }
  const lessons=w.GrowingEnglishLessons[unit],topics=w.SentenceDemo.units[unit].topics
  assert.equal(lessons.length,!t.startsWith('7')?4:5)
  const seen=new Set()
  for(const [j,l] of lessons.entries()){
   assert.ok(w.GrowingEnglishAudio[l.example.split('（')[0]]?.duration>0,l.example)
   assert.equal(l.questions.length,2)
   for(const q of l.questions)assert.ok(q.options.includes(q.answer)&&new Set(q.options).size>1)
   const topic=topics[j]
   assert.equal(topic.id,l.id)
   assert.equal(topic.sentences.length,10)
   for(const s of topic.sentences){
    assert.equal(s.chunks.join(' '),s.en)
    assert.equal(s.groups.map(g=>g[1]).join(' '),s.en)
    assert.ok(!seen.has(s.en),s.en)
    seen.add(s.en)
   }
  }
 })
 test(unit+' 互动演示与练习判题',()=>{
  const course=registry.get(unit),practice=course.practice,seen=new Set()
  w.GrowingEnglishPointDemos.validate(unit,course)
  for(const lesson of w.GrowingEnglishLessons[unit])for(const p of practice.groups[lesson.id]){
   assert.ok(w.GrowingEnglishPointDemos.get(unit,lesson.id,p.id))
   assert.equal(p.questions.length,10)
   assert.equal(p.questions.filter(q=>q.type==='fill').length,5)
   const answers={}
   for(const q of p.questions){
    assert.ok(!seen.has(q.id));seen.add(q.id)
    const fill=q.type==='fill'
    const a=fill?{texts:q.answers.map(v=>v[0])}:{choice:q.answer}
    const wrong=fill?{texts:q.answers.map(()=>'?')}:{choice:(q.answer+1)%q.options.length}
    assert.ok(!practice.correct(q,wrong))
    assert.ok(practice.correct(q,a))
    answers[q.id]={...a,checked:true}
   }
   assert.equal(practice.score(p,{answers}),10)
  }
  assert.equal(seen.size,i===1&&t==='7a'?110:!t.startsWith('7')?40:50)
 })
}
