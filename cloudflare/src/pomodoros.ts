import { HttpError, type Database } from './database';
import {activeTrial,cleanTrialSummary,trialTableExists} from './trial-question-boundary';
const subjects=['math','english','physics'];
const dayOf=(at:number)=>new Date(at+28800000).toISOString().slice(0,10);
const valid=(ok:unknown)=>{if(!ok)throw new HttpError(400,'番茄记录或筛选条件无效。');};
const text=(v:unknown,max=300)=>typeof v==='string'&&v.length>0&&v.length<=max;
const integer=(v:unknown)=>Number.isSafeInteger(v)&&Number(v)>=0;
function normalize(input:any) {
 valid(input&&subjects.includes(input.subject)&&typeof input.unitId==='string'&&new RegExp('^'+input.subject+'-[a-z0-9]+(?:-[a-z0-9]+)*$').test(input.unitId)&&input.unitId.length<=100);
 const r=input.round;
 valid(r&&text(r.id)&&integer(r.createdAt)&&r.createdAt>=946684800000&&integer(r.lastAt)&&r.lastAt>=r.createdAt&&r.lastAt<=Date.now()+300000&&integer(r.elapsedMs)&&(r.elapsedMs<=3000000||input.subject==='english'&&r.phase==='finished')&&r.elapsedMs<=r.lastAt-r.createdAt&&Array.isArray(r.items)&&r.items.length<=500);
 valid((input.subject==='english'?['learning','break','finished']:['learning','ready','break','finished','stopped']).includes(r.phase));
 valid(r.items.every((i:any)=>i&&text(i.id)&&text(i.title,2000)&&text(i.kind,50)&&typeof i.detail==='string'&&i.detail.length<=20000&&integer(i.at)&&i.at>=r.createdAt&&i.at<=r.lastAt&&(i.updatedAt===undefined||integer(i.updatedAt))&&(i.score===undefined||Number.isFinite(i.score)&&i.score>=0&&i.score<=10))&&new Set(r.items.map((i:any)=>i.id)).size===r.items.length);
 valid(r.targets===undefined||Array.isArray(r.targets)&&r.targets.length<=200&&r.targets.every((t:any)=>t&&text(t.id)&&text(t.title,2000)));
 const endedAt=input.subject==='english'?(r.finishedAt??null):(r.endedAt??null);
 valid(endedAt===null||integer(endedAt)&&endedAt>=r.createdAt&&endedAt<=r.lastAt);
 valid(r.phase==='learning'?endedAt===null:input.subject==='english'?r.phase==='break'||endedAt!==null:endedAt!==null);
 valid(input.subject==='english'||r.elapsedMs<=1500000&&(!['ready','break','finished'].includes(r.phase)||r.elapsedMs===1500000));
 valid(input.subject==='english'||integer(r.pauseMs)&&r.pauseMs+r.elapsedMs<=r.lastAt-r.createdAt);
 const terminal=r.phase!=='learning';
 const status=r.endReason==='timeout'?'timeout':r.endReason==='manual'||r.phase==='stopped'?'stopped':r.phase==='break'?'resting':r.phase==='ready'||r.phase==='finished'?'completed':r.pausedAt!=null||r.pauseUntil!=null?'paused':'learning';
 return {id:r.id,unitId:input.unitId,subject:input.subject,title:r.title||r.nodeTitle||input.unitId,status,startedAt:r.createdAt,endedAt,elapsedMs:r.elapsedMs,pausedMs:input.subject==='english'?null:r.pauseMs,targets:r.targets||[],items:r.items,retryOf:r.retryOf,lastAt:r.lastAt,terminal,phase:r.phase,rank:['learning','ready','break','finished','stopped'].indexOf(r.phase)};
}
export class Pomodoros {
 constructor(private db:Database){}
 async upload(student:string,data:any) {
  valid(data&&Array.isArray(data.records)&&data.records.length>0&&data.records.length<=20);
  const boundary=await activeTrial(this.db);
  const records=data.records.map(normalize).map((r:any)=>boundary&&['math-8a-05','english-8a-01','physics-8a-01'].includes(r.unitId)?cleanTrialSummary(r,r.unitId,boundary):r), now=new Date().toISOString();
  const guarded=await trialTableExists(this.db),guard=crypto.randomUUID();
  // The merge runs inside SQLite, so concurrent devices cannot overwrite one another's items.
  try{await this.db.batch([
   ...(guarded?[{sql:'INSERT INTO GrowingTrialQuestionGuards(Id,Passed) VALUES (?1,CASE WHEN (SELECT count(*) FROM GrowingTrialQuestionBanks)=?2 THEN 1 ELSE 0 END)',params:[guard,boundary?1:0]}]:[]),
   ...records.map((r:any)=>({sql:`INSERT INTO GrowingPomodoros(StudentId,UnitId,RoundId,Day,Subject,Value,UpdatedAt) VALUES (?1,?2,?3,?4,?5,?6,?7)
   ON CONFLICT(StudentId,UnitId,RoundId) DO UPDATE SET Value=json_set(
    CASE WHEN (
      json_extract(GrowingPomodoros.Value,'$.terminal'),json_extract(GrowingPomodoros.Value,'$.elapsedMs'),json_extract(GrowingPomodoros.Value,'$.rank'),json_extract(GrowingPomodoros.Value,'$.lastAt')
    ) >= (
      json_extract(excluded.Value,'$.terminal'),json_extract(excluded.Value,'$.elapsedMs'),json_extract(excluded.Value,'$.rank'),json_extract(excluded.Value,'$.lastAt')
    ) THEN GrowingPomodoros.Value ELSE excluded.Value END,
    '$.items',json((SELECT COALESCE(json_group_array(json(item)),'[]') FROM (
      SELECT item FROM (SELECT item,row_number() OVER (PARTITION BY json_extract(item,'$.id') ORDER BY COALESCE(json_extract(item,'$.updatedAt'),json_extract(item,'$.at')) DESC, priority DESC) AS n FROM (
        SELECT value AS item,1 AS priority FROM json_each(GrowingPomodoros.Value,'$.items') UNION ALL SELECT value AS item,0 AS priority FROM json_each(excluded.Value,'$.items')
      )) WHERE n=1 ORDER BY json_extract(item,'$.at'),json_extract(item,'$.id')
    )))),UpdatedAt=excluded.UpdatedAt`,params:[student,r.unitId,r.id,dayOf(r.startedAt),r.subject,JSON.stringify(r),now]})),
   ...(guarded?[{sql:'DELETE FROM GrowingTrialQuestionGuards WHERE Id=?1',params:[guard]}]:[])
  ]);}catch(e){if(String(e).includes('growing_trial_cas'))throw new HttpError(409,'题库正在切换，请重试同步；计时原记录已保留。');throw e;}
  return {accepted:records.map((r:any)=>r.unitId+'/'+r.id)};
 }
 async daily(student:string,day:string|null=null,subject:string|null='all') {
  day=day||dayOf(Date.now());subject=subject||'all';
  valid(/^\d{4}-\d{2}-\d{2}$/.test(day)&&!Number.isNaN(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day&&day>='2000-01-01'&&day<=dayOf(Date.now())&&(subject==='all'||subjects.includes(subject)));
  const rows=await this.db.query<{Value:string;UpdatedAt:string}>('SELECT Value,UpdatedAt FROM GrowingPomodoros WHERE StudentId=?1 AND Day=?2 AND (?3=\'all\' OR Subject=?3) ORDER BY json_extract(Value,\'$.startedAt\')',[student,day,subject]);
  const warnings=['按北京时间开始日期归档；计时记录不等于实际专注程度。'];
  const windows:{start:number;end:number;rate:number}[]=[];
  const records=rows.map(row=>{
   const r=JSON.parse(row.Value);
   const end=Math.min(r.lastAt,r.endedAt??r.lastAt);
   if(end>r.startedAt&&r.elapsedMs)windows.push({start:r.startedAt,end,rate:Math.min(1,r.elapsedMs/(end-r.startedAt))});
   if(!r.terminal&&Date.now()-r.lastAt>120000)r.status='unconfirmed';
   r.targets=r.targets.map((t:any)=>({id:t.id,title:t.title,done:r.items.some((i:any)=>(i.eventId||i.id)===(t.eventId||t.id)&&(!t.newWord||i.newWord))}));
   delete r.lastAt;delete r.terminal;delete r.phase;delete r.rank;
   return {...r,updatedAt:row.UpdatedAt};
  });
  const points=[...new Set(windows.flatMap(w=>[w.start,w.end]))].sort((a,b)=>a-b);
  let learningMs=0,overlap=false;
  for(let i=1;i<points.length;i++){const active=windows.filter(w=>w.start<points[i]&&w.end>points[i-1]);if(active.length>1)overlap=true;learningMs+=(points[i]-points[i-1])*Math.max(0,...active.map(w=>w.rate));}
  if(overlap)warnings.push('存在重叠番茄：汇总时长按各轮时间窗口比例估算去重，各轮原始计时保留。');
  if(records.some(r=>r.status==='unconfirmed'))warnings.push('部分番茄长时间未同步，结束状态待确认。');
  return {day,timezone:'Asia/Shanghai',lastSyncedAt:rows.map(r=>r.UpdatedAt).sort().at(-1)??null,summary:{total:records.length,completed:records.filter(r=>['completed','resting'].includes(r.status)).length,stopped:records.filter(r=>['stopped','timeout'].includes(r.status)).length,learningMs:Math.round(learningMs)},records,warnings};
 }
}
