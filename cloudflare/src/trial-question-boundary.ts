import reset from '../../platform-web/trial-question-reset.js';
import manifestFile from './trial-question-manifest.json';
import { HttpError, type Database, type Document, type Statement, nowSql } from './database';
import { hash } from './auth';
import { snapshotStatements } from './analytics';
import { rankingStatements } from './rankings';
import oldQuestions from './math-wrong-question-rules.json';
import practiceProgress from '../../app/src/main/assets/web/app-design/practice-progress.js';
import reviewedSources from '../../app/src/main/assets/web/app-design/jiangnanhui-source-manifest.js';

export type TrialManifest={version:string;ready:boolean;questions:{id:string;unit:string;topic:string;lesson?:string}[]};
const units=reset.UNITS;
const parse=(v:string|null)=>v===null?null:JSON.parse(v);
const fail=(message:string):never=>{throw new HttpError(409,message);};
const record=(v:any)=>v&&typeof v==='object'&&!Array.isArray(v);
export const trialManifest:TrialManifest=manifestFile;
const currentQuestions=(manifest:TrialManifest)=>[...new Map([...manifest.questions,...reviewedSources.questions.filter(q=>q.revision===manifest.version)].map(q=>[q.unit+':'+q.id,q])).values()];
export async function trialTableExists(db:Database){return (await db.query("SELECT name FROM sqlite_master WHERE type='table' AND name='GrowingTrialQuestionBanks'")).length>0;}
export async function activeTrial(db:Database):Promise<TrialManifest|null>{
 if(!await trialTableExists(db))return null;
 const [row]=await db.query<{Manifest:string}>('SELECT Manifest FROM GrowingTrialQuestionBanks WHERE Version=?1',[reset.VERSION]);
 return row?JSON.parse(row.Manifest):null;
}
export function validateTrialDocument(key:string,value:string|null,manifest:TrialManifest|null){
 if(!manifest||value===null)return;
 const data=parse(value),questions=currentQuestions(manifest),known=(id:any,unit:string,topic?:string)=>questions.some(q=>q.id===id&&q.unit===unit&&(!topic||q.topic===topic));
 const validIds=(ids:any,unit:string,topic?:string)=>Array.isArray(ids)&&ids.length>0&&new Set(ids).size===ids.length&&ids.every(id=>known(id,unit,topic));
 const reject=()=>fail('此单元已更换试卷题库，旧题或旧成绩不能恢复，请刷新课堂。');
 if(key.startsWith('growing-handwriting-v1:')&&units.includes(data?.unitId)){
  if(reviewedSources.questions.some((q:any)=>q.type==='solution'&&q.id===data.sourceQuestionId&&q.unit===data.unitId&&q.subject===data.subject&&q.revision===data.bankRevision))return;
  if(data.bankRevision!==manifest.version||!known(data.sourceQuestionId,data.unitId))reject();
  return;
 }
 if(/^growing-diagnosis-/.test(key)&&units.some(u=>key.endsWith(':'+u))){
  const unit=units.find(u=>key.endsWith(':'+u))!;
  const nodes=reset.NODES[unit.split('-')[0]],checkSession=(session:any,topic?:string)=>{
   if(!record(session)||session.version!==manifest.version||session.protocol!=='complete-assessment-v1'||!Array.isArray(session.targets)||!session.targets.length||new Set(session.targets).size!==session.targets.length||session.targets.some((node:string)=>!nodes.includes(node))||topic&&!session.targets.includes(topic)||!Array.isArray(session.answers)||!Number.isSafeInteger(session.limit)||session.limit<=0||session.limit>questions.filter(q=>q.unit===unit&&session.targets.includes(q.topic)).length)return reject();
   if(session.answers.some((a:any)=>!questions.some(q=>q.id===a.qid&&q.unit===unit&&session.targets.includes(q.topic)))||new Set(session.answers.map((a:any)=>a.qid)).size!==session.answers.length||session.answers.length>session.limit)return reject();
  };
  if(key.startsWith('growing-diagnosis-v1:')){
   if(data?.version!==1||data.bankRevision!==manifest.version||!record(data.records))return reject();
   for(const [topic,session] of Object.entries(data.records)){if(!nodes.includes(topic))return reject();checkSession(session,topic);}
  }else checkSession(data);
  return;
 }
 const subject=key==='growing-math-lessons-v1'?'math':key==='growing-physics-lessons-v1'?'physics':null;
 if(subject){
  const unit=subject==='math'?'math-8a-05':'physics-8a-01',nodes=reset.NODES[subject];
  for(const node of nodes){
   const r=data?.topics?.[node];if(!r)continue;
   if(['practice10','practicePhoto','exams','practiceChoices','practiceChoiceSources','photoChoiceRequests','practiceSet','bestQuiz'].some(k=>r[k]!==undefined))reject();
   for(const round of [r.practiceRound,r.practiceBestRound].filter(Boolean)){
    if(r.sourceRevision!==manifest.version||round.version!==2||round.bankRevision!==manifest.version||round.topic!==node||!Array.isArray(round.items)||!validIds(round.items.map((i:any)=>i.id),unit,node)||round.total!==round.items.length)reject();
   }
  }
  const s=data?.sourcePractice?.[unit];
  if(s){
   if(s.revision!==manifest.version)reject();
   for(const scope of Object.values(s.scopes||{}) as any[]){
    if(!Array.isArray(scope.ids)||new Set(scope.ids).size!==scope.ids.length||!scope.ids.every((id:any)=>known(id,unit)))reject();
    for(const id of Object.keys(scope.drafts||{}))if(!scope.ids.includes(id)||!known(id,unit))reject();
   }
   for(const id of Object.keys(s.review?.questions||{}))if(!known(id,unit))reject();
   for(const group of Object.values(s.groups||{}) as any[])if(!Array.isArray(group.ids)||!group.ids.every((id:any)=>known(id,unit)))reject();
  }
 }else if(key==='growing-english-course-v1:english-8a-01'){
  const unit='english-8a-01';
  const check=(r:any,point?:string)=>{
   if(!record(r)||r.bankRevision!==manifest.version||!validIds(r.questionIds,unit,point)||r.legacyBest!==undefined)reject();
   if(record(r.answers)&&Object.keys(r.answers).some(id=>!r.questionIds.includes(id)))reject();
  };
  for(const points of Object.values(data?.pointPractice||{}) as any[])for(const [point,r] of Object.entries(points))check(r,point);
  for(const [lesson,r] of Object.entries(data?.lessons||{}) as [string,any][]){
   check(r);if(!r.questionIds.every((id:string)=>manifest.questions.some(q=>q.id===id&&q.lesson===lesson)))reject();
   if(r.bestQuiz)check(r.bestQuiz);
  }
 }
}

