import units from './english-daily-units.json' with {type:'json'};
import seasons from './english-daily-unit6.json' with {type:'json'};
import {englishSets} from './sprint-english.js';

const books=Object.values(units).flatMap(u=>u.sets);
const vocabulary=[...new Map([...books,...seasons.sets].flatMap(s=>s[0].items.map(i=>[i.answer,i]))).values()];
// Reserve 80 different core words. Extra practice uses the remaining vocabulary.
const wordDays=new Map(),used=new Set();
for(let d=9;d<=25;d++){
 if(d===16)continue;
 const preferred=englishSets(d).find(([title])=>title.includes('默写'))?.[1]||[];
 const list=[];
 for(const word of [...preferred.map(([prompt,answer])=>({prompt,answer})),...vocabulary]){
  if(used.has(word.answer))continue;
  used.add(word.answer);list.push(word);
  if(list.length===5)break;
 }
 wordDays.set(d,list);
}
const extras=vocabulary.filter(word=>!used.has(word.answer));
const texts=[
 ['完形填空','Our class wanted to help birds in winter. We made a feeder (1)___ an old bottle. At first no birds came. We noticed a cat (2)___ under the tree, so we moved the feeder to a (3)___ place. The next day two birds visited it. We watched them quietly (4)___ the window and kept a record of each visit.',
  ['用旧瓶制作','from','from|by|of|on'],['注意到猫正睡觉','sleeping','sleeps|sleeping|slept|to sleep'],['更安全的地方','safer','colder|wetter|safer|darker'],['透过窗户','through','across|along|over|through']],
 ['首字母填空','It began to rain when we reached the hill. Mum took out an (1)u___ to keep us dry. The path was wet, so we walked (2)s___, taking only a few steps each minute. At the top, the rain stopped and the (3)s___ came out. We took a photo before going (4)b___ home.',
  ['雨伞','umbrella'],['缓慢地','slowly'],['太阳','sun'],['返回','back']],
 ['完形填空','After the storm our street was full of leaves. I picked up a bag and went (1)___. A neighbour saw me and decided to (2)___ me. Soon the street was (3)___ again. We were tired, (4)___ we felt proud of our work.',
  ['走到户外','outside','upstairs|outside|inside|away'],['加入我','join','join|forget|avoid|leave'],['干净的','clean','noisy|dirty|dark|clean'],['转折','but','so|because|but|if']],
 ['首字母填空','At the library, I found a book about animals in (1)d___. Some have lost their homes because people cut down too many (2)t___. Our teacher asked us to make a plan to (3)p___ these animals. We decided to plant trees and share our ideas with (4)o___.',
  ['处于危险中','danger'],['树木','trees'],['保护','protect'],['其他人','others']],
 ['完形填空','Tom never liked speaking in public. When he had to introduce his favourite book, he felt (1)___. His sister listened while he (2)___ at home. On Friday he spoke clearly (3)___ the class. His classmates smiled and clapped. Now he feels more (4)___ about speaking.',
  ['上台前紧张','nervous','lucky|nervous|bored|angry'],['在家练习','practised','forgot|slept|escaped|practised'],['在全班前面','in front of','in front of|because of|instead of|far from'],['更自信','confident','silent|lonely|confident|careless']],
 ['首字母填空','Last Saturday we visited a farm. We arrived at eight in the (1)m___. A farmer taught us how to plant vegetables. He asked us to give each plant enough (2)w___ because the soil was dry. We worked for two (3)h___ and finished at ten. We were tired but (4)h___ to help.',
  ['早晨','morning'],['水','water'],['小时','hours'],['开心','happy']]
];
function passage(index){
 if(index!==15&&index%3!==1){
  const q=books[Math.floor(index/3)*2+Number(index%3===2)][3];
  return q.items.map(i=>({id:i.id,type:'choice',prompt:i.prompt,options:i.options,answer:'ABCD'.indexOf(i.answer),explanation:i.explanation,passage:q.passage,label:'阅读理解',minutes:2.5}));
 }
 const [label,story,...items]=texts[Math.floor(index/3)];
 return items.map(([explanation,value,list],i)=>{
  const options=list?.split('|');
  return {id:'text-'+i,type:options?'choice':'fill',prompt:'第 '+(i+1)+' 空'+(options?'':'，填写完整单词'),options,answer:options?options.indexOf(value):value,explanation,passage:story,label,minutes:2.5};
 });
}
export function englishDay(day,records,legacy,date){
 const index=day-9-Number(day>16);
 const set=englishSets(day);
 const grammar=set.find(([name,items])=>items.length===5&&!name.includes('默写'));
 const fallback=books[index%books.length];
 const mistakes=new Map(),recent=new Set();
 for(const [key,r] of Object.entries(records)){
  if(!key.startsWith('focus-2-')&&!legacy.has(key))continue;
  for(const h of r.history||[])for(const row of h.rows||[]){
   if(h.date>=date||!(row.word||legacy.has(key)))continue;
   const word=row.expected;
   if(!word||row.prompt==='你的答案')continue;
   if(r.weak||Date.parse(date)-Date.parse(h.date)<3*86400000)recent.add(word);
   if(row.correct!==false)continue;
   const prev=mistakes.get(word);
   mistakes.set(word,{prompt:row.prompt,answer:word,count:(prev?.count||0)+1});
  }
 }
 const prior=[...mistakes.values()].sort((a,b)=>b.count-a.count);
 const start=index*5%extras.length;
 const words=[];
 for(const word of [...prior,...wordDays.get(day),...extras.slice(start),...extras,...vocabulary]){
  if(recent.has(word.answer)||words.some(w=>w.answer===word.answer))continue;
  words.push(word);
  if(words.length===10)break;
 }
 const items=words.slice(0,5).map(({prompt,answer},i)=>({id:'word-'+i,type:'fill',word:true,label:'易错词默写',prompt:prompt.replace(/\s*___$/,'').replace(/（.…）$/,''),answer,minutes:0.7}));
 const list=grammar?.[1]||[...fallback[1].items.map(i=>[i.prompt,i.answer,i.explanation,i.accepted]),[
  ['The rain stopped and the sky ___ (become) clear.','became','与 stopped 时态一致。'],
  ['You should ___ (check) the instructions first.','check','情态动词后接动词原形。'],
  ['There ___ (be) a football match yesterday.','was','yesterday 表示过去，主语为单数。']
 ][[12,13,19].indexOf(day)]];
 items.push(...list.map(([prompt,answer,explanation,accepted],i)=>({id:'grammar-'+i,type:'fill',prompt,answer,accepted,explanation,label:'语法与词汇',minutes:1.3})));
 const reading=passage(index);
 items.push(...reading);
 items.push(...words.slice(5,10).map(({prompt,answer},i)=>({id:'extra-'+i,type:'fill',word:true,prompt,answer,label:'拓展默写',minutes:0.7})));
 return {topic:(grammar?.[0]||'词形与语境')+' · '+reading[0].label,items,limit:14};
}
