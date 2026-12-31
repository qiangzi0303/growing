import {createRequire} from 'node:module'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {physicsDailyQuestions as P,selectPhysicsDailyQuestions as P2} from '../../learning-ui/src/physics-daily-all.js'
import {mathDailyQuestions as M,selectMathDailyQuestions as M2} from '../../learning-ui/src/math-daily-all.js'
import {extend} from './补练.mjs'
const a=k=>createRequire(import.meta.url)('../../app/src/main/assets/web/app-design/'+k+'.js')
const b=a('trial-source-bank'),m=a('math-source-bank'),figure=q=>a('math-source-figures').render(q)
const resolveBank=id=>extend(b.bank(id)||m.bank(id))
for(const c of [...a('math-data').chapters,...a('physics-data').allVolumes.chapters].filter(c=>c.id.includes('-8'))){
 const bank=resolveBank(c.id)
 if(bank.courseExtras)a('math-source-review').validateBank(bank)
 for(const n of c.nodes)test(c.id+' '+n.id,async()=>{
  const context={subject:c.id.split('-')[0],unitId:c.id,nodeId:n.id,title:n.title,resolveBank}
  const phys=context.subject==='physics'
  if(c.requiresSourceBank)assert.ok(bank.dailyNodes.includes(n.id))
  const first=phys?P(bank,context):M(bank,figure,context)
  const next=await (phys?P2:M2)(bank,[{questions:first}],{context,figure})
  for(const row of [first,next]){
   assert.deepEqual(row.map(q=>q.type),['choice','fill','solution','solution'])
   assert.deepEqual(row.map(q=>q.points),[2,2,2,4])
   for(const q of row)assert.ok(q.answer!=null&&q.explanation&&q.source?.title&&q.rubric)
  }
  assert.equal(new Set([...first,...next].map(q=>q.sourceQuestionId)).size,8)
  assert.equal(new Set([...first,...next].map(q=>q.prompt.replace(/\s/g,''))).size,8)
 })
}
