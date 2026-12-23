import {dailyStorageKey,dayKey} from './math-daily-practice.js';
import {MATH_DAILY_CATALOG} from './math-daily-all.js';
import {englishDailyUnits,englishDailyKey} from './english-daily-practice.js';
import {PHYSICS_DAILY_CATALOG,physicsDailyKey} from './physics-daily-all.js';
import {drills} from './math-monthly-drills.js';

function attempts(storage,key,subject,unitId,nodeId){
 try{
  const archive=JSON.parse(storage.getItem(key)||'null');
  if(archive?.version!==1||!Array.isArray(archive.attempts))return [];
  return archive.attempts.filter(a=>a?.id&&(!a.subject||a.subject===subject)&&
   (!a.unitId||a.unitId===unitId)&&(!a.nodeId||a.nodeId===nodeId));
 }catch{return [];}
}

const english=Object.entries(englishDailyUnits).sort(([a],[b])=>a.localeCompare(b))
 .map(([unitId,title])=>({unitId,title,nodeId:'unit-daily'}));
const physics=[{unitId:'physics-8a-05',nodeId:'phy-length',title:'刻度尺读数与单位'},...PHYSICS_DAILY_CATALOG];

function dailyPassed(a){
 return a.status==='graded'&&a.marker==='good'&&a.score===10&&
  Array.isArray(a.questions)&&a.questions.length===4&&new Set(a.questions.map(q=>q?.id)).size===4&&
  a.questions.every(q=>q?.id&&a.results?.[q.id]?.correct===true&&!a.results[q.id].pending&&a.results[q.id].score===q.points);
}

// English's daily set is graded by englishResult (score out of q.points), not the 4-question all-correct shape above.
function englishDailyPassed(a){
 return a.status==='graded'&&a.marker==='good'&&a.score===10;
}

// A paper can use the same point twice, or require two separate points in one question.
export function mathEvidence(storage,topics,validGrade){
 return planEvidence(storage,topics,validGrade,drills,'math');
}
export function planEvidence(storage,topics,validGrade,groups,subject){
 const isPhysics=subject==='physics',isEnglish=subject==='english';
 const catalog=isPhysics?physics:isEnglish?null:MATH_DAILY_CATALOG;
 const key=isPhysics?physicsDailyKey:isEnglish?(unitId=>englishDailyKey(unitId)):dailyStorageKey;
 const passed=isEnglish?englishDailyPassed:dailyPassed;
 const evidence={};
 for(const {unit,node,extra} of groups){
  for(const id of [node,extra].filter(Boolean)){
   if(evidence[id])continue;
   // English has no fine-grained knowledge-point catalog yet; the unit itself is the smallest tracked unit.
   const point=isEnglish?{unitId:unit,title:english.find(u=>u.unitId===unit)?.title}:catalog.find(c=>c.nodeId===id&&(isPhysics||c.unitId===unit));
   const unitId=point?.unitId||unit;
   // English has no Feynman-recall concept yet, so recall never blocks english evidence.
   const grades=topics[id]?.attempts;
   const recall=isEnglish?true:!!validGrade&&Array.isArray(grades)&&grades.filter(validGrade).slice(-20)
    .some(g=>g.score>=8&&!g.criticalErrors.length);
   const daily=attempts(storage,key(unitId,id),subject,unitId,id).some(passed);
   evidence[id]={id,unit:unitId,title:point?.title,recall,daily,passed:recall&&daily};
  }
 }
 return evidence;
}

export function subjectTask(subject,storage,physicsNeedsReview,now=Date.now()){
 const isEnglish=subject==='english',today=dayKey(now);
 let topics={};
 if(!isEnglish){
  try{topics=JSON.parse(storage.getItem('growing-physics-lessons-v1')||'null')?.topics||{};}
  catch{/* A damaged course record must not hide the daily practice links. */}
 }
 const rows=(isEnglish?english:physics).map(({unitId,nodeId,title})=>{
  const key=isEnglish?englishDailyKey(unitId):physicsDailyKey(unitId,nodeId);
  const last=attempts(storage,key,subject,unitId,nodeId).at(-1);
  const active=['ready','running','submitted'].includes(last?.status);
  const complete=last?.status==='graded'&&last.day===today;
  const weak=!isEnglish&&physicsNeedsReview?.(nodeId,topics[nodeId]);
  const url=isEnglish?'english-course.html?unit='+unitId:'physics-course.html?chapter='+unitId+'&node='+nodeId;
  const priority=active?0:complete?1:last?.marker==='bad'?2:weak?3:4;
  const action=active?(last.status==='submitted'?'查看批改':'继续练习'):complete?'查看结果':'开始练习';
  return {title,href:url+'&daily=1',priority,action,stamp:last?.startedAt||0,
   detail:complete?'今日已完成 · '+last.score+' / 10 分':active?'每日一练 · 待完成':weak?'月考复习 · 每日一练':'每日一练'};
 });
 return rows.sort((a,b)=>a.priority-b.priority||(a.priority<=2?b.stamp-a.stamp:a.stamp-b.stamp))[0];
}
