// 先运行 node 整册制作/生成本地课堂.mjs
import {chaptersFor} from '../七年级/编课.mjs'
import {lower} from './物理.mjs'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const a=k=>createRequire(import.meta.url)('../../app/src/main/assets/web/app-design/'+k+'.js')
const web='app/src/main/assets/web/app-design/',local='整册制作/本地课堂/七上/'
const win={};win.window=win
for(const k of ['curriculum','english-vocabulary','english-lessons','english-unit3-data']){
 const f=(k==='english-unit3-data'?web:local)+k+'.js'
 runInNewContext(readFileSync(f,'utf8'),win)
}
const home='http://127.0.0.1:8817/app-design/'
const lines=['# 九年级课堂目录','','[复习与跨单元项目](九年级/复习与项目.md) · [制作记录](进度.md)','',
 '在本机 8817 课堂使用。点击知识点进入讲解，点击日练进入本轮四题。九年级数学和物理片尾考核与该点首轮日练同题。英语句型练习与阅读语法沿用原课堂。','']
const chapters=[...chaptersFor('a',9),...chaptersFor('b',9),...a('physics-nine'),...lower]
for(const [subject,label] of [['math','苏科数学'],['english','译林英语'],['physics','苏科物理']]){
 for(const [term,volume] of [['nineUpper','九上'],['nineLower','九下']]){
  const units=win.GrowingCurriculum[subject].terms[term].units
  lines.push('## ['+label+' · '+volume+']('+home+'units.html?subject='+subject+'&term='+term+')','')
  for(const u of units){
   const url=home+u.entry
   if(subject==='english'){
    const key=u.id
    const words=win.GrowingEnglishVocabulary[key],lessons=win.GrowingEnglishLessons[key]
    lines.push('### Unit '+u.number+'　'+u.title,'','['+words.length+' 张词卡]('+url+') · [句子闯关]('+url+'&sentences=1) · [每日一练]('+url+'&daily=1)','')
    for(const l of lessons)lines.push('- ['+l.title+']('+url+'&lesson='+l.id+')'+'　教材第 '+l.pages+' 页')
   }else{
    const c=chapters.find(c=>c.id===u.id)
    lines.push('### 第 '+Number(c.id.slice(-2))+' 章　'+c.title,'','|节次|课堂|练习|','|---|---|---|')
    for(const n of c.nodes){
     const entry=url+'&node='+n.id
     lines.push('|'+(n.sectionCode||n.section)+'|['+n.title+']('+entry+')|[日练]('+entry+'&daily=1)|')
    }
   }
   lines.push('')
  }
 }
}
writeFileSync('整册制作/九年级清单.md',lines.join('\n').trimEnd()+'\n')
