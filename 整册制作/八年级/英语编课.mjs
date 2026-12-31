import {readFileSync} from 'node:fs'
import {makePoint,topic,assessment,day,key,clean,gap} from '../七年级/英语编课.mjs'
export const dir='英语/整册制作/译林版八下/'
const read=f=>readFileSync(dir+f,'utf8').trim()
const groups=f=>read(f).split(/^#/m).slice(1).map(s=>s.trim().split(/\r?\n/))
const rows=f=>read(f).split(/\r?\n/).map(l=>l.split('|'))
const dictionary=JSON.parse(read('words.json')),passages=rows('阅读.txt'),dialogue=groups('情境.txt')
const forms={"make one's way (to)":'make our way to','be second to none':'is second to none','sign up (for sth)':'sign up for','be tired out':'was tired out','have difficulty (in) doing sth':'have difficulty understanding','when it comes to (doing) sth':'when it comes to praise','get used to sth':'get used to the custom','run into sb or sth':'run into someone',"in one's way":'in your way',"keep one's word":'keep my word','be about to do sth':'was about to join','remind sb to do sth':'remind you to do','in addition (to)':'in addition to','miss out (on)':'miss out on','separate ... into':'separate waste into'}
const extra=[
 ['Here is a tip: wash the pear before eating it.','给你一个小建议，吃梨之前先洗一洗。'],
 ['It is impolite to cause trouble for others.','给别人添麻烦是不礼貌的。'],
 ['Some families greet each other with a hug or a kiss.','有的家庭见面时会相互拥抱或亲吻。'],
 ['The soup is tasty, but do not rush.','这汤很鲜美，可别喝得太急。'],
 ['Do not interrupt unless it is urgent.','除非有急事，否则不要打断别人。'],
 ['The security guard stood by the gate.','保安站在门旁。'],
 ['Please excuse my late reply.','请原谅我回复得晚。']
].map(([en,zh])=>({en,zh}))
export function eightBooks(){
 return groups('微课.txt').map(([heading,...lines],index)=>{
  const number=index+1,id='english-8b-0'+number,title=heading.slice(2)
  const [n,...pairs]=dialogue[index],rows=lines.map(l=>l.split('|'))
  if(+n!==number||rows.length!==4||pairs.length!==32||!heading.startsWith(n+' '))throw Error(id)
  const words=dictionary[id].map(w=>({...w,id:w.word,wordId:id+'-'+w.word,ipa:w.phonetic?'/'+w.phonetic+'/':'',pos:w.meaning.match(/^[a-z.,& ]+\./i)?.[0]||''}))
  const pool=words.filter(w=>!w.optional&&/^[A-Za-z]+$/.test(w.word))
  const start=[6,20,34,48,64,78,92,106][index]
  const unit={id,title,number,term:'lower',words,rows,lessons:[],topics:[],data:{lessons:{}},fills:{},demos:{},start}
  rows.forEach((row,j)=>{
   const lid=['welcome','reading','grammar','integration'][j],tab=['导入','阅读','语法','综合运用'][j]
   const p=makePoint(row,j,pool.slice(j*5,j*5+5))
   const [a,b]=[[0,1],[2,5],[6,8],[9,12]][j]
   const questions=[assessment(row[4]+' '+gap(row[3]),key(row[3]),row[7],row[1],0),assessment('选出符合句意的表达。'+row[6],clean(row[5]),p.sentence,row[2],1)]
   unit.lessons.push({id:lid,title:tab+' · '+p.title,pages:(start+a)+'–'+(start+b),points:[p.rule],example:p.sentence,questions,
    recall:{prompt:'结合例句解释“'+p.title+'”，再说明一个容易出错的地方。',criteria:[p.rule,p.sentence,p.pitfall]},
    oralDimensions:[['概念',25],['原理',20],['边界',20],['易混',15],['应用',20]]})
   unit.data.lessons[lid]={tab,points:[p]}
   unit.demos[lid+'.focus']=p.demo
   unit.fills[lid+'.focus']=p.fills.join('\n')
   unit.topics.push(topic(id,lid,p,row,[0,4].map(k=>pairs.slice(j*8+k,j*8+k+4).join('|'))))
  })
  unit.daily=day(unit,index,passages)
  return unit
 })
}
export function eightCards(u,emit){
 const art='word-study-scenes/g8b-'+u.start+'.webp'
 emit(art,readFileSync(dir+u.start+'.webp'))
 const sentences=[...u.topics.flatMap(t=>t.sentences),...extra]
 return {unitId:u.id,words:u.words.map(w=>{
  const needle=' '+(forms[w.word]||w.word).toLowerCase()+' '
  const eg=sentences.find(s=>(' '+s.en.toLowerCase().replace(/[.,?!:]/g,' ')+' ').includes(needle))
  if(!eg)throw Error(u.id+' '+w.word)
  return {...w,art,artSource:'译林版英语八下',scene:'Unit '+u.number+' · 教材第 '+u.start+' 页单元情境',example:eg.en,translation:eg.zh}
 })}
}
