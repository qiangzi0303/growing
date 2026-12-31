import {readFileSync} from 'node:fs'
const read=file=>readFileSync('整册制作/七年级/'+file,'utf8')
const dictionary=JSON.parse(read('words.json'))
const defaultPassages=read('阅读练习.txt').trim().split(/\r?\n/).slice(1).map(line=>line.split('|'))
const ids=['welcome','reading','grammar','pronunciation','integration']
const tabs=['导入','阅读','语法','语音','综合运用']
const clean=x=>x.replace(/[\[\]]/g,'')
const key=x=>x.match(/\[(.+?)\]/)[1]
const gap=x=>x.replace(/\[.+?\]/,'___')
const two=n=>String(n).padStart(2,'0')
function assessment(prompt,answer,wrong,explanation,i){
 return {prompt,answer,options:i?[wrong,answer]:[answer,wrong],explanation,explain:explanation}
}
function makePoint(row,j,words){
 const [title,rule,pitfall,before,translation,after,afterZh,wrong]=row
 const a=key(before),b=key(after),sentence=clean(before),contrast=clean(after)
 const explain=rule+' '+pitfall
 const rows=[],fills=[]
 function ask(prompt,answer,other,why){
  if(answer===other)throw Error(title+answer)
  rows.push([prompt,answer+'|'+other,why])
 }
 ask(translation+' '+gap(before),a,wrong,rule)
 ask('哪句符合“'+afterZh+'”？',contrast,sentence,pitfall)
 const [w,x,y,z,k]=words
 ask('选出本单元中表示“'+w.meaning+'”的词。',w.word,x.word,w.word+' 表示“'+w.meaning+'”。')
 ask('在本单元中，'+y.word+' 表示什么？',y.meaning,z.meaning,y.word+' 表示“'+y.meaning+'”。')
 ask('对照例句，哪一项保留了“'+translation+'”的原意？',sentence,contrast,explain)
 function blank(prompt,answer,why){
  fills.push([prompt,answer,why].join('|'))
  ask(prompt,answer,answer===wrong?'—':wrong,why)
 }
 blank('按本课例句补全。'+afterZh+' '+gap(after),b,pitfall)
 blank('根据词义写出所学词条。'+x.meaning+' ___',x.word,x.word+' · '+x.meaning)
 blank('按提示完成拼写。'+z.meaning+'（首字母 '+z.word[0]+'）___',z.word,z.word+' · '+z.meaning)
 const first=sentence.match(/[A-Za-z]+(?:'[a-z]+)?/)[0]
 blank('补齐句首单词。'+translation+' '+sentence.replace(first,'___'),first,rule)
 blank('补全本单元词条。'+k.meaning+'（'+k.word.length+' 个字母）___',k.word,k.word+' · '+k.meaning)
 const oral=[['用中文说明这一课的核心规律。',rule],['请说出第一句例句。',sentence],['用第二句举例。',contrast],['第二句是什么意思？',afterZh],
 ['第一句的关键表达是什么？',a],['第二句应留意哪一部分？',b],['初学者在哪一步容易出错？',pitfall],['如何订正第一句中的干扰项 '+wrong+'？',a],['把这句话译成英文。'+translation,sentence],['解释 '+w.word+' 的词义。',w.meaning]]
 const animation={kind:'compare',actors:['Amy','Simon'],labels:['读例句','找关键词','换个语境']}
 const demo=j===1?{type:'evidence',prompt:title,conclusion:rule,lines:[{text:sentence,translation,reason:rule,relevant:true},{text:contrast,translation:afterZh,reason:pitfall,relevant:true}]}:
 {type:'sentence',before,beforeZh:translation,after,afterZh,note:explain}
 return {id:'focus',title,rule,pitfall,explain,sentence,translation,animation,rows,fills,demo,oral}
}
function topic(unitId,id,p,row,dialogs){
 const pairs=[[p.sentence,p.translation],[clean(row[5]),row[6]]]
 for(const line of dialogs){
  const parts=line.split('|')
  if(parts.length!==8)throw Error(line)
  for(let j=0;j<8;j+=2)pairs.push(parts.slice(j,j+2))
 }
 const sentences=pairs.map(([en,zh],i)=>{
  const parts=en.split(' '),cut=Math.ceil(parts.length/2)
  const label=i<2?p.title:'情境对话 '+(i<6?'一':'二')
  const hint=i<2?p.rule:i%2?'根据上句作答，留意人称与时态。':'先确定说话意图，再调整语序。'
  const chunks=[parts.slice(0,cut).join(' '),parts.slice(cut).join(' ')].filter(Boolean)
  return {id:unitId+'-'+id+'-s'+two(i+1),title:label,zh,en,chunks,
   groups:chunks.map((s,j)=>[j?'后半句':'前半句',s]),hint,explanation:i<2?p.pitfall:(i%2?'回应上句：':'下一句：')+pairs[i^1][0],level:i<6?'基础':i<8?'提高':i===8?'难题':'综合应用'}
 })
 return {id,title:p.title,explanation:p.rule,sentences}
}
function day(unit,offset,passages=defaultPassages){
 const {id:unitId,title,words,rows}=unit
 const revision=unitId+'-course-v1'
 const pool=words.filter(w=>!w.optional&&/^[A-Za-z]+$/.test(w.word))
 const used=new Set()
 const sets=[0,1].slice(0,unit.roundCount??2).map(r=>{
  const setId=revision+'-'+r
  const at=2*offset+r
  const [who,where,when,why,detail,extra,extraZh]=passages[at]
  const passage=who+' is at '+where+' on '+when+'. The main reason for this visit is to '+why+'. '+detail
  const selections=rows.map(row=>[row[3+2*r],row[4+2*r],row[1]])
  const grammar=[selections[2],selections[0],selections[rows.length===4?1:4],[extra,extraZh,rows[2][2]]].map(([s,zh,why])=>[zh+' '+gap(s),key(s),why])
  const expression=[1,3].map(i=>rows.length===4?unit.topics[i].sentences[3+4*r]:{zh:selections[i][1],en:clean(selections[i][0])}).map(({zh,en})=>[zh,en,'表达原意 0.5 分，语法和拼写正确 0.5 分，等义表达可得分。'])
  const reading=['Who is the passage mainly about?', 'Where is '+who+'?', 'When does '+who+' go there?', 'What does '+who+' want to do?'].map((prompt,j)=>{
   const options=[passages[at][j]]
   for(let step=1;options.length<4;step++){
    const value=passages[(at+step)%passages.length][j]
    if(!options.includes(value))options.push(value)
   }
   const slot=(at+3*j)%4
   options.splice(slot,0,options.shift())
   return [prompt,'ABCD'[slot],['人物','地点','时间','目的'][j]+'可由文中的 '+options[slot]+' 确定。',options]
  })
  const shown=(passage+' '+JSON.stringify([grammar,expression,reading])).toLowerCase().split(/[^a-z]+/)
  const dictation=pool.filter(w=>!used.has(w.word)&&!shown.includes(w.word.toLowerCase())).slice(0,10).map(w=>{
   used.add(w.word);return [w.meaning+' ___',w.word,w.meaning]
  })
  if(dictation.length!==10)throw Error(unitId+' 词表不足')
  return [dictation,grammar,expression,reading].map((block,k)=>{
   const kind=['words','grammar','expression','reading'][k],id=setId+'-'+kind
   const items=block.map(([prompt,answer,explanation,options],j)=>({
    id:id+'-'+j,unitId,sourceId:k?unitId+'-课程配套':unitId+'-教材词表',sourceQuestionId:k?id+'-'+j:unitId+'-'+answer,
    kind:['exact','exact','text','choice'][k],prompt,answer,accepted:[answer],explanation,options,points:[.2,.5,1,1][k],
    rubric:k===2?explanation:'答案正确得满分，否则 0 分。'
   }))
   return {id,setId,kind,unitId,type:'fill',bankRevision:revision,points:[2,2,2,4][k],items,
    title:['单词默写','词汇与语法填空','基础表达','阅读理解'][k],prompt:items.map(i=>i.prompt).join('\n'),passage:k===3?passage:undefined}
  })
 })
 return {unitId,title:'Unit '+unit.number+' '+title,revision,sets}
}
export {makePoint,topic,assessment,day,key,clean,gap}
export function englishBooks(){
 const units=[]
 for(const t of ['a','b']){
  const dialogues=read('情境'+(t==='a'?'上':'下')+'.txt').trim().split(/^#/m).filter(Boolean).map(x=>x.trim().split(/\r?\n/))
  for(const chunk of read('英语'+(t==='a'?'上':'下')+'.txt').trim().split(/^#/m).filter(Boolean)){
   const [heading,...lines]=chunk.trim().split(/\r?\n/)
   const number=Number(heading[0]),title=heading.slice(2),id='english-7'+t+'-'+two(number)
   const start=[6,18,30,42,56,68,80,92][number-1]
   const rows=lines.map(line=>line.split('|'))
   const dialogs=dialogues.find(v=>v[0]===String(number))?.slice(1)
   if(dialogs?.length!==10)throw Error(id+' 对话数量')
   const words=dictionary[id].map(w=>({...w,id:w.word,wordId:id+'-'+w.word,ipa:w.phonetic?'/'+w.phonetic+'/':'',pos:w.meaning.match(/^[a-z.,& ]+\./i)?.[0]||''}))
   const pool=words.filter(w=>!w.optional&&/^[A-Za-z]+$/.test(w.word))
   const unit={id,title,number,term:t==='a'?'sevenUpper':'sevenLower',words,rows,lessons:[],topics:[],data:{lessons:{}},fills:{},demos:{}}
   if(rows.length!==5)throw Error(id)
   rows.forEach((row,j)=>{
    const chosen=pool.slice(j*5,j*5+5)
    const p=makePoint(row,j,chosen),lid=ids[j]
    const pages=[start+'–'+(start+1),(start+2)+'–'+(start+4),(start+5)+'–'+(start+6),String(start+7),(start+8)+'–'+(start+10)][j]
    const qs=[assessment(row[4]+' '+gap(row[3]),key(row[3]),row[7],row[1],0),assessment('选出符合句意的表达。'+row[6],clean(row[5]),p.sentence,row[2],1)]
    unit.lessons.push({id:lid,title:tabs[j]+' · '+p.title,pages,points:[p.rule],example:p.sentence,questions:qs,
     recall:{prompt:'请结合例句解释“'+p.title+'”，再说明一个容易出错的地方。',criteria:[p.rule,p.sentence,p.pitfall]},
     oralDimensions:[['概念',25],['原理',20],['边界',20],['易混',15],['应用',20]]})
    unit.data.lessons[lid]={tab:tabs[j],points:[p]}
    unit.demos[lid+'.focus']=p.demo
    unit.fills[lid+'.focus']=p.fills.join('\n')
    unit.topics.push(topic(id,lid,p,row,dialogs.slice(j*2,j*2+2)))
   })
   unit.daily=day(unit,units.length)
   units.push(unit)
  }
 }
 return units
}