// Legacy timers do not carry question IDs. Keep their time, vocabulary and
// concept evidence, but never let their unversioned question summaries revive.
export function cleanTrialSummary(round:any,unit:string,manifest:TrialManifest){
 const clean=reset.cleanRound(round),isNew=(item:any)=>item?.bankRevision===manifest.version&&currentQuestions(manifest).some(q=>q.unit===unit&&q.id===item.questionId);
 for(const field of ['items','targets'])if(Array.isArray(round?.[field]))clean[field]=round[field].filter((item:any)=>(!['question','point','lesson'].includes(item?.kind)&&!/^(?:question|point|lesson):/.test(item?.id||''))||isNew(item));
 if(Array.isArray(round?.rounds))clean.rounds=round.rounds.map((r:any)=>cleanTrialSummary(r,unit,manifest));
 return clean;
}
export function cleanTrialDocumentSummaries(key:string,value:string|null,manifest:TrialManifest|null){
 if(!manifest||value===null)return value;
 const unit=key==='growing-math-lessons-v1'?'math-8a-05':key==='growing-physics-lessons-v1'?'physics-8a-01':key==='growing-english-course-v1:english-8a-01'?'english-8a-01':null;
 if(!unit)return value;
 const data=parse(value),p=unit.startsWith('english')?data?.pomodoro:data?.pomodoro?.[unit];
 if(Array.isArray(p?.rounds))p.rounds=p.rounds.map((r:any)=>cleanTrialSummary(r,unit,manifest));
 if(p?.plan)p.plan=cleanTrialSummary(p.plan,unit,manifest);
 if(!unit.startsWith('english')&&record(data?.tools)){
  const nodes=reset.NODES[unit.split('-')[0]],review=data?.sourcePractice?.[unit]?.revision===manifest.version?data.sourcePractice[unit].review?.questions:{};
  const day=(at:any)=>{const ms=typeof at==='number'?at:Date.parse(at);return Number.isFinite(ms)?new Date(ms+28800000).toISOString().slice(0,10):null;};
  for(const node of nodes){
   const evidence=new Map<string,{correct:number;total:number;rounds:Set<number>}>();
   for(const q of currentQuestions(manifest).filter(q=>q.unit===unit&&q.topic===node))for(const a of review?.[q.id]?.attempts||[]){
    const date=day(a.at);if(!date||a.mode!=='application'||!['correct','incorrect'].includes(a.verdict))continue;
    const row=evidence.get(date)||{correct:0,total:0,rounds:new Set<number>()};row.total++;row.correct+=Number(a.verdict==='correct');row.rounds.add(a.at);evidence.set(date,row);
   }
   for(const [date,topics] of Object.entries(data.tools.days||{}) as [string,any][]){
    if(!record(topics?.[node]))continue;const proven=evidence.get(date);
    Object.assign(topics[node],{practice:proven?.rounds.size||0,special:0,correct:proven?.correct||0,total:proven?.total||0});
   }
   if(record(data.tools.mastery)&&Object.hasOwn(data.tools.mastery,node)){
    const r=data.topics?.[node],round=[r?.practiceBestRound,r?.practiceRound].find(candidate=>candidate?.bankRevision===manifest.version&&practiceProgress.round(candidate)&&practiceProgress.result({...r,practiceRound:candidate}).passed);
    const concept=(r?.attempts||[]).some((a:any)=>Number.isInteger(a?.score)&&a.score>=8&&a.score<=10&&typeof a.feedback==='string'&&Array.isArray(a.criticalErrors)&&a.criticalErrors.length===0);
    if(r?.sourceRevision===manifest.version&&round&&concept)data.tools.mastery[node]=day(round.at);
    else delete data.tools.mastery[node];
   }
  }
 }
 return JSON.stringify(data);
}

