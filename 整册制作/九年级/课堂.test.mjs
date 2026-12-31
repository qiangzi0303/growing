import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const root='整册制作/本地课堂/'
const manifest=JSON.parse(readFileSync(root+'课堂资源.json','utf8'))
const w={}
w.window=w
for(const script of ['physics-nine','physics-figures','curriculum']){
 const file=manifest[script+'.js']
 assert.ok(file,script)
 runInNewContext(readFileSync(root+file,'utf8'),w,{filename:script})
}
for(const c of w.GrowingPhysicsNine)test(c.title+' 课堂示意图与章节入口',()=>{
 const unit=w.GrowingCurriculum.physics.terms[c.term].units.find(u=>u.id===c.id)
 assert.ok(unit.entry.includes(c.id))
 assert.equal(c.bankTitle,'配套题库')
 for(const node of c.nodes){
  const html=w.GrowingPhysicsFigure(node)
  assert.match(html,/<figure/)
  assert.doesNotMatch(html,/undefined|NaN|↗/)
  if(c.term==='nineLower')for(const label of node.flow)assert.ok(html.includes(label))
 }
})
for(const subject of ['math','english','physics'])test(subject+' 上下册课程不混用',()=>{
 const {nineUpper,nineLower}=w.GrowingCurriculum[subject].terms
 for(const [units,grade,count] of [[nineUpper.units,'9a',subject==='english'?8:4],[nineLower.units,'9b',4]]){
  assert.equal(new Set(units.map(u=>u.id)).size,count)
  for(const unit of units)assert.ok(unit.id.startsWith(subject+'-'+grade+'-')&&unit.entry.includes(unit.id))
 }
})
