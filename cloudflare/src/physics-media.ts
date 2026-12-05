import {createHash} from 'node:crypto';
import {HttpError,nowSql,type Database,type User} from './database';
import {QuestionBank} from './question-bank';
import {mediaCsp} from './question-media';
import {physicsHash,normalizePhysicsAnswer} from '../../shared/physics-media.mjs';

const fail=(code:number,text:string):never=>{throw new HttpError(code,text);};
const hash=(v:string|Uint8Array)=>createHash('sha256').update(v).digest('hex');
const HASH=/^[a-f0-9]{64}$/;
const modes=['concept','solution'] as const;
type Mode=typeof modes[number];
const key=(id:string,mode:Mode)=>`physics-media/${id}/${mode}.html`;
type Row={id:string;ready:number;manifest:any};
export class PhysicsMedia {
 constructor(private db:Database,private user:User,private bucket?:R2Bucket){}
 private admin(){if(this.user.role!=='Admin')fail(403,'需要管理员权限。');}
 private storage(){if(!this.bucket)fail(503,'讲解存储尚未配置。');return this.bucket!;}
 private async row(id:string){
  if(!HASH.test(id))fail(404,'未找到物理讲解。');
  const [r]=await this.db.query<any>('SELECT Id AS id,Ready AS ready,Manifest AS manifest FROM GrowingPhysicsMedia WHERE Id=?1',[id]);
  if(!r)fail(404,'未找到物理讲解。');return {...r,manifest:JSON.parse(r.manifest)} as Row;
 }
 async register(data:any){
  this.admin();const q=data.question,kind=data.kind||'lesson';
  if(!['lesson','question'].includes(kind)||!/^physics-8[ab]-\d{2}$/.test(data.unitId)||!/^phy-[a-z0-9-]{1,80}$/.test(data.nodeId)||!q||typeof q.id!=='string'||!q.id||q.id.length>200||q.sourcePhoto||q.studentId||!(kind==='question'?['choice','fill','solution']:['choice','fill']).includes(q.type)||typeof q.prompt!=='string'||q.prompt.length>10000)fail(400,'物理讲解身份或题型无效。');
  if(q.type==='choice'&&(!Array.isArray(q.options)||q.options.length<2||q.options.length>8||!q.options.every((x:any)=>typeof x==='string')||!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length))fail(400,'选择题答案无效。');
  if(q.type==='fill'&&(typeof q.answer!=='string'||!normalizePhysicsAnswer(q.answer)))fail(400,'填空题答案无效。');
  if(q.type==='solution'&&(typeof q.answer!=='string'||!q.answer.trim()))fail(400,'解答题参考答案无效。');
  if(kind==='question'&&data.concept)fail(400,'逐题精讲只上传solution。');
  for(const mode of kind==='question'?['solution']:modes){const r=data[mode];if(!r||!HASH.test(r.sha256)||!Number.isSafeInteger(r.sizeBytes)||r.sizeBytes<1||r.sizeBytes>25*1024*1024)fail(400,'讲解文件清单无效。');}
  const manifest={...(kind==='question'?{kind}:{}),unitId:data.unitId,nodeId:data.nodeId,contentHash:await physicsHash(q),question:q,...(kind==='lesson'?{concept:data.concept}:{}),solution:data.solution};
  const id=hash(JSON.stringify(manifest));
  await this.db.query(`INSERT INTO GrowingPhysicsMedia(Id,UnitId,NodeId,QuestionId,ContentHash,Manifest,Kind,CreatedAt) VALUES(?1,?2,?3,?4,?5,?6,?7,${nowSql}) ON CONFLICT(Id) DO NOTHING`,[id,data.unitId,data.nodeId,q.id,manifest.contentHash,JSON.stringify(manifest),kind]);
  return this.row(id);
 }
 async upload(id:string,mode:Mode,request:Request){
  this.admin();const row=await this.row(id),r=row.manifest[mode];
  if(!r)fail(404,'此讲解没有该资源。');
  if(!request.body)fail(400,'文件为空。');
  const bytes=new Uint8Array(r.sizeBytes),reader=request.body!.getReader();let n=0;
  try{while(true){const v=await reader.read();if(v.done)break;if(n+v.value.length>bytes.length){await reader.cancel();fail(413,'文件过大。');}bytes.set(v.value,n);n+=v.value.length;}}finally{reader.releaseLock();}
  if(n!==r.sizeBytes||hash(bytes)!==r.sha256||!/^\s*<!doctype html/i.test(new TextDecoder().decode(bytes.subarray(0,100))))fail(400,'文件类型、大小或哈希不符。');
  await this.storage().put(key(id,mode),bytes,{httpMetadata:{contentType:'text/html'},customMetadata:{sha256:r.sha256}});
  return {id,mode,uploaded:true};
 }
 async publish(id:string){
  this.admin();const row=await this.row(id),m=row.manifest;
  for(const mode of (m.kind==='question'?['solution']:modes) as Mode[]){const r=await this.storage().head(key(id,mode));if(!r||r.size!==m[mode].sizeBytes||r.customMetadata?.sha256!==m[mode].sha256)fail(409,'请先上传所需的校验通过的讲解文件。');}
  const kind=m.kind||'lesson',field=kind==='question'?'QuestionId':'NodeId',identity=kind==='question'?m.question.id:m.nodeId;
  const [newer]=await this.db.query(`SELECT Id FROM GrowingPhysicsMedia WHERE UnitId=?1 AND ${field}=?2 AND Kind=?4 AND Ready=1 AND rowid>(SELECT rowid FROM GrowingPhysicsMedia WHERE Id=?3)`,[m.unitId,identity,id,kind]);
  if(newer)fail(409,'已有更新版本，不能回退。');
  const [,published]=await this.db.batch([{sql:`UPDATE GrowingPhysicsMedia SET Ready=0 WHERE UnitId=?1 AND ${field}=?2 AND Kind=?4 AND rowid<=(SELECT rowid FROM GrowingPhysicsMedia WHERE Id=?3)`,params:[m.unitId,identity,id,kind]},{sql:`UPDATE GrowingPhysicsMedia SET Ready=1 WHERE Id=?1 AND NOT EXISTS(SELECT 1 FROM GrowingPhysicsMedia n WHERE n.UnitId=?2 AND n.${field}=?3 AND n.Kind=?4 AND n.Ready=1 AND n.rowid>(SELECT rowid FROM GrowingPhysicsMedia WHERE Id=?1)) RETURNING Id`,params:[id,m.unitId,identity,kind]}]);
  if(!published.length)fail(409,'已有更新版本，不能回退。');
  return {id,ready:true};
 }
 private async state(m:any,student:string){
  const [r]=await this.db.query<any>('SELECT WrongCount AS wrongCount,Correct AS correct,LastAnswer AS lastAnswer FROM GrowingPhysicsMediaState WHERE StudentId=?1 AND UnitId=?2 AND QuestionId=?3 AND ContentHash=?4',[student,m.unitId,m.question.id,m.contentHash]);
  const legacy=await this.legacy(m,student),wrongCount=Math.max(r?.wrongCount||0,legacy.wrongCount),correct=!!r?.correct||legacy.correct;
  if(legacy.wrongCount>(r?.wrongCount||0)||legacy.correct&&!r?.correct)await this.db.query(`INSERT INTO GrowingPhysicsMediaState(StudentId,UnitId,QuestionId,ContentHash,WrongCount,Correct,LastAnswer,UpdatedAt) VALUES(?1,?2,?3,?4,?5,?6,?7,${nowSql}) ON CONFLICT(StudentId,UnitId,QuestionId,ContentHash) DO UPDATE SET WrongCount=max(WrongCount,excluded.WrongCount),Correct=max(Correct,excluded.Correct)`,[student,m.unitId,m.question.id,m.contentHash,wrongCount,Number(correct),r?.lastAnswer??legacy.lastAnswer]);
  return {wrongCount,correct,lastAnswer:r?.lastAnswer??legacy.lastAnswer,unlocked:correct||wrongCount>=2};
 }
 private async legacy(m:any,student:string){
  const empty={wrongCount:0,correct:false,lastAnswer:null as string|null};
  // A changed question never inherits an earlier version's unversioned application records.
  const [changed]=await this.db.query('SELECT Id FROM GrowingPhysicsMedia WHERE UnitId=?1 AND QuestionId=?2 AND ContentHash<>?3 LIMIT 1',[m.unitId,m.question.id,m.contentHash]);
  if(changed)return empty;
  const [doc]=await this.db.query<any>('SELECT Value AS value FROM GrowingDocuments WHERE StudentId=?1 AND Key=\'growing-physics-lessons-v1\'',[student]);
  let state:any;try{state=JSON.parse(doc?.value||'{}');}catch{return empty;}
  const q=m.question,source=state.sourcePractice?.[m.unitId];
  if(q.bankRevision){
   if(source?.revision!==q.bankRevision)return empty;
   const history=source.review?.questions?.[q.id];
   const drafts=Object.values(source.scopes||{}).map((s:any)=>s.drafts?.[q.id]).filter(Boolean) as any[];
   const last=drafts.find(d=>d.result&&!d.result.unanswered&&!d.result.needsReview);
   return {wrongCount:Math.max(0,Number(history?.wrongCount)||0),correct:history?.attempts?.some((a:any)=>a.verdict==='correct')||false,lastAnswer:last?normalizePhysicsAnswer(last.result.choice??last.result.text):null};
  }
  const topic=state.topics?.[m.nodeId],item=topic?.practiceFeedback?.[q.id]||topic?.practiceRound?.items?.find((r:any)=>r.id===q.id&&!r.sourceKey);
  const mistake=topic?.practiceMistakes?.[JSON.stringify([q.id,''])];
  return {wrongCount:Math.max(0,Number(mistake?.count)||0),correct:!!item&&!item.unanswered&&!item.needsReview&&item.passed===true,lastAnswer:item?.choice!=null?String(item.choice):null};
 }
 private async describe(row:Row,student:string){
  const m=row.manifest,s=await this.state(m,student),q=m.question;
  return {id:row.id,unitId:m.unitId,nodeId:m.nodeId,contentHash:m.contentHash,question:{id:q.id,prompt:q.prompt,type:q.type,options:q.options||[],diagram:q.diagram||'',source:q.source||null},state:s,...(s.unlocked?{answer:q.answer,explanation:q.explanation||''}:{})};
 }
 async lookup(data:any){
  const student=await new QuestionBank(this.db,this.user).authorize(data.studentId);
  if(!/^physics-8[ab]-\d{2}$/.test(data.unitId)||(!data.nodeId&&!data.questionId))fail(400,'缺少物理知识点或题目。');
  if(data.questionId&&!HASH.test(data.contentHash))fail(400,'缺少题目内容版本。');
  const rows=await this.db.query<any>("SELECT Id AS id,Ready AS ready,Manifest AS manifest FROM GrowingPhysicsMedia WHERE Ready=1 AND UnitId=?1 AND (?2 IS NULL OR NodeId=?2) AND (?3 IS NULL OR (QuestionId=?3 AND ContentHash=?4)) AND (?3 IS NOT NULL OR Kind='lesson') ORDER BY CASE Kind WHEN 'question' THEN 0 ELSE 1 END LIMIT 1",[data.unitId,data.nodeId||null,data.questionId||null,data.contentHash||null]);
  if(!rows.length)return {lesson:null};const row={...rows[0],manifest:JSON.parse(rows[0].manifest)};
  return {lesson:await this.describe(row,student)};
 }
 async attempt(id:string,data:any){
  const student=await new QuestionBank(this.db,this.user).authorize(data.studentId),row=await this.row(id),m=row.manifest,q=m.question;
  if(!row.ready||data.contentHash!==m.contentHash)fail(409,'讲解版本已更新，请重新打开。');
  if(q.type==='solution')fail(400,'请在原题入口完成批改，精讲不判定解答题正误。');
  if(typeof data.attemptId!=='string'||!/^[a-f0-9-]{36}$/i.test(data.attemptId))fail(400,'提交标识无效。');
  const answer=q.type==='choice'?(Number.isInteger(data.answer)&&data.answer>=0&&data.answer<q.options.length?String(data.answer):''):normalizePhysicsAnswer(data.answer);
  if(!answer||answer.length>2000)fail(400,'请先填写有效答案。');
  const legacy=await this.state(m,student);
  await this.db.query(`INSERT INTO GrowingPhysicsMediaState(StudentId,UnitId,QuestionId,ContentHash,WrongCount,Correct,LastAnswer,UpdatedAt) VALUES(?1,?2,?3,?4,?5,?6,?7,${nowSql}) ON CONFLICT(StudentId,UnitId,QuestionId,ContentHash) DO UPDATE SET WrongCount=max(WrongCount,excluded.WrongCount),Correct=max(Correct,excluded.Correct)`,[student,m.unitId,q.id,m.contentHash,legacy.wrongCount,Number(legacy.correct),legacy.lastAnswer]);
  const correct=q.type==='choice'?Number(answer)===q.answer:[q.answer,...(q.fillRule?.values||[])].some((x:string)=>normalizePhysicsAnswer(x)===answer);
  // One D1 transaction: request replay and the most recent equal draft do not count twice.
  const [inserted]=await this.db.batch([
   {sql:`INSERT INTO GrowingPhysicsMediaAttempts(StudentId,AttemptId,UnitId,QuestionId,ContentHash,Answer,Correct,CreatedAt) SELECT ?1,?2,?3,?4,?5,?6,?7,${nowSql} WHERE NOT EXISTS(SELECT 1 FROM GrowingPhysicsMediaState WHERE StudentId=?1 AND UnitId=?3 AND QuestionId=?4 AND ContentHash=?5 AND LastAnswer=?6) ON CONFLICT(StudentId,AttemptId) DO NOTHING RETURNING AttemptId`,params:[student,data.attemptId,m.unitId,q.id,m.contentHash,answer,Number(correct)]},
   {sql:`INSERT INTO GrowingPhysicsMediaState(StudentId,UnitId,QuestionId,ContentHash,WrongCount,Correct,LastAnswer,UpdatedAt) SELECT ?1,?2,?3,?4,?5,?6,?7,${nowSql} WHERE changes()>0 ON CONFLICT(StudentId,UnitId,QuestionId,ContentHash) DO UPDATE SET WrongCount=WrongCount+excluded.WrongCount,Correct=max(Correct,excluded.Correct),LastAnswer=excluded.LastAnswer,UpdatedAt=excluded.UpdatedAt`,params:[student,m.unitId,q.id,m.contentHash,Number(!correct),Number(correct),answer]}
  ]);
  return {...await this.describe(row,student),submitted:inserted.length>0,verdict:correct?'correct':'incorrect'};
 }
 async file(id:string,mode:Mode,request:Request){
  const params=new URL(request.url).searchParams,student=await new QuestionBank(this.db,this.user).authorize(params.get('studentId')),row=await this.row(id),m=row.manifest;
  if(!row.ready||params.get('contentHash')!==m.contentHash)fail(409,'讲解版本已更新，请重新打开。');
  if(!m[mode])fail(404,'此讲解没有该资源。');
  if(mode==='solution'&&!(await this.state(m,student)).unlocked)fail(403,'答对或两次有效错误后解锁精讲。');
  const meta=m[mode],headers=new Headers({'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':mediaCsp,'Accept-Ranges':'bytes'});
  let start=0,end=meta.sizeBytes-1,partial=false;const range=request.headers.get('Range');
  if(range){const r=/^bytes=(\d*)-(\d*)$/.exec(range);if(!r||!r[1]&&!r[2])return new Response(null,{status:416});start=r[1]?Number(r[1]):Math.max(0,meta.sizeBytes-Number(r[2]));end=r[1]&&r[2]?Math.min(end,Number(r[2])):end;if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=meta.sizeBytes)return new Response(null,{status:416});partial=true;headers.set('Content-Range',`bytes ${start}-${end}/${meta.sizeBytes}`);}
  const obj=await this.storage().get(key(id,mode),partial?{range:{offset:start,length:end-start+1}}:undefined);
  if(!obj||obj.size!==meta.sizeBytes||obj.customMetadata?.sha256!==meta.sha256)fail(409,'讲解文件缺失，请重新上传。');
  headers.set('Content-Length',String(end-start+1));return new Response(obj!.body,{status:partial?206:200,headers});
 }
}
