import {drills,checks} from './math-monthly-drills.js';
import {drills as physicsDrills,checks as physicsChecks} from './physics-monthly-drills.js';
import {drills as englishDrills,checks as englishChecks} from './english-monthly-drills.js';
import {planEvidence} from './today-tasks.js';

const subjects={
 math:{drills,checks,urgent:[24,17,23,15,16,4,6,9,3,25]},
 physics:{drills:physicsDrills,checks:physicsChecks,urgent:[28,24,26,27,17,'chase',21,8,29,12,23,15,'ratio',22,13,'paper',25]},
 english:{drills:englishDrills,checks:englishChecks,urgent:[1,4,9,2,6,10,3,7,5,8]}
};
export const questionsFor=(subject,no,round)=>subjects[subject].checks(no,round);
const FIELD='monthlyPlan202612';
export const durations=[10,25,40];
export function localDay(date=new Date()){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
const initial=()=>({minutes:25,exam:'',records:{},draft:null});
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const fail=()=>{throw Error('计划记录已变化，请重新打开学科目录。');};

export function readPlan(storage,validGrade,subject='math'){
 const {drills}=subjects[subject];
 const raw=storage.getItem('growing-'+subject+'-lessons-v1');
 const data=raw===null?{version:1,topics:{}}:JSON.parse(raw);
 if(data?.version!==1||!object(data.topics))fail();
 const plan=data[FIELD]===undefined?initial():data[FIELD];
 if(!durations.includes(plan?.minutes)||typeof plan.exam!=='string'||!object(plan.records))fail();
 const pair=(value,type)=>Array.isArray(value)&&value.length===2&&value.every(x=>typeof x===type);
 if(plan.draft&&(!drills.some(d=>d.no===plan.draft.no)||!pair(plan.draft.answers,'string')||
   plan.draft.round!==(plan.records[plan.draft.no]?.round||0)))fail();
 for(const r of Object.values(plan.records)){
  if(!Number.isSafeInteger(r?.round)||r.round<1||typeof r.day!=='string'||!pair(r.right,'boolean')||
    !pair(r.answers,'string')||!Number.isSafeInteger(r.count)||r.count<1||!Number.isFinite(r.at))fail();
 }
 // Writes only compare the plan. Never load daily histories on each keystroke.
 const evidence=validGrade===null||(!validGrade&&subject==='math')?{}:planEvidence(storage,data.topics,validGrade,drills,subject);
 return {subject,data,plan,evidence};
}

// Always merge into the latest course record. Never overwrite another open check.
export function savePlan(storage,previous,plan,subject='math'){
 const {data,plan:latest}=readPlan(storage,null,subject);
 const serialized=JSON.stringify(plan);
 if(JSON.stringify(latest)!==JSON.stringify(previous))fail();
 storage.setItem('growing-'+subject+'-lessons-v1',JSON.stringify({...data,[FIELD]:plan}));
 if(JSON.stringify(readPlan(storage,null,subject).plan)!==serialized)fail();
}

function scheduleDay({data,plan,evidence,subject='math'},today,needsReview){
 const {drills,urgent:order}=subjects[subject];
 const days=plan.exam?Math.round((Date.parse(plan.exam)-Date.parse(today))/86400000):null;
 const urgent=days!==null&&days>=0&&days<=3;
 const limit={10:1,25:2,40:4}[plan.minutes];
 let used=0;
 const rows=drills.map((d,i)=>{
  const record=plan.records[d.no];
  const points=[d.node,d.extra].filter(Boolean).map(id=>evidence?.[id]||{id});
  const cleared=points.every(p=>p.passed);
  const attempt=data.sourcePractice?.[d.unit]?.review?.questions?.[subject+'-monthly-202612-q'+d.no]?.attempts?.at(-1);
  const verdict=attempt?.verdict;
  const retry=verdict==='incorrect'||(verdict==='correct'&&attempt.assisted);
  const learned=!retry&&(verdict==='correct'&&!attempt.assisted||
   points.every(p=>(subject!=='physics'||p.recall)&&needsReview?.(p.id,data.topics[p.id])===false));
  const relapse=retry&&attempt.at>record?.at;
  const passed=record?.right.every(Boolean)&&!relapse;
  const done=!!(passed&&record.repeat);
  const waiting=passed&&!done&&record.day>=today;
  const due=passed&&!done&&!waiting;
  const failed=!!record&&!passed;
  const active=plan.draft?.no===d.no;
  if(record?.day===today)used+=record.count;
  let reason=d.reason;
  if(due)reason='上次两题都答对了。今天换一组，先不看讲解。';
  else if(failed)reason=relapse?'原题重练还需要帮助，再补一次。':'上次检验有遗漏，先回到关键一步。';
  else if(retry)reason=attempt.assisted?'上次借助提示完成，今天自己试试。':'原题重练还没答对，先把方法理清。';
  else if(learned)reason='已有学习记录，换两道新题检验一下。';
  // With an approaching exam, favour multi-step problems within the same evidence tier.
  const rank=active?-1000:done?1000:waiting?900:(due?-300:failed&&record.day===today?80:failed?-200:retry?-100:learned?50:0)
   +(urgent?order.indexOf(d.no):i);
  const pending=points.filter(p=>!p.passed);
  const missing=pending.every(p=>p.recall)?'待每日一练':pending.every(p=>p.daily)?'待复述':'待学习';
  return {...d,reason,active,rank,done,waiting,due,failed,learned,record,points,cleared,
   status:active?'继续检验':done?missing:waiting?'明天复测':due?'独立复测':failed||retry?'再巩固':learned?'待检验':missing};
 }).sort((a,b)=>a.rank-b.rank);
 const weak=rows.filter(r=>!r.cleared);
 const available=rows.filter(r=>r.active||(!r.cleared&&!r.waiting&&!r.done));
 const queue=available.slice(0,Math.max(plan.draft?1:0,limit-used));
 const lead=queue[0];
 const followup=!lead&&used<limit?weak.find(r=>r.done):null;
 const finished=rows.filter(r=>r.done).length;
 const units=new Set(weak.flatMap(r=>r.points.filter(p=>!p.passed).map(p=>p.unit||r.unit))).size;
 const points=new Set(weak.flatMap(r=>r.points.filter(p=>!p.passed).map(p=>p.id))).size;
 return {rows,weak,units,points,queue,lead,followup,days,urgent,finished,used,limit,
  title:lead?.title||followup?.title||(!weak.length?'本次月考补弱已完成':'今天先学到这里')};
}

export function schedule(state,today,needsReview){
 const view=scheduleDay(state,today,needsReview);
 const tomorrow=new Date(Date.parse(today)+86400000).toISOString().slice(0,10);
 // Forecast conservatively: each remaining group needs a check and a later retest.
 view.remaining=view.weak.reduce((sum,r)=>sum+(r.done?0:r.due||r.waiting?1:2),0);
 view.capacity=view.days>0?Math.max(0,view.limit-view.used)+(view.days-1)*view.limit:null;
 if(!view.lead){
  const next=scheduleDay(state,tomorrow,needsReview);
  view.next=next.lead||next.followup;
 }
 return view;
}

export function startCheck(plan,row){
 if(plan.draft||row.done||row.waiting)fail();
 return {...plan,draft:{no:row.no,round:row.record?.round||0,repeat:!!row.due,answers:['','']}};
}
export function grade(plan,now=new Date(),subject='math'){
 const {no,round,answers,repeat}=plan.draft;
 const before=plan.records[no],day=localDay(now);
 if((before?.round||0)!==round)fail();
 const questions=questionsFor(subject,no,round);
 const right=questions.map((q,i)=>{
  const value=answers[i]?.trim();
  if(!value||(q.options?!q.options.includes(value):!/^\d{1,8}$/.test(value)))throw Error('请完成两题，填空只写整数。');
  return q.options?value===q.answer:Number(value)===Number(q.answer);
 });
 const record={day,at:now.getTime(),round:round+1,right,repeat:repeat&&before?.day<day&&before.right.every(Boolean),
  count:(before?.day===day?before.count:0)+1,answers:[...answers]};
 return {...plan,draft:null,records:{...plan.records,[no]:record}};
}
