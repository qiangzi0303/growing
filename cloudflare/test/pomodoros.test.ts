import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { connect, type Database } from '../src/database';
import { Pomodoros } from '../src/pomodoros';
import { createHandler, type Env } from '../src/index';
import { createRequire } from 'node:module';
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:'export default {fetch(){return new Response("ok")}}',compatibilityDate:'2026-10-22',d1Databases:['DB']}));
let db:Database, service:Pomodoros;
const at=Date.parse('2026-11-01T10:00:00Z');
const round=(extra:object={})=>({id:'round-1',index:0,nodeId:'node',nodeTitle:'测试',phase:'learning',createdAt:at,lastAt:at+60000,elapsedMs:60000,pauseMs:0,pausedAt:null,endedAt:null,items:[],...extra});
const payload=(r:any)=>({records:[{subject:'math',unitId:'math-8a-01',round:r}]});
before(async()=>{
 db=connect(await mf.getD1Database('DB') as unknown as D1Database);
 for(const f of (await readdir(new URL('../migrations/',import.meta.url))).filter(f=>f.endsWith('.sql')).sort()) await db.batch((await readFile(new URL('../migrations/'+f,import.meta.url),'utf8')).replace(/--[^\n]*/g,'').split(';').map(s=>s.trim()).filter(Boolean).map(sql=>({sql})));
 await db.query(`INSERT INTO GrowingUsers(Id,Username,NormalizedName,DisplayName,PasswordHash,Role,CreatedAt) VALUES ('student','student','STUDENT','student','x','Student','2026-11-01')`);
 service=new Pomodoros(db);
});
after(async()=>{await mf.dispose();});
test('independent records merge retries, terminal states and late items without state regression',async()=>{
 assert.deepEqual(await service.upload('student',payload(round())),{accepted:['math-8a-01/round-1']});
 await service.upload('student',payload(round({phase:'stopped',endedAt:at+60000})));
 await service.upload('student',payload(round({items:[{id:'q',title:'题',kind:'question',detail:'已批改',status:'correct',at:at+1000,updatedAt:at+2000,score:10}]})));
 await service.upload('student',payload(round({lastAt:at+30000,elapsedMs:30000})));
 const report=await service.daily('student','2026-11-01','all');
 assert.equal(report.records.length,1); assert.equal(report.records[0].status,'stopped'); assert.equal(report.records[0].elapsedMs,60000); assert.equal(report.records[0].items[0].score,10);
 assert.equal((await service.daily('other','2026-11-01','all')).records.length,0);
});
test('invalid batches are rejected before any writes and dates/subjects validated',async()=>{
 await assert.rejects(()=>service.upload('student',{records:[{subject:'math',unitId:'math-8a-01',round:round({id:'new'})},{subject:'bad'}]}));
 assert.equal((await service.daily('student','2026-11-01','all')).records.length,1);
 await assert.rejects(()=>service.daily('student','2026-02-30','all'));
 await assert.rejects(()=>service.daily('student','2026-11-01','bad'));
});
test('concurrent uploads preserve independent items and overlapping time is not doubled',async()=>{
 const item=(id:string)=>({id,title:id,kind:'read',detail:'',at:at+100});
 await Promise.all(['a','b'].map(id=>service.upload('student',payload(round({id:'concurrent',items:[item(id)]})))));
 const report=await service.daily('student','2026-11-01','math');
 assert.equal(report.records.find(r=>r.id==='concurrent').items.length,2);
 assert.equal(report.summary.learningMs,60000);
 assert.ok(report.warnings.some(w=>w.includes('重叠')));
});
test('HTTP routes authorize students, bound parents and administrators, and bound body sizes',async()=>{
 const handler=createHandler(()=>db);
 const env={AUTH_LIMITER:{limit:async()=>({success:true})},ASSETS:{fetch:async()=>new Response('asset')}} as unknown as Env;
 const call=(path:string,token?:string,data?:any)=>handler(new Request('https://learn.test/api'+path,{method:data===undefined?'GET':'POST',headers:{'Content-Type':'application/json','X-Growing-Client':'1',...(token?{Authorization:'Bearer '+token}:{})},...(data===undefined?{}:{body:JSON.stringify(data)})}),env,{waitUntil(){}});
 const register=async(role='Student')=>{const res=await call('/auth/register',undefined,{username:'pom_'+crypto.randomUUID().replaceAll('-','').slice(0,12),displayName:'番茄测试',password:'Test-Pomodoro-123!',role});assert.equal(res.status,200,await res.clone().text());return await res.json() as any;};
 const s=await register(),p=await register('Parent'),a=await register();
 const url='/parent/children/'+s.user.id+'/pomodoros?day=2026-11-01';
 assert.equal((await call('/student/pomodoros',undefined,payload(round()))).status,401);
 assert.equal((await call('/student/pomodoros',p.token,payload(round()))).status,403);
 assert.equal((await call('/student/pomodoros',s.token,payload(round()))).status,200);
 assert.equal((await call(url,p.token)).status,404);
 await db.query('INSERT INTO GrowingFamilyLinks(ParentId,StudentId,CreatedAt) VALUES (?1,?2,?3)',[p.user.id,s.user.id,new Date().toISOString()]);
 assert.equal((await call(url,p.token)).status,200);
 await db.query('INSERT INTO GrowingAdministrators(UserId) VALUES (?1)',[a.user.id]);
 assert.equal((await call('/admin/students/'+s.user.id+'/pomodoros?day=2026-11-01',a.token)).status,200);
 assert.equal((await call('/student/pomodoros',s.token,{records:Array(21).fill(payload(round()).records[0])})).status,400);
 assert.equal((await call('/student/pomodoros',s.token,{padding:'x'.repeat(1000001)})).status,413);
 await db.query('DELETE FROM GrowingFamilyLinks WHERE ParentId=?1',[p.user.id]);
 assert.equal((await call(url,p.token)).status,404);
});
test('real math, physics and English engine snapshots upload through pause, finish and late grading',async()=>{
 const require=createRequire(import.meta.url),M=require('../../app/src/main/assets/web/app-design/math-pomodoro.js'),E=require('../../app/src/main/assets/web/app-design/english-pomodoro.js');
 for(const subject of ['math','physics']){
  const unitId=subject+'-8a-02',send=(s:any)=>service.upload('student',{records:s.rounds.map((round:any)=>({subject,unitId,round}))});
  let s=M.start(undefined,unitId,at,{nodeId:'node',nodeTitle:'真实引擎'});await send(s);
  s=M.pause(s,unitId,at+1000);await send(s);s=M.resume(s,unitId,at+2000);await send(s);
  s=M.advance(s,unitId,at+1501000);await send(s);s=M.skipBreak(s,unitId,at+1501000);await send(s);
  s=M.record(s,unitId,at+2000000,{id:'grade',nodeId:'node',title:'晚到批改',kind:'question',status:'correct',detail:'10分',score:10,updatedAt:at+2000000},s.rounds[0].id);await send(s);
 }
 const unitId='english-8a-02',send=(s:any)=>service.upload('student',{records:s.rounds.map((round:any)=>({subject:'english',unitId,round}))});
 let s=E.start(undefined,unitId,at);await send(s);s=E.pause(s,unitId,at+1000);await send(s);s=E.resume(s,unitId,at+2000);await send(s);
 s=E.complete(s,unitId,at+3000,{id:'word',kind:'word',title:'word',detail:'掌握',newWord:false});await send(s);
 s=E.advance(s,unitId,at+1801000);await send(s);
 s=E.start(s,unitId,at+1801000,{planRound:{id:'plan',title:'目标',kind:'words',targets:[{id:'t',eventId:'word:new',kind:'word',title:'new',newWord:true,review:false}]}});await send(s);
 s=E.advance(s,unitId,at+4801000);await send(s);
 const report=await service.daily('student','2026-11-01','english');assert.equal(report.records.length,2);assert.equal(report.records[1].status,'timeout');assert.equal(report.records[1].pausedMs,null);assert.equal(report.records[1].targets[0].done,false);
});
test('legacy English finished rounds retain durations beyond the modern 50 minute cap',async()=>{
 const E=createRequire(import.meta.url)('../../app/src/main/assets/web/app-design/english-pomodoro.js'),unitId='english-8a-03';
 let state=E.finish(E.start(undefined,unitId,at),unitId,at+1000);const r=state.rounds[0];r.elapsedMs=3600000;r.lastAt=at+3600000;r.finishedAt=r.lastAt;
 state=E.restore(state,unitId);
 await service.upload('student',{records:[{subject:'english',unitId,round:state.rounds[0]}]});
 assert.equal((await service.daily('student','2026-11-01','english')).records.find(r=>r.unitId===unitId).elapsedMs,3600000);
});
test('conflicting terminal snapshots preserve the longer complete timer in either upload order',async()=>{
 const M=createRequire(import.meta.url)('../../app/src/main/assets/web/app-design/math-pomodoro.js');
 for(const reverse of [false,true]){
  const unitId=reverse?'math-8a-04':'math-8a-03';
  const start=M.start(undefined,unitId,at,{nodeId:'node',nodeTitle:'终态冲突'});
  const full=M.record(M.advance(start,unitId,at+1500000),unitId,at+1500000,{id:'full',nodeId:'node',title:'完成学习',kind:'read',status:'read',detail:''},start.rounds[0].id).rounds[0];
  const stopped=M.record(M.finish(start,unitId,at+600000),unitId,at+1800000,{id:'late',nodeId:'node',title:'迟到批改',kind:'question',status:'correct',detail:'',score:10},start.rounds[0].id).rounds[0];
  for(const round of reverse?[stopped,full]:[full,stopped])await service.upload('student',{records:[{subject:'math',unitId,round}]});
  const result=(await service.daily('student','2026-11-01','math')).records.find(r=>r.unitId===unitId);
  assert.equal(result.status,'completed');assert.equal(result.elapsedMs,1500000);assert.equal(result.endedAt,at+1500000);assert.equal(result.pausedMs,0);
  assert.deepEqual(result.items.map((i:any)=>i.id).sort(),['full','late']);
 }
});
