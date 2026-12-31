import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {chaptersFor} from '../七年级/编课.mjs'
import {lower} from './物理.mjs'
import {physicsDailyQuestions as P,selectPhysicsDailyQuestions as P2} from '../../learning-ui/src/physics-daily-all.js'
import {mathDailyQuestions as M,selectMathDailyQuestions as M2} from '../../learning-ui/src/math-daily-all.js'
import {browserGrade,createDailyPractice} from '../../learning-ui/src/math-daily-practice.js'
const js=readFileSync('整册制作/本地课堂/七上/trial-source-bank.js','utf8').trim()
const {banks}=JSON.parse(js.slice(js.lastIndexOf('})(')+3,-2))
const physics=createRequire(import.meta.url)('../../app/src/main/assets/web/app-design/physics-nine.js')
const chapters=[...chaptersFor('a',9),...chaptersFor('b',9),...physics,...lower]
assert.equal(chapters.length,16)
assert.equal(new Set(chapters.flatMap(c=>c.nodes.map(n=>n.id))).size,97)
for(const {id:unitId,nodes} of chapters){
 const bank=banks[unitId],subject=unitId.split('-')[0],phys=subject==='physics'
 assert.deepEqual(bank.dailyNodes,nodes.map(n=>n.id))
 for(const {id:nodeId,title} of nodes)test(unitId+' '+nodeId+' 两轮日练、计分和恢复',async()=>{
  const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
  const context={subject,unitId,nodeId,title,storage}
  const questions=phys?P(bank,context):M(bank,undefined,context)
  const create=()=>createDailyPractice({...context,questions,grade:browserGrade({},context),
   regenerateQuestions:(attempts,opts)=>(phys?P2:M2)(bank,attempts,{...opts,context})})
  const model=create()
  assert.ok(model.start())
  for(const q of questions.slice(0,2))assert.ok(model.answer(q.id,q.answer))
  await model.submit()
  const restored=create()
  assert.equal(restored.snapshot().attempt.score,4)
  assert.ok(await restored.regenerate())
  const both=[...questions,...restored.snapshot().attempt.questions]
  assert.equal(new Set(both.map(q=>q.prompt.replace(/\s/g,''))).size,8)
  assert.equal(new Set(both.map(q=>q.sourceQuestionId)).size,8)
  assert.deepEqual(both.map(q=>q.points),[2,2,2,4,2,2,2,4])
  for(const q of both)assert.ok(q.dailyNodeId===nodeId&&q.dailyUnitId===unitId&&q.rubric&&q.source.title&&q.explanation&&q.answer!==undefined)
  const practice=bank.questions.filter(q=>q.topic===nodeId&&q.application)
  assert.equal(practice.length,2)
  for(const q of practice)assert.ok(q.options[q.answer]&&new Set(q.options).size===3)
 })
}
