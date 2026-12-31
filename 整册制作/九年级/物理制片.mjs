import {readFileSync as read,writeFileSync as write,mkdirSync,copyFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {lower} from './物理.mjs'
import {sketch} from './物理图.mjs'
import {physicsBanks} from './物理题.mjs'
const base='app/src/main/assets/web/app-design/',skill='workspace/skills/physics-concept-video/'
const src='整册制作/九年级/'
const a=k=>createRequire(import.meta.url)('../../'+base+k+'.js')
globalThis.window=globalThis
a('physics-figures')
function diagram(n){
 let body=''
 for(const [i,label] of n.flow.entries()){
  const x=96+184*i
  body+='<rect x="'+(x-82)+'" y="88" width="164" height="84" rx="12" fill="'+['#d5e8fa','#fff0cf','#c6efde'][i]+'"/><text x="'+x+'" y="137" text-anchor="middle" font-family="Microsoft YaHei" font-size="19" fill="#14304f">'+label+'</text>'
  if(i<2)body+='<path transform="translate('+(x+84)+' 130)" d="M0 -2h8v-4l9 6-9 6V2H0Z" fill="#234560"/>'
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="540" viewBox="0 0 560 270">'+sketch(n)+'<g transform="translate(0 64)">'+body+'</g></svg>'
}
const cards=new Map(read(src+'物理追问.txt','utf8').trim().split(/\r?\n/).map(line=>{
 const [id,...parts]=line.split('|')
 return ['phy-'+id,parts]
}))
for(const c of [...a('physics-nine'),...lower]){
 const bank=physicsBanks[c.id]
 for(const n of c.nodes){
  const dir='物理/知识点视频/'+c.id+'/'+n.id+'/local-20261231/',out=dir+'concept/'
  mkdirSync(dir+'production/',{recursive:true})
  const save=(file,x)=>write(dir+'production/'+file+'.json',JSON.stringify(x,null,2))
  const anim=read('整册制作/八年级/物理板书.js','utf8')
  const svg=n.flow?diagram(n):GrowingPhysicsFigure(n).match(/<svg.*?<\/svg>/s)[0].replace('<svg ','<svg width="1120" height="540" ')
  const board={title:n.title,rule:n.textbook.conclusion,trap:n.pitfall,recall:n.recall,svg}
  write(out+'anim.js','const boardData='+JSON.stringify(board)+';\n'+anim)
  const script=JSON.parse(read(out+'script.json','utf8'))
  write(out+'storyboard.md','# '+n.title+'\n\n'+script.map((s,i)=>'## '+['从问题出发','观察与推理','辨析与复述'][i]+'\n\n'+s.lines.map(l=>'- 对照'+n.figure+'，'+['展示问题','按口述推进板书','复核易错点'][i]+'。'+l.zh).join('\n')).join('\n\n'))
  const html=read(out+'index.html','utf8')
  write(out+'index.html',html.replace('<title>物理知识点讲解</title>','<title>'+n.title+'</title>'))
  const qs=bank.dailySets[n.id][0]
  const rows=qs.map((q,i)=>{
   const {id,sourceQuestionId,sourceContentFingerprint,sourcePart,type,prompt,answer,explanation,rubric,points}=q
   const images=(q.questionImages||[]).map((url,j)=>{
    if(!/^[\w/-]+\.(png|jpe?g|webp)$/i.test(url))throw Error('题图路径 '+id)
    const file='daily-'+(i+1)+'-'+(j+1)+url.slice(url.lastIndexOf('.'))
    copyFileSync(base+url,out+file);return file
   })
   return {unitId:c.id,nodeId:n.id,lesson:n.title,id,sourceId:sourceQuestionId,sourceQuestionId,sourceContentFingerprint,sourcePart,type,prompt,images,options:i?undefined:q.options,answer,explanation,rubric,points,scene:[0,1,1,2][i]}
  })
  const body=JSON.stringify(rows,null,2),hash=createHash('sha256').update(body)
  for(const row of rows)for(const f of row.images)hash.update(read(out+f))
  const revision=hash.digest('hex').slice(0,16)
  write(out+'questions.js','const dailyRevision="'+revision+'";\nconst endQuestions='+body+';\n')
  const atoms=script.map((s,i)=>({id:s.scene,name:[n.title,n.steps[0],n.pitfall][i],lines:[s.scene+':1-'+s.lines.length],requires:i?{[script[i-1].scene]:true}:{}}))
  const parts=cards.get(n.id)
  function task(offset,i){
   const options=parts.slice(offset+1,offset+4)
   const at=(n.id.length+i+offset)%3
   options.splice(at,0,options.shift())
   return [parts[offset],options,at,n.textbook.conclusion+' '+n.steps[i%2]]
  }
  const daily={},rules={}
  for(const q of rows){
   const k=q.sourceId,rule={key:'focus',reason:'对照“'+n.title+'”的条件再判断。'+n.textbook.conclusion}
   daily[k]=['question','method','check']
   if(q.type==='choice')rules[k]=q.options.flatMap((_,option)=>option===q.answer?[]:[{...rule,option}])
   else{
    rules[k]=[{...rule,fallback:true}]
    if(q.type==='fill')rules[k].unshift(...q.answer.split(/[;；]/).map((ans,i)=>({...rule,blank:i+1,accept:[ans.trim()]})))
   }
  }
  save('atoms',atoms)
  save('bank',rows)
  save('lesson',{unitId:c.id,nodeId:n.id,title:n.title,source:n.source,daily})
  save('diagnosis',{revision,cards:{focus:{title:n.title,atom:'method',probe:task(0,0),practice:task(4,1)}},rules})
  execFileSync(process.execPath,[skill+'scripts/diagnosis.mjs',dir],{stdio:'inherit'})
 }
}
