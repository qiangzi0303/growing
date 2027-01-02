import {tasks,dates,agenda,matchesAnswer,nextDay} from './final-sprint.js';
import {mathDay} from './sprint-math.js';
import {physicsDay} from './sprint-physics.js';
import {englishDay} from './sprint-language.js';

export const firstDay=dates.indexOf('2027-01-02');
const exams=tasks.filter(t=>t.exam);
const exam=(day,subject)=>exams.some(t=>t.day===day&&t.subject===subject);
const wordKeys=new Set(tasks.filter(t=>t.subject===2&&/默写|错词/.test(t.title)).map(t=>t.id));
export const budgets=day=>[2,3].includes(day%7)?[60,40,35]:[40,25,25];
export function nextPractice(day,subject){
 let d=nextDay(day);
 while(d!=null&&exam(d,subject))d=nextDay(d);
 return d;
}
function short(day,subject,rows){
 const pool=rows||tasks.filter(t=>t.day===day&&t.subject===subject&&t.practiceSet).flatMap(t=>t.items);
 return pool.map(([prompt,value,explanation,options],i)=>({
  id:'short-'+i,type:options?'choice':'fill',prompt,options,explanation,answer:options?'ABCD'.indexOf(value):value
 }));
}
function topicPlan(day,subject,records){
 if(subject===0)return mathDay(day,(source,rows)=>short(source,0,rows));
 if(subject===1)return physicsDay(day,short(day,1));
 return englishDay(day,records,wordKeys,dates[day]);
}
export function focusRecord(q,r={},answer,assessment,today){
 const correct=assessment.correct,weak=!correct||!!r.helped;
 const attempt={date:dates[today],day:q.day,retry:!!q.retry,weak,helped:r.helped,doc:r.doc,
  rows:[{prompt:q.prompt,word:q.word,answer,expected:q.type==='choice'?'ABCD'[q.answer]:q.answer,correct,reason:assessment.feedback||q.explanation,score:assessment.score}]};
 return {done:true,weak,pass:q.retry&&!weak,at:dates[today],optional:r.optional??q.optional,wordList:r.wordList||q.wordList,
  errors:(r.errors||0)+Number(!correct),due:weak?nextPractice(Math.max(q.day,today),q.subject):null,
  history:[...(r.history||[]),attempt]};
}
export function localMark(q,answer){
 if(q.type==='choice')return answer==='ABCD'[q.answer];
 if(q.subject===2)return matchesAnswer(answer,q.answer)||q.accepted?.some(a=>matchesAnswer(answer,a))||false;
 const normalize=v=>String(v).trim().replace(/[−－]/g,'-').replace(/；/g,';').replace(/\s+/g,'');
 const a=normalize(answer),b=normalize(q.answer);
 if(a===b)return true;
 if(q.subject===1&&['东','西','面积','颜色','内','外','近视','远视','发散','会聚','声源','传播','人耳'].includes(a)&&/^[\u4e00-\u9fff]+$/.test(b))return false;
 // A different expression can be equivalent. Only reject unambiguous numeric differences locally.
 if([a,b].every(v=>/^-?\d+(\.\d+)?$/.test(v)))return Number(a)===Number(b);
 return null;
}

function legacyRetry(t,r){
 const previous=r.history?.at(-1);
 if(!t.items||!previous?.rows?.length||t.reading||t.selfCheckFrom!=null)return t;
 const wrong=previous.rows.filter(row=>row.correct===false);
 if(!wrong.length)return t;
 const indexes=wrong.map(row=>t.items.findIndex(([p])=>row.prompt===p));
 if(indexes.includes(-1))return t;
 return {...t,items:indexes.map(i=>t.items[i]),itemGraphs:t.itemGraphs&&indexes.map(i=>t.itemGraphs[i]),
  title:t.title.replace(/· \d+ 题$/,'· '+indexes.length+' 题')};
}
export function sprintPlan(records,today){
 const rows=[];
 for(const t of agenda(records,today)){
  const r=records[t.id];
  if(t.retry){
   const day=exam(t.day,t.subject)?nextPractice(t.day,t.subject):t.day;
   if(day!=null)rows.push({...legacyRetry(t,r),day});
  }else if(t.day<firstDay||t.exam)rows.push(t);
  else if(r)rows.push({...t,optional:true,archive:true});
 }
 for(let day=firstDay;day<dates.length;day++)for(let subject=0;subject<3;subject++){
  if(exam(day,subject))continue;
  const {topic,items,limit}=topicPlan(day,subject,records);
  const prefix='focus-'+subject+'-'+day+'-';
  const frozen=subject===2&&items.map(item=>records[prefix+item.id]?.wordList).find(Boolean);
  items.forEach((item,i)=>{
   const q=item.word&&frozen?.[i]?frozen[i]:item;
   const id=prefix+q.id,r=records[id];
   const task={...q,id,day,subject,focus:true,theme:topic,title:q.label,done:!!r?.done,
    optional:r?.optional??i>=limit,rank:i,wordList:q.word&&!frozen?items.map(v=>v.word?v:null):undefined};
   rows.push(task);
   for(const attempt of r?.history||[]){
    if(attempt.retry)rows.push({...task,day:attempt.day,retry:true,done:true,optional:false,attempt});
   }
   if(r?.weak&&r.due!=null){
    let due=Math.max(today,r.due);
    if(exam(due,subject))due=nextPractice(due,subject);
    if(due!=null&&due<dates.length)rows.push({...task,day:due,retry:true,done:false,optional:false});
   }
  });
 }
 // Keep the learning time fixed. A passage and its questions stay together.
 for(let day=firstDay;day<dates.length;day++)for(let s=0;s<3;s++){
  const group=rows.filter(t=>t.day===day&&t.subject===s);
  const required=group.filter(t=>t.focus&&!t.retry&&!t.optional);
  const budget=budgets(day)[s];
  let review=0;
  for(const t of group.filter(t=>t.retry)){
   const cost=t.minutes||3*(t.items?.length||1);
   const slot=nextPractice(day,s);
   if(review+cost>budget&&slot!=null&&!t.done&&!records[t.id]?.doc&&!records[t.id]?.value&&!records[t.id]?.draft){
    t.day=slot;
   }else review+=cost;
  }
  let left=review>=budget*0.6?0:budget-review;
  for(const t of required)if(records[t.id])left-=t.minutes;
  const fresh=required.filter(t=>!records[t.id]);
  // Keep representative written work before repeated objective drills.
  if(s===0)fresh.sort((a,b)=>[5,4,6,2,0,7,3,1].indexOf(a.rank)-[5,4,6,2,0,7,3,1].indexOf(b.rank));
  const passage=fresh.filter(t=>t.passage);
  for(const t of fresh){
   if(t.passage&&t!==passage[0])continue;
   const set=t.passage?passage:[t],cost=set.reduce((sum,q)=>sum+q.minutes,0);
   if(cost>left+0.001)set.forEach(q=>q.optional=true);
   else left-=cost;
  }
 }
 return rows.sort((a,b)=>a.day-b.day||a.subject-b.subject||Number(!!b.retry)-Number(!!a.retry)||Number(!!a.optional)-Number(!!b.optional));
}
