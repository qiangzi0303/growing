import {readFileSync,writeFileSync} from 'node:fs'
const dir='整册制作/七年级/'
export function chaptersFor(term,grade=7){
 const prefix=grade===9?'整册制作/九年级/':dir
 const book=term==='a'?'上':'下',chapters=[]
 let c,n
 for(const line of readFileSync(prefix+'数学'+book+'.txt','utf8').trim().split(/\r?\n/)){
  if(!line)continue
  if(line[0]==='#'){
   const number=Number(line.slice(1).split(' ')[0])
   c={number,id:'math-'+grade+term+'-'+String(number).padStart(2,'0'),title:line.slice(line.indexOf(' ')+1),nodes:[]}
   chapters.push(c);continue
  }
  const a=line.split('|')
  if(a.length===5){
   const [title,page,review,formula,pitfall]=a
   const index=c.nodes.length+1,section=c.number+'.'+index,id='m'+grade+term+'-'+c.number+'-'+index
   n={section,title,id,clip:id,pages:+page,pdfPages:+page+(grade===9?5:7),prerequisites:c.nodes.slice(-1).map(p=>p.id),review,pitfall,
    concept:{definitions:[[title,review]],formula,condition:pitfall},cases:[],optional:grade===9?section==='1.3':section==='10.4'}
   c.nodes.push(n)
  }else{
   const [prompt,method,answer,choice,fill,basic]=a
   if(!basic||choice.split('~').length!==4||!fill.includes('___')||!basic.includes('~'))throw Error(line)
   n.cases.push({prompt,method,answer,choice,fill,basic})
  }
 }
 for(const {nodes} of chapters)for(const n of nodes){
  if(n.cases.length!==2)throw Error(n.id)
  const [a,b]=n.cases
  const rule=n.concept.formula
  n.question=a.prompt;n.steps=[n.review,a.method,b.method];n.example=a.prompt+' '+a.method+' '+a.answer
  n.extra=b.prompt;n.recall=b.prompt+' 请把理由和检验方法一起说出来。';n.rubric=b.method+' '+b.answer
  n.oral=[[n.review,rule],[a.prompt,a.method],[n.pitfall,b.prompt],[a.basic.split('~')[0],b.basic.split('~')[0]],[a.answer,b.answer]]
  n.beats=[['提出问题',a.prompt,n.title],['观察条件',n.review,rule],['推导',a.method,a.answer],['辨析',n.pitfall,'检查条件'],['迁移','请暂停想一想。'+b.prompt,'试一试'],['解题',b.method,b.answer],['检验',b.basic.split('~')[0]+'。'+b.basic.split('~')[1],rule]]
 }
 return chapters
}
if(process.argv[2]&&['a','b'].includes(process.argv[2])){
 const term=process.argv[2],nine=process.argv.includes('--9'),nodes=chaptersFor(term,nine?9:7).flatMap(c=>c.nodes)
 writeFileSync((nine?'整册制作/九年级/':dir)+'math'+term+'.json',JSON.stringify(nodes,null,1))
 console.log(term,nodes.length)
}
