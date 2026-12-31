// 先执行 node 整册制作/生成本地课堂.mjs。只在内存里测试日练，不写学生档案。
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mathDailyQuestions,selectMathDailyQuestions} from '../learning-ui/src/math-daily-all.js'
import {createDailyPractice,browserGrade} from '../learning-ui/src/math-daily-practice.js'
import {createEnglishDailyPractice,validEnglishSet} from '../learning-ui/src/english-daily-practice.js'

function localData(file){
 const js=readFileSync(new URL('./本地课堂/七上/'+file+'.js',import.meta.url),'utf8').trim()
 return JSON.parse(js.slice(js.lastIndexOf('})(')+3,-2))
}
function storage(){
 const data=new Map()
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
}
const {banks}=localData('trial-source-bank')
const seven=Object.keys(banks).filter(id=>id.startsWith('math-7'))
assert.equal(seven.length,12)
for(const unitId of seven){
 const bank=banks[unitId]
 assert.equal(bank.nodes.length,[3,7,3,3,3,5,3,4,3,5,5,4][Number(unitId.slice(-2))-1],unitId)
 assert.deepEqual(bank.dailyNodes,bank.nodes)
 for(const nodeId of bank.nodes)test(nodeId+' 计分、保存、低分换题、耗尽保留记录',async()=>{
  const context={unitId,nodeId,subject:'math',storage:storage()}
  const questions=mathDailyQuestions(bank,undefined,context)
  const create=()=>createDailyPractice({...context,questions,grade:browserGrade({},context),
   regenerateQuestions:(attempts,opts)=>selectMathDailyQuestions(bank,attempts,{...opts,context})})
  const model=create()
  assert.ok(model.start())
  for(const q of questions.slice(0,2))assert.ok(model.answer(q.id,q.answer))
  await model.submit()
  assert.equal(model.snapshot().attempt.score,4)
  const restored=create()
  assert.equal(restored.snapshot().attempt.score,4)
  assert.ok(await restored.regenerate())
  const both=[...questions,...restored.snapshot().attempt.questions]
  assert.equal(new Set(both.map(q=>q.sourceQuestionId)).size,8)
  assert.equal(new Set(both.map(q=>q.prompt)).size,8)
  for(const q of both)assert.ok(q.rubric&&q.source.title&&q.explanation&&q.answer!==undefined)
  assert.ok(restored.start())
  await restored.submit()
  assert.equal(await restored.regenerate(),false)
  assert.equal(create().snapshot().attempt.score,0)
 })
}
const vocab=localData('english-vocabulary')
assert.equal(vocab.others.filter(u=>u.id.startsWith('english-7')).length,15)
assert.equal(vocab.others.filter(u=>u.id.startsWith('english-8b-')).length,8)
assert.equal(vocab.others.filter(u=>u.id.startsWith('english-9')).length,12)
for(const {daily} of [vocab,...vocab.others,...vocab.upper.map(daily=>({daily}))])test(daily.unitId+' 两套日练，计分和换题',async()=>{
 const ctx={storage:storage(),dailyData:daily,unitId:daily.unitId}
 const model=createEnglishDailyPractice(ctx)
 const prior=daily.unitId.startsWith('english-8a-')&&JSON.parse(readFileSync('learning-ui/src/english-daily-units.json','utf8'))[daily.unitId]
 if(prior){
  assert.deepEqual(daily.sets[0],prior.sets[0])
  const all=daily.sets.flat().flatMap(q=>q.items)
  assert.equal(new Set(all.map(i=>i.id)).size,40)
  assert.equal(new Set(daily.sets.flatMap(qs=>qs[0].items.map(i=>i.answer.toLowerCase()))).size,20)
 }else assert.equal(new Set(daily.sets.flat().flatMap(q=>q.items.map(i=>i.sourceQuestionId))).size,40)
 for(const [r,qs] of daily.sets.entries()){
  assert.ok(validEnglishSet(qs))
  const visible=qs.slice(1).map(q=>[q.prompt,q.passage,...q.items.flatMap(i=>i.options||[])].join(' ')).join(' ')
  for(const i of qs[0].items)assert.doesNotMatch(visible,new RegExp('\\b'+i.answer+'\\b','i'))
  assert.ok(model.start())
  for(const q of r?qs:qs.slice(0,2))assert.ok(model.answer(q.id,JSON.stringify(q.items.map(i=>i.answer))))
  await model.submit()
  assert.equal(createEnglishDailyPractice(ctx).snapshot().attempt.score,r?10:4)
  if(!r)assert.ok(await model.regenerate())
 }
})
