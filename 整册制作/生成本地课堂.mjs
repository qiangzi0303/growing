// 七年级共用原本地课堂。保留“七上”资源目录，避免更改已使用的本地路径。
import {nineBooks,nineCards,audioPath as nineAudio} from './九年级/英语编课.mjs'
import {lower} from './九年级/物理.mjs'
import {physicsBanks} from './九年级/物理题.mjs'
import {chaptersFor} from './七年级/编课.mjs'
import {upperDaily} from './八年级/英语补练.mjs'
import {localPhysics} from './八年级/物理入口.mjs'
import {extras} from './八年级/补练.mjs'
import {eightBooks,eightCards,dir as eightDir} from './八年级/英语编课.mjs'
import {englishBooks} from './七年级/英语编课.mjs'
import {pairedSets,practice} from './七年级/配套题.mjs'
import {readFileSync as read,writeFileSync as write,copyFileSync as copy,mkdirSync as mkdir,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {resolve,sep} from 'node:path'
import {mathSets} from './数学日练.mjs'
import {withExam} from './数学片尾.mjs'
import {englishDaily} from './英语日练.mjs'
import * as greetings from '../英语/整册制作/译林版七上/english-7a-01/greetings.mjs'
import * as reading from '../英语/整册制作/译林版七上/english-7a-01/reading.mjs'
import {more} from '../英语/整册制作/译林版七上/english-7a-01/more.mjs'
import {moreWords} from '../英语/整册制作/译林版七上/english-7a-01/more-words.mjs'
import {topic,vocabulary} from '../英语/整册制作/译林版七上/english-7a-01/extension.mjs'
const preview=process.argv[2]==='--preview'
const app=preview||process.argv[2]==='--app'
const localMedia=preview||!app||process.argv.includes('--local-media')
const folder=preview?resolve('app/build/generated/previewCourses')+'/':app?resolve(process.argv[3])+'/':'整册制作/本地课堂/'
if(app&&!folder.startsWith(resolve('app/build/generated')+sep))throw Error('需要独立的 App 生成目录')
const assets='app/src/main/assets/web/app-design/'
const bank='试卷下载/江南汇/七上首批/复核/'
const json=file=>JSON.parse(read(file,'utf8'))
const manifest={}
function emit(name,text){
 const media=/^(seven-lessons|physics-8b|physics-9)\//.test(name)
 const path=(app?(media?'course-media/':'web/app-design/'):'七上/')+name
 if(!resolve(folder,path).startsWith(resolve(folder)+sep))throw Error('无效的课程资源路径')
 mkdir(folder+path.slice(0,path.lastIndexOf('/')),{recursive:true})
 write(folder+path,text)
 manifest[name]=path
}
function append(name,fn,data){
 emit(name,read(assets+name,'utf8')+'\n;('+fn.toString()+')('+JSON.stringify(data)+');\n')
}
function adapt(name,changes){
 let src=read(assets+name,'utf8')
 for(const [key,value] of changes){
  if(!src.includes(key))throw Error(name+' 的原始数据入口已变更：'+key)
  src=src.replaceAll(key,()=>value)
 }
 emit(name,src)
}
const catalog={math:[],english:[],physics:lower.map(({id,number,title,term,sections:outline})=>({id,number,title,term,outline,summary:outline.join(' · '),entry:'physics-course.html?chapter='+id}))}
const chapters=[],banks={},images={}
const concepts=json('数学/整册制作/苏科版七上/概念与定义.json')
const questions=json(bank+'math-7a-02.json')
for(const q of questions){
 const figures=[q.figure,...q.optionFigures||[]].filter(Boolean)
 if(figures.length)images[q.id]=figures.map((image,i)=>{
  if(!/^[\d-]+\.png$/.test(image))throw Error(q.id+' 图片名无效')
  emit('figures/'+image,read(bank+image))
  return {src:'figures/'+image,label:q.figure?'':('ABCD'[i]+'. '),alt:q.figure?q.prompt.split('【读图】')[1]:q.options[i]}
 })
}
const extra=[...chaptersFor('a'),...chaptersFor('b'),...chaptersFor('a',9),...chaptersFor('b',9)]
for(const [id,title,prepared] of [['math-7a-01','数学与我们同行'],['math-7a-02','有理数'],...extra.map(c=>[c.id,c.title,c.nodes])]){
 const number=Number(id.slice(-2)),revision=id+'-v1'
 const term=id.startsWith('math-9')?(id[6]==='b'?'nineLower':'nineUpper'):id.startsWith('math-7b-')?'sevenLower':'sevenUpper'
 const nodes=prepared||json('数学/整册制作/苏科版七上/'+id+'/课程.json')
 const outline=nodes.map(n=>n.title)
 catalog.math.push({id,number,title,term,outline,summary:outline.join(' · '),entry:'math-course.html?chapter='+id})
 const videoChapter={lessons:{},films:{}},edges=[],dailySets={}
 for(const n of nodes){
  const file='seven-lessons/'+n.id+'.html'
  videoChapter.films[n.clip]=n.title
  const concept={...(n.concept||concepts[n.id]),symbols:n.example}
  videoChapter.lessons[n.id]={section:n.section,definition:n.review,formula:concept.formula,question:n.question,concept,
   models:app?[]:[n.clip],video:{file,id:n.id,title:n.title,unitId:id,version:'20261230-1'},
   guide:{exam:{text:n.steps.join(' ')},mistake:{text:n.pitfall}}}
  for(const from of n.prerequisites??[])edges.push({from,to:n.id,strength:'hard',reason:'先掌握前置知识点的概念和表示方法。'})
  Object.assign(n,{chapter:id,sectionCode:n.section,criterion:n.rubric,practice:[]})
 }
 const items=questions.filter(q=>id==='math-7a-02'&&nodes.some(n=>n.section===q.section)).map(q=>({
  id:q.id,topic:nodes.find(n=>n.section===q.section).id,unitId:id,bankRevision:revision,
  prompt:q.prompt.split('【读图】')[0],options:q.options,answer:q.answer,explanation:q.explanation,
  source:{title:'江南汇 '+q.item+(q.adapted?' 原题改编':''),resourceId:q.item,url:q.source,questionNumber:String(q.number)+(q.number===17&&q.item==='169034'?'(1)':'')},
  type:'choice',originalType:q.originalType||'choice',reviewStatus:'verified',application:true,
  signature:createHash('sha256').update(q.prompt).digest('hex'),level:q.level==='提高'?'improved':'basic',minutes:q.level==='提高'?4:2
 }))
 for(const n of nodes){
  dailySets[n.id]=prepared?pairedSets(n,id,revision):mathSets(n,id,revision,items)
  if(prepared)items.push(...practice(n,dailySets[n.id]))
  const video=videoChapter.lessons[n.id].video
   const lesson='数学/知识点视频/'+id+'/'+n.id+'/lesson.html'
   if(!localMedia||(preview&&!existsSync(lesson))){delete videoChapter.lessons[n.id].video;continue}
   const exam=withExam(read(lesson,'utf8'),n,dailySets[n.id][0])
  video.examRevision=exam.revision
  emit(video.file,exam.html)
   if(app)video.file='../../course-media/'+video.file
 }
 banks[id]={unit:id,subject:'math',revision,variableCount:true,preserveHistory:true,nodes:nodes.map(n=>n.id),questions:items,
  dailyNodes:Object.keys(dailySets),dailySets}
 chapters.push({id,title,number,term,nodes,edges,questions:[],sections:outline,videoChapter,bankTitle:prepared?'配套题库':undefined,
  requiresSourceBank:true,variableCount:true,bankRevision:revision})
}
append('math-data.js',function add(chapters){
 const d=window.GrowingMath
 const nodes=chapters.flatMap(c=>c.nodes)
 const extra=window.GrowingTrialSourceAdapter?.apply({chapters,nodes,questions:[]})
 d.variableQuestionNodes=[...d.variableQuestionNodes||[],...nodes.map(n=>n.id)]
 if(extra)d.questions.push(...extra.questions)
 d.title='初中数学知识图谱'
 d.chapters.push(...chapters)
 d.nodes.push(...nodes)
 for(const c of chapters)d.edges.push(...c.edges)
},chapters)
Object.assign(banks,physicsBanks)
append('physics-nine.js',function add(lower){
 const chapters=window.GrowingPhysicsNine
 chapters.push(...lower)
 for(const c of chapters){c.requiresSourceBank=true;c.conceptVideo=true;c.variableCount=true;c.bankTitle='配套题库'}
},lower)
append('trial-source-bank.js',function add({banks,extras}){
 const source=window.GrowingTrialSourceBank
 const {bank,forNode,questions}=source
 const lookup=id=>Object.values(banks).find(b=>b.nodes.includes(id))
 source.bank=id=>{
  if(Object.hasOwn(banks,id))return banks[id]
  const base=bank(id),extra=extras[id]
  if(!base||!extra)return base
  const questions=[...base.questions]
  for(const [node,row] of Object.entries(extra))if(!questions.some(q=>q.application&&q.topic===node)){
   for(const q of row[0])if(q.application)questions.push({...q,bankRevision:base.revision})
  }
  return {...base,questions,dailyNodes:[...new Set([...base.dailyNodes,...Object.keys(extra)])],courseExtras:extra}
 }
 const added=new Map(Object.entries(extras).flatMap(([unit,group])=>
  Object.keys(group).filter(id=>group[id][0].some(q=>q.application)).map(id=>[id,unit])))
 source.forNode=id=>{
  const hit=added.get(id)
  return hit?source.bank(hit):lookup(id)||forNode(id)
 }
 source.questions=id=>added.has(id)?source.forNode(id).questions.filter(q=>q.application&&q.topic===id):lookup(id)?.questions.filter(q=>q.topic===id)??questions(id)
},{banks,extras})
append('math-source-figures.js',function add(images){
 const figures=window.GrowingMathSourceFigures,render=figures.render
 figures.render=q=>{
  if(!Object.hasOwn(images,q.id))return render(q)
  const div=document.createElement('div')
  for(const f of images[q.id]){
   const img=document.createElement('img')
   img.src=f.src;img.alt=f.alt
   div.append(f.label,img)
  }
  return div.innerHTML
 }
},images)

// 沿用物理课堂的三步示意图，图注与该节知识点共用同一条规律。
const figures=lower.flatMap(c=>c.nodes).map(n=>[n.id,n.flow,n.steps[0]])
adapt('physics-figures.js',[
 ['  window.GrowingPhysicsFigure=n=>{',`  for(const [id,labels,caption] of ${JSON.stringify(figures)}){
    captions[id]=caption
    drawings[id]=()=>flow(labels)
  }
  window.GrowingPhysicsFigure=n=>{`]
])
if(localMedia)append('physics-lower.js',function add(catalog){
 window.GrowingLocalPhysics={...window.GrowingLocalPhysics,...catalog}
},localPhysics(emit,[...createRequire(import.meta.url)('../'+assets+'physics-nine.js'),...lower],app,preview))

const packs=[greetings,reading,...more]
const additions=[...englishBooks(),...eightBooks(),...nineBooks()]
const id=greetings.unitId,title='This is me!',lessons=packs.map(p=>p===reading?{...p.lesson,title:'阅读：介绍新同学的外貌、性格和爱好'}:p.lesson)
catalog.english.push({id,title,number:1,term:'sevenUpper',outline:lessons.map(l=>l.title),summary:'问候与介绍 · 认识新同学 · 一般现在时 I · 元音 · 综合运用',entry:'english-course.html?unit='+id})
for(const {id,title,number,term,lessons} of additions){
 const outline=lessons.map(l=>l.title)
 catalog.english.push({id,title,number,term,outline,summary:outline.join(' · '),entry:'english-course.html?unit='+id})
}
append('curriculum.js',function add(catalog){
 for(const [subject,units] of Object.entries(catalog)){
  for(const [term,name] of [['sevenUpper','七年级上册'],['sevenLower','七年级下册'],['lower','八年级下册'],['nineUpper','九年级上册'],['nineLower','九年级下册']]){
   if(!units.some(u=>u.term===term))continue
   window.GrowingCurriculum[subject].terms[term]={name,...(subject==='physics'?{edition:'苏科版2025年第4版'}:{}),verified:true,units:units.filter(u=>u.term===term)}
  }
   const course=window.GrowingCurriculum[subject]
   const order=['sevenUpper','sevenLower','upper','lower','nineUpper','nineLower']
   course.terms=Object.fromEntries(order.filter(key=>course.terms[key]).map(key=>[key,course.terms[key]]))
 }
},catalog)
const words=[...vocabulary,...moreWords].map(v=>({...v,id:v.word,optional:false,meaning:v.pos+' '+v.meaning}))
const require=createRequire(import.meta.url)
const illustrations=['data','units-245','units-3678'].flatMap(file=>{
 const source=require('../'+assets+'english-word-study-'+file+'.js')
 return source.words||Object.values(source).flatMap(unit=>unit.words)
})
const scenes={
 greet:['cheerful','向邻居挥手打招呼。'],
 introduce:['speech','面对听众，可以先介绍自己。'],
 'each other':['throw','两个孩子互相传球。'],
 'go by':['conversation','交谈时，可以告诉对方自己平时用什么名字。'],
 glad:['humour','和朋友们见面，大家都很高兴。'],
 same:['repeat','孩子和大人做着相同的拍手动作。'],
 hobby:['talent','画画可以成为一项爱好。']
}
const cards=words.map(w=>{
 if(w.artKey?.endsWith('.webp')){
  const art='word-study-scenes/seven-'+w.artKey
  emit(art,read('英语/整册制作/译林版七上/english-7a-01/art/'+w.artKey))
  return {...w,art,artSource:'本地绘制',scene:w.caption}
 }
 const [key,scene]=scenes[w.word]||[w.artKey,w.caption]
 const {art,artSource}=illustrations.find(c=>c.word===key)
 return {...w,art,artSource,scene}
})
const pics=json('整册制作/七年级/插图.json')
const examples=new Map()
for(const chunk of read('整册制作/七年级/补充例句.txt','utf8').trim().split(/^#/m).filter(Boolean)){
 const [id,...lines]=chunk.trim().split(/\r?\n/)
 for(const line of lines){
  const [names,en,zh]=line.split('|')
  for(const key of names.split(';'))examples.set('english-'+id+':'+key,{en,zh})
 }
}
const unitCards=additions.map(u=>{
 if(u.id.startsWith('english-9'))return nineCards(u,emit)
 if(u.term==='lower')return eightCards(u,emit)
 const sentences=u.topics.flatMap(t=>t.sentences)
 return {unitId:u.id,words:u.words.map(w=>{
  const pic=pics[u.id][w.word]
  const art='word-study-scenes/g7-'+pic.file
  if(!manifest[art])emit(art,read('整册制作/七年级/art/'+pic.file))
  const example=examples.get(u.id+':'+w.word)||sentences.find(s=>(' '+s.en.toLowerCase().replace(/[.,?!]/g,' ')+' ').includes(' '+w.word.toLowerCase().replace(/[.]/g,' ').trim()+' '))
  if(!example?.en||!example.zh)throw Error('缺少双语例句 '+u.id+' '+w.word)
  return {...w,art,artSource:'译林版英语',scene:'Unit '+u.number+' · 教材第 '+pic.page+' 页情境插图',example:example?.en,translation:example?.zh}
 })}
})
append('english-vocabulary.js',function add({id,words,daily,others,upper}){
 window.GrowingSevenDaily=Object.fromEntries(upper.map(d=>[d.unitId,d]))
 for(const u of [{id,words,daily},...others]){
  window.GrowingEnglishVocabulary[u.id]=u.words
  window.GrowingSevenDaily[u.id]=u.daily
 }
},{id,words,upper:upperDaily(),daily:englishDaily(id,title,words),others:additions.map(({id,words,daily})=>({id,words,daily}))})
append('english-lessons.js',function add(units){
 Object.assign(window.GrowingEnglishLessons,units)
},Object.fromEntries([[id,lessons],...additions.map(u=>[u.id,u.lessons])]))
const audioDir='英语/整册制作/译林版七上/english-7a-01/audio/'
const audio=json(audioDir+'index.json')
for(const key of [...words.map(w=>w.word),...lessons.map(l=>l.example.split('（')[0])]){
 const entry=audio[key]
 if(!entry||!/^english-audio\/[a-f0-9]{24}\.mp3$/.test(entry.file))throw Error('缺少七上朗读 '+key)
 const mp3=read(audioDir+entry.file.slice('english-audio/'.length))
 if(createHash('sha256').update(mp3).digest('hex')!==entry.audioSha256)throw Error('朗读文件与索引不符 '+key)
 emit(entry.file,mp3)
}
for(const audioPath of ['整册制作/七年级/audio/',eightDir+'audio/',nineAudio])for(const name of ['words','examples']){
 for(const [key,entry] of Object.entries(json(audioPath+name+'.json'))){
  if(Object.hasOwn(audio,key))continue
  if(!/^english-audio\/[a-f0-9]{24}\.mp3$/.test(entry.file))throw Error(key)
  const mp3=read(audioPath+entry.file.split('/')[1])
  if(createHash('sha256').update(mp3).digest('hex')!==entry.audioSha256)throw Error('音频校验失败 '+key)
  audio[key]={...entry,duration:mp3.length/6000}
  emit(entry.file,mp3)
 }
}
append('english-audio.js',function add(clips){
 window.GrowingEnglishAudio={...clips,...window.GrowingEnglishAudio}
},audio)
append('english-word-study-data.js',function add(units){
 const cards=window.GrowingEnglishWordStudyData
 for(const unit of units)cards.units={...cards.units,[unit.unitId]:unit}
},[{unitId:id,words:cards},...unitCards])
append('english-sentence-data.js',function add(units){
 for(const unit of units)window.SentenceDemo.units[unit.id]=unit
},[{id,title,number:1,topics:[topic,reading.topic,...more.map(m=>m.topic)]},...additions.map(({id,title,number,topics})=>({id,title,number,topics}))])
append('grammar-scenes/course-registry.js',function add(units){
 const registry=window.GrowingEnglishPointCourses
 for(const {id,data,fills} of units){
  registry.assets[id]=[]
  registry.define(id,data)
  registry.mix(id,fills)
 }
},[{id,data:{lessons:Object.assign({},...packs.map(p=>p.data.lessons))},fills:Object.assign({},...packs.map(p=>p.fills))},...additions.map(({id,data,fills})=>({id,data,fills}))])
const demos=Object.fromEntries(packs.flatMap(m=>Object.entries(m.demos).map(([p,d])=>[m.lesson.id+'.'+p,d])))
adapt('grammar-scenes/point-demo-data.js',[
 ['const units={','const units={'+JSON.stringify(Object.fromEntries([[id,demos],...additions.map(u=>[u.id,u.demos])])).slice(1,-1)+','],
 ['const get=(unit,lesson,point)=>',"const get=(unit,lesson,point)=>units[unit]?units[unit][lesson+'.'+point]:"],
 ['const data=/^english-8a-0[1-8]$/.test(unit)&&units[Number(unit.slice(-2))];',"const data=units[unit]||(/^english-8a-0[1-8]$/.test(unit)&&units[Number(unit.slice(-2))]);"]
])
// 只在本地运行的副本增加已登记的完整 ID。保留八上按数字单元查找的兼容逻辑。
for(const file of ['english-sentence-progress','english-pomodoro','english-pomodoro-plan','english-pomodoro-catalog']){
 adapt(file+'.js',[['/^english-8a-0[1-8]$/','/^english-(?:[78][ab]-0[1-8]|9a-0[1-8]|9b-0[1-4])$/']])
}
adapt('student-english-course.js',[
 ['window.GrowingVantHome?.englishDailyUnits?.[id]?{storage','(window.GrowingSevenDaily?.[id]||window.GrowingVantHome?.englishDailyUnits?.[id])?{dailyData:window.GrowingSevenDaily?.[id],storage'],
 ['units=window.GrowingCurriculum.english.terms.upper.units',"units=window.GrowingCurriculum.english.terms[params.get('unit')?.startsWith('english-9a-')?'nineUpper':params.get('unit')?.startsWith('english-9b-')?'nineLower':params.get('unit')?.startsWith('english-7a-')?'sevenUpper':params.get('unit')?.startsWith('english-7b-')?'sevenLower':params.get('unit')?.startsWith('english-8b-')?'lower':'upper'].units"],
 ['[unit?.number]','[unit?.id?.startsWith("english-8a-")?unit.number:unit?.id]'],
 ["if(linkedLesson){lesson=linkedLesson;m.view='lesson';}",`if(linkedLesson){
   lesson=linkedLesson;m.view='lesson';
   const pointId=params.get('point');
   if(!id.startsWith('english-8a-')&&pointId&&pointPractice()?.point(lesson.id,pointId)){
     m.pointTarget={lessonId:lesson.id,pointId,requestId:++targetRequest};
   }
  }`]
])
const englishKeys=[
 ['GrowingEnglishVocabulary[unit.number]','GrowingEnglishVocabulary[unit.id?.startsWith("english-8a-")?unit.number:unit.id]'],
 ['GrowingEnglishLessons[unit.number]','GrowingEnglishLessons[unit.id?.startsWith("english-8a-")?unit.number:unit.id]']
]
adapt('student-summary-model.js',englishKeys)
adapt('student-catalog-model.js',[
 ...englishKeys,
 ["footnote:graph?", "footnote:(term?.startsWith('seven')||term?.startsWith('nine'))?'':graph?"]
])
for(const file of ['index.html','student-pages.js'])adapt(file,[
 ['苏科版 · 八年级上下册','苏科版 · 七至九年级'],
 ['译林版 · 八年级上下册','译林版 · 七至九年级'],
 [file==='index.html'?'苏科版 · 八年级上册':'苏科版 · 八上、八下、九上','苏科版 · 八至九年级']
])
if(preview)write(folder+'routes.json',JSON.stringify(Object.values(manifest)))
if(!app){
 write(folder+'课堂资源.json',JSON.stringify(manifest,null,2))
 copy('整册制作/index.html',folder+'index.html')
}
console.log('本地课堂新增及扩展',chapters.length,'章',chapters.flatMap(c=>c.nodes).length,'节数学课',catalog.english.flatMap(u=>u.outline).length,'节英语课')
