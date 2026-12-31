import {readFileSync} from 'node:fs'
import {makePoint,topic,assessment,day,key,clean,gap} from '../七年级/英语编课.mjs'
export const dir='英语/整册制作/译林版九年级/'
const read=f=>readFileSync(dir+f,'utf8').trim()
const groups=f=>read(f).split(/^#/m).slice(1).map(s=>s.trim().split(/\r?\n/))
const rows=f=>read(f).split(/\r?\n/).map(l=>l.split('|'))
export const audioPath=dir+'audio/'
const dictionary=JSON.parse(read('words.json'))
const translations=read('释义.txt').split(/\r?\n/).map(s=>s.trim().split(/\s+/))
const passages=rows('阅读.txt').map(([who,place,...rest],i)=>[who,place,['Monday morning','Tuesday afternoon','Wednesday evening','Thursday morning','Friday afternoon','Saturday morning','Sunday afternoon'][i%7],...rest])
export function nineBooks(){
 const dialogues=rows('情境.txt')
 return [...groups('课程.txt'),...groups('课程下.txt')].map(([heading,...lines],index)=>{
  const lower=index>=8,number=index%8+1,id='english-9'+(lower?'b':'a')+'-0'+number,title=heading.trim()
  const rows=lines.map(l=>l.split('|')),pairs=dialogues.slice(index*8,index*8+8).flat()
  if(rows.length!==4||pairs.length!==64||translations[index].length!==dictionary[id].length)throw Error(id)
  const words=dictionary[id].map((w,k)=>({ipa:'',pos:'',...w,id:w.word,wordId:id+'-'+w.word,meaning:translations[index][k]}))
  const pool=words.filter(w=>/^[A-Za-z]+$/.test(w.word))
  const start=[6,20,34,48,64,78,92,106,6,20,36,50][index]
  const unit={id,title,number,index,term:lower?'nineLower':'nineUpper',words,rows,lessons:[],topics:[],data:{lessons:{}},fills:{},demos:{},start}
  rows.forEach((row,j)=>{
   const lid=['welcome','reading','grammar','integration'][j],tab=['导入','阅读','语法','综合运用'][j]
   const p=makePoint(row,j,pool.slice(j*5,j*5+5))
   const [a,b]=[[0,1],[2,5],[6,8],[9,13]][j]
   const questions=[assessment(row[4]+' '+gap(row[3]),key(row[3]),row[7],row[1],0),assessment('选出符合句意的表达。'+row[6],clean(row[5]),p.sentence,row[2],1)]
   unit.lessons.push({id:lid,title:tab+' · '+p.title,pages:(start+a)+'–'+(start+b),points:[p.rule],example:p.sentence,questions,
    recall:{prompt:'结合例句解释“'+p.title+'”，再说明一个容易出错的地方。',criteria:[p.rule,p.sentence,p.pitfall]},
    oralDimensions:[['概念',25],['原理',20],['边界',20],['易混',15],['应用',20]]})
   unit.data.lessons[lid]={tab,points:[p]}
   unit.demos[lid+'.focus']=p.demo
   unit.fills[lid+'.focus']=p.fills.join('\n')
   unit.topics.push(topic(id,lid,p,row,[0,8].map(k=>pairs.slice(j*16+k,j*16+k+8).join('|'))))
  })
  unit.daily=day(unit,index,passages)
  return unit
 })
}
const forms={
 'keep ... in order':'keep books in order','neither ... nor ...':'neither the chief','either ... or ...':'either take',
 'connect to/with':'connect this village to','think twice (about sth)':'think twice','divide ... into ...':'divide the speech into',
 'agree with sb':'agree with you','have difficulty (in) doing sth':'have difficulty making','drive sb mad':'drive me mad',
 'be worth doing sth':'is worth watching','be strict with sb':'are strict with me','don’t mention it':"don't mention it",
 'be of sb’s age':'of my age','on one’s mind':'on your mind','a great deal (of)':'a great deal of','try out for sth':'try out for',
 'change one’s mind':'change your mind','succeed in doing sth':'succeed in winning','die of/from':'die of',
 'in fear of one’s life':'in fear of her life','to one’s surprise':'to my surprise','be known/famous for':'is famous for',
 'so ... that':'so exciting that','such ... that':'such a romantic tale that','catch one’s attention':'catch my attention',
 'mistake ... for ...':'mistake this stuntman for','fall in love with sb':'fall in love with a musician',
 'guard against sth':'guard against theft','get along/on with':'get along with','cut ... short':'cut the mission short',
 'put through':'put you through','be satisfied with':'not satisfied with','(all) over again':'all over again',
 'at a/the speed of':'at a speed of','compare to/with':'compare life on earth with'
}
const extra=rows('例句.txt').map(([en,zh])=>({en,zh}))
export function nineCards(u,emit){
 const art='word-study-scenes/g9-'+u.index+'.webp'
 emit(art,readFileSync(dir+u.index+'.webp'))
 const offsets=[0,20,35,54,73,88,101,119,140,157,173,186,extra.length]
 const sentences=[...extra.slice(offsets[u.index],offsets[u.index+1]),...u.topics.flatMap(t=>t.sentences)]
 return {unitId:u.id,words:u.words.map(w=>{
  const needle=' '+(forms[w.word]||w.word).toLowerCase()+' '
  const eg=sentences.find(s=>(' '+s.en.toLowerCase().replace(/[.,?!:]/g,' ')+' ').includes(needle))
  if(!eg)throw Error(u.id+' '+w.word)
  return {...w,art,artSource:'译林版英语九'+(u.index<8?'上':'下'),scene:'Unit '+u.number+' · 教材第 '+u.start+' 页单元情境',example:eg.en,translation:eg.zh}
 })}
}