type Student={id:string;revision:number};
export class TrialQuestionBoundary{
 constructor(private db:Database,private manifest:TrialManifest=trialManifest){}
 private ready(){
  if(!this.manifest.ready||this.manifest.version!==reset.VERSION||!units.every(u=>this.manifest.questions.some(q=>q.unit===u))||new Set(this.manifest.questions.map(q=>q.id)).size!==this.manifest.questions.length)fail('核验题包尚未完整安装，不能激活清理。');
 }
 private async inspect(){
  this.ready();if(!await trialTableExists(this.db))fail('请先安装 0024 数据库迁移；目前未修改任何学生数据。');
  if(await activeTrial(this.db))fail('本版本已经激活，不能重复清理新版作答。');
  const students=await this.db.query<Student>(`SELECT Id AS id,SyncRevision AS revision FROM GrowingUsers WHERE Role='Student' AND NOT EXISTS(SELECT 1 FROM GrowingAdministrators WHERE UserId=GrowingUsers.Id) ORDER BY Id`);
  const tables=await this.db.query<{name:string}>("SELECT name FROM sqlite_master WHERE type='table'");
  const has=(name:string)=>tables.some(t=>t.name===name);
  const all=[];
  for(const student of students){
   const docs=await this.db.query<Document>('SELECT Key AS key,Value AS value,Revision AS revision,UpdatedAt AS updatedAt FROM GrowingDocuments WHERE StudentId=?1 ORDER BY Key',[student.id]);
   const changes:{key:string;value:string|null;revision:number}[]=[],blockers:string[]=[];
   for(const doc of docs)try{const result=reset.sanitize(doc.key,doc.value,{force:true});if(result.changed)changes.push({key:doc.key,value:result.value,revision:doc.revision});}catch(e){blockers.push(doc.key+': '+(e as Error).message);}
   const photos=has('GrowingPhotoQuestions')?await this.db.query(`SELECT q.Id FROM GrowingPhotoQuestions q JOIN GrowingQuestionPapers p ON p.Id=q.PaperId WHERE p.StudentId=?1 AND q.UnitId IN (?2,?3,?4) ORDER BY q.Id`,[student.id,...units]):[];
   if(photos.length)blockers.push('存在试点个人拍照题，需先核对共享原卷与关联批改；本次不自动整卷删除。');
   const jobs=has('GrowingPaperImportJobs')?await this.db.query<{Id:string;Revision:number;State:string;CreatedAt:string}>('SELECT Id,Revision,State,CreatedAt FROM GrowingPaperImportJobs WHERE StudentId=?1 ORDER BY Id',[student.id]):[];
   if(jobs.some(j=>!parse(j.State)?.paperId))blockers.push('存在未完成试卷录入任务，需完成或明确归属后再清理。');
   const oldIds=oldQuestions.filter(q=>units.includes(q.unitId)).map(q=>q.id);
   const attempts=has('GrowingQuestionAttempts')?await this.db.query<any>('SELECT * FROM GrowingQuestionAttempts WHERE StudentId=?1 ORDER BY AttemptId',[student.id]):[];
   const removedAttempts=attempts.filter(a=>a.Kind==='math'&&oldIds.includes(a.QuestionId));
   const pomodoros=has('GrowingPomodoros')?await this.db.query<any>('SELECT * FROM GrowingPomodoros WHERE StudentId=?1 AND UnitId IN (?2,?3,?4) ORDER BY UnitId,RoundId',[student.id,...units]):[];
   all.push({student,docs,changes,blockers,photos,jobs,removedAttempts,pomodoros});
  }
  return {all,hasPomodoros:has('GrowingPomodoros'),fingerprint:await hash(JSON.stringify({manifest:this.manifest,all}))};
 }
 async plan(){const p=await this.inspect();return {version:reset.VERSION,fingerprint:p.fingerprint,students:p.all.map(s=>({studentId:s.student.id,syncRevision:s.student.revision,changes:s.changes.map(c=>({key:c.key,action:c.value===null?'remove':'rewrite'})),attempts:s.removedAttempts.length,pomodoros:s.pomodoros.length,blockers:s.blockers}))};}
 async apply(fingerprint:unknown,actor:string){
  const p=await this.inspect();if(fingerprint!==p.fingerprint)fail('清理计划已变化，请重新生成计划。');
  if(p.all.some(s=>s.blockers.length))fail('清理计划仍有阻断项，未修改任何记录。');
  const statements:Statement[]=[],guard=crypto.randomUUID();
  // Guard non-document writers and membership too: these writers do not advance SyncRevision.
  const guardParts=[`(SELECT count(*) FROM GrowingUsers WHERE Role='Student' AND NOT EXISTS(SELECT 1 FROM GrowingAdministrators WHERE UserId=GrowingUsers.Id))=${p.all.length}`];
  for(const s of p.all){
   const id="'"+s.student.id.replaceAll("'","''")+"'";
   guardParts.push(`EXISTS(SELECT 1 FROM GrowingUsers WHERE Id=${id} AND Role='Student' AND NOT EXISTS(SELECT 1 FROM GrowingAdministrators WHERE UserId=${id}))`);
   guardParts.push(`(SELECT count(*) FROM GrowingPhotoQuestions q JOIN GrowingQuestionPapers p ON p.Id=q.PaperId WHERE p.StudentId=${id} AND q.UnitId IN ('math-8a-05','english-8a-01','physics-8a-01'))=0`);
   guardParts.push(`(SELECT count(*) FROM GrowingPaperImportJobs WHERE StudentId=${id})=${s.jobs.length}`);
   for(const j of s.jobs)guardParts.push(`EXISTS(SELECT 1 FROM GrowingPaperImportJobs WHERE Id='${j.Id.replaceAll("'","''")}' AND Revision=${j.Revision})`);
   const oldIds=oldQuestions.filter(q=>units.includes(q.unitId)).map(q=>"'"+q.id.replaceAll("'","''")+"'");
   if(oldIds.length)guardParts.push(`(SELECT count(*) FROM GrowingQuestionAttempts WHERE StudentId=${id} AND Kind='math' AND QuestionId IN (${oldIds.join(',')}))=${s.removedAttempts.length}`);
   if(p.hasPomodoros){
    guardParts.push(`(SELECT count(*) FROM GrowingPomodoros WHERE StudentId=${id} AND UnitId IN ('math-8a-05','english-8a-01','physics-8a-01'))=${s.pomodoros.length}`);
    for(const r of s.pomodoros)guardParts.push(`EXISTS(SELECT 1 FROM GrowingPomodoros WHERE StudentId=${id} AND UnitId='${r.UnitId}' AND RoundId='${r.RoundId.replaceAll("'","''")}' AND Value='${r.Value.replaceAll("'","''")}')`);
   }
  }
  statements.push({sql:`INSERT INTO GrowingTrialQuestionGuards(Id,Passed) VALUES (?1,CASE WHEN ${guardParts.join(' AND ')} THEN 1 ELSE 0 END)`,params:[guard]});
  for(const s of p.all){
   statements.push({sql:'UPDATE GrowingUsers SET SyncRevision=CASE WHEN SyncRevision=?2 THEN SyncRevision+1 ELSE -1 END WHERE Id=?1',params:[s.student.id,s.student.revision]});
   statements.push({sql:`INSERT INTO GrowingTrialQuestionBackups(Version,StudentId,Payload,CreatedAt) VALUES (?1,?2,?3,${nowSql})`,params:[reset.VERSION,s.student.id,JSON.stringify({documents:s.docs,attempts:s.removedAttempts,pomodoros:s.pomodoros,syncRevision:s.student.revision})]});
   for(const c of s.changes)statements.push({sql:`UPDATE GrowingDocuments SET Value=?3,Revision=Revision+1,UpdatedAt=${nowSql} WHERE StudentId=?1 AND Key=?2`,params:[s.student.id,c.key,c.value]});
   for(const a of s.removedAttempts)statements.push({sql:'DELETE FROM GrowingQuestionAttempts WHERE StudentId=?1 AND AttemptId=?2',params:[s.student.id,a.AttemptId]});
   for(const r of s.pomodoros)statements.push({sql:`UPDATE GrowingPomodoros SET Value=?4,UpdatedAt=${nowSql} WHERE StudentId=?1 AND UnitId=?2 AND RoundId=?3`,params:[s.student.id,r.UnitId,r.RoundId,JSON.stringify(reset.cleanRound(parse(r.Value)))]});
   const next=s.docs.map(d=>{const c=s.changes.find(c=>c.key===d.key);return c?{...d,value:c.value,revision:d.revision+1}:d;});
   statements.push(...snapshotStatements(s.student.id,next),...rankingStatements(s.student.id,next));
  }
  statements.push({sql:`INSERT INTO GrowingTrialQuestionBanks(Version,Manifest,Fingerprint,ActivatedAt,ActorId) VALUES (?1,?2,?3,${nowSql},?4)`,params:[reset.VERSION,JSON.stringify(this.manifest),p.fingerprint,actor]});
  const oldIds=oldQuestions.filter(q=>units.includes(q.unitId)).map(q=>"'"+q.id.replaceAll("'","''")+"'");
  if(oldIds.length)statements.push({sql:`CREATE TRIGGER IF NOT EXISTS growing_trial_old_attempt BEFORE INSERT ON GrowingQuestionAttempts WHEN NEW.Kind='math' AND NEW.QuestionId IN (${oldIds.join(',')}) BEGIN SELECT RAISE(ABORT,'growing_trial_old_question'); END`});
  // Retired import jobs/papers cannot repopulate target questions after activation.
  statements.push({sql:`CREATE TRIGGER IF NOT EXISTS growing_trial_old_paper BEFORE INSERT ON GrowingPhotoQuestions WHEN NEW.UnitId IN ('math-8a-05','english-8a-01','physics-8a-01') AND EXISTS(SELECT 1 FROM GrowingQuestionPapers p,GrowingTrialQuestionBanks b WHERE p.Id=NEW.PaperId AND b.Version='${reset.VERSION}' AND (p.CreatedAt<=b.ActivatedAt OR p.Mode='exam')) BEGIN SELECT RAISE(ABORT,'growing_trial_old_question'); END`});
  statements.push({sql:`CREATE TRIGGER IF NOT EXISTS growing_trial_old_paper_update BEFORE UPDATE OF UnitId ON GrowingPhotoQuestions WHEN NEW.UnitId IN ('math-8a-05','english-8a-01','physics-8a-01') AND EXISTS(SELECT 1 FROM GrowingQuestionPapers p,GrowingTrialQuestionBanks b WHERE p.Id=NEW.PaperId AND b.Version='${reset.VERSION}' AND (p.CreatedAt<=b.ActivatedAt OR p.Mode='exam')) BEGIN SELECT RAISE(ABORT,'growing_trial_old_question'); END`});
  statements.push({sql:'DELETE FROM GrowingTrialQuestionGuards WHERE Id=?1',params:[guard]});
  try{await this.db.batch(statements);}catch(e){if(/growing_(sync|trial)_cas|UNIQUE constraint/.test(String(e)))fail('清理期间数据已变化，本次事务已回滚，请重新生成计划。');throw e;}
  return {version:reset.VERSION,students:p.all.length,changedDocuments:p.all.reduce((n,s)=>n+s.changes.length,0),backupTable:'GrowingTrialQuestionBackups'};
 }
}
