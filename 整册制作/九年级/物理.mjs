import {readFileSync} from 'node:fs'
const lines=f=>readFileSync('整册制作/九年级/'+f+'.txt','utf8').trim().split(/\r?\n/)
const texts=lines('物理讲稿')
export const lower=[]
for(const [i,line] of lines('物理目录').entries()){
 const [sectionCode,id,title]=line.split(' '),[number,index]=sectionCode.split('.').map(Number)
 const chapter='physics-9b-'+number
 const info=JSON.parse(readFileSync('物理/整册制作/苏科版九下/'+chapter+'.json','utf8'))
 const o=info.outline[index-1],section=sectionCode+' '+o.section
 if(index===1)lower.push({id:chapter,number,title:info.title,term:'nineLower',sections:[],nodes:[],edges:[],questions:[],requiresSourceBank:true,conceptVideo:true})
 const c=lower.at(-1)
 c.sections.push(section)
 const [a,b,d,e,pitfall,recall,flow]=texts[i].split('|')
 const source='苏科版《物理》九年级下册 2025年第4版，第'+o.bookPage+'页，'+section+'。原创教学补充'
 const textbook={conclusion:a,source,concepts:[['观察',b],['规律',d]],examPoints:[['应用',e]],mistakes:[['辨析',pitfall]],observe:recall}
 c.nodes.push({chapter,id,title,sectionCode,section,source,page:o.bookPage,pages:String(o.bookPage),review:[a,b,d,e,pitfall].join('\n'),steps:[d,e],criterion:[a,d,e,pitfall].join(''),recall,pitfall,figure:id,flow:flow.split('/'),practice:[],textbook,reviewStatus:'待教师审核'})
}
