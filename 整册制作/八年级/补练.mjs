import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {sourceFingerprint} from '../../learning-ui/src/math-daily-selection.js'
// 应用练习只复用已核对答案的四道配套选择题。题干、选项、答案或解析改变后需重新核对。
const reviewed={'phy-insulation':['11d73776','3894ed3d'],'phy-bridge':['c74062fe','b41ffc76']}
export const extras=readExtras('整册制作/八年级/补练.txt','八')
export function readExtras(path,grade){
const extras={}
for(const part of readFileSync(path,'utf8').split(/^#/m).slice(1)){
 const [heading,...rows]=part.trim().split(/\r?\n/),[unit,node]=heading.split(' ')
 const out=(extras[unit]??={})[node]=[[],[],[],[]]
 for(const line of rows){
  const slot=Number(line[0]),[prompt,key,...rest]=line.slice(2).split('|'),explanation=rest.pop()
  const id='course-'+unit+'-'+node+'-'+slot+'-'+out[slot].length
  const options=slot?[]:rest,answer=slot?key:(Object.keys(extras[unit]).length+out[slot].length)%3
  if(!slot)options.splice(answer,0,key)
  if(!explanation||!key||(!slot&&new Set(options).size!==3)||(slot===1&&!prompt.includes('___')))throw Error(line)
  const item={id,unitId:unit,subject:unit.split('-')[0],topic:node,sourceId:id,sourceQuestionId:id,sourceUnitId:unit,
   source:{title:grade+'年级课程配套练习',questionNumber:id},sourcePart:'全题',dailyUnitId:unit,dailyNodeId:node,
   type:['choice','fill','solution','solution'][slot],points:slot===3?4:2,level:slot===3?'improved':'basic',
   prompt,answer,options,explanation,diagram:'',questionImages:[],selectionMethod:'course-supplement-v1',
   rubric:slot<2?'答案正确得2分，否则0分。':(slot===2?'依据1分，结论1分。':'依据与分析2分，过程和结论2分。')+' '+explanation}
  item.sourceContentFingerprint=sourceFingerprint(item)
  if(slot===0&&reviewed[node]){
   if(!reviewed[node].includes(item.sourceContentFingerprint))throw Error('请核对配套题 '+id)
   Object.assign(item,{application:true,minutes:2,reviewStatus:'verified',
    signature:createHash('sha256').update(prompt).digest('hex')})
  }
  out[slot].push(item)
 }
}
return extras
}
export function extend(bank){
 const extra=extras[bank.unit]
 if(extra){
  const application=Object.values(extra).flatMap(row=>row[0].filter(q=>q.application))
  return {...bank,questions:[...bank.questions,...application],dailyNodes:[...new Set([...bank.dailyNodes,...Object.keys(extra)])],courseExtras:extra}
 }
 return bank
}
