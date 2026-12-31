import {readExtras} from '../八年级/补练.mjs'
import {createHash} from 'node:crypto'
export const physicsBanks={}
for(const [unit,groups] of Object.entries(readExtras('整册制作/九年级/物理补练.txt','九'))){
 const revision=unit+'-course-1',nodes=Object.keys(groups),dailySets={},questions=[]
 for(const [node,slots] of Object.entries(groups)){
  if(slots.some(s=>s.length!==2)||new Set(slots.flat().map(q=>q.prompt)).size!==8)throw Error(node+' 缺题或重题')
  dailySets[node]=[0,1].map(i=>slots.map(s=>({...s[i],bankRevision:revision})))
  for(const [q] of dailySets[node]){
   if(q.options.length!==3||!q.options[q.answer])throw Error(q.id)
   questions.push({...q,id:q.id+'-practice',application:true,originalType:'choice',minutes:2,reviewStatus:'verified',
    signature:createHash('sha256').update(q.prompt).digest('hex')})
  }
 }
 physicsBanks[unit]={unit,revision,nodes,subject:'physics',variableCount:true,preserveHistory:true,questions,dailyNodes:nodes,dailySets}
}
