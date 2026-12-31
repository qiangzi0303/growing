// 从已装配的本地课堂生成可点击的课程目录，避免手工复制旧课编号。
import {readFileSync,writeFileSync} from 'node:fs'
const load=name=>{
 const js=readFileSync('整册制作/本地课堂/七上/'+name+'.js','utf8').trim()
 return JSON.parse(js.slice(js.lastIndexOf('})(')+3,-2))
}
const catalog=load('curriculum'),chapters=load('math-data'),courses=load('english-lessons')
const cards=load('english-word-study-data')
const base='http://127.0.0.1:8817/app-design/'
const lines=['# 七年级数学与英语 · 课堂目录','','点击课名进入本地课堂。数学片尾考核与第一套日练共用题目，记录分开保存。英语每节微课有综合检测，每单元另有两套日练。','',
 '[数学章末探究与解答](七年级/数学章末探究.md) · [英语项目与复习](七年级/英语项目与复习.md)','']
for(const [term,book] of [['sevenUpper','上册'],['sevenLower','下册']]){
 for(const subject of ['math','english']){
  const math=subject==='math'
  const units=catalog[subject].filter(u=>u.term===term)
  const title=(math?'苏科版数学':'译林版英语')+'七年级'+book
  lines.push('## '+title,'','[打开本册目录]('+base+'units.html?subject='+subject+'&term='+term+')','')
  if(math){
   for(const unit of units){
    const c=chapters.find(c=>c.id===unit.id)
    lines.push('### 第 '+unit.number+' 章　'+unit.title,'','|节次|课堂|教材页|练习|','|---|---|---|---|')
    for(const n of c.nodes){
     const url=base+unit.entry+'&node='+n.id
     lines.push('|'+n.section+'|['+n.title+']('+url+')'+(n.optional?'（选学）':'')+'|'+n.pages+'|[日练]('+url+'&daily=1)|')
    }
    lines.push('')
   }
  }else{
   for(const unit of units){
    const url=base+unit.entry
    const count=cards.find(c=>c.unitId===unit.id).words.length
    lines.push('### Unit '+unit.number+'　'+unit.title,'',
     '['+count+' 张词卡]('+url+') · [句型练习]('+url+'&sentences=1) · [每日一练]('+url+'&daily=1)','')
    for(const lesson of courses[unit.id])lines.push('- ['+lesson.title+']('+url+'&lesson='+lesson.id+')')
    lines.push('')
   }
  }
 }
}
lines.push('## 材料说明','','七上数学第 2 章和英语 Unit 1 沿用已有核对资料。其余新增内容采用课程配套题，未列作江南汇原卷。英语词卡以教材情境图辅助记忆，同一场景可供多个词条使用。词条与微课示例为合成语音。','',
 '本目录供本地学习，需启动 8817 课堂服务。未收录教材原版听力、练习册逐题解析及整册真题专题。数学知识点讲解按项目约定生成，未逐片验收。')
writeFileSync('整册制作/七年级清单.md',lines.join('\n')+'\n')
console.log(chapters.length,catalog.english.length,lines.join('\n').split(']('+base).length-1,'links')
