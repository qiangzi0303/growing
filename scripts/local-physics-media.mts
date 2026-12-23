/** Loopback-only, isolated D1/R2 classroom preview. Never connects to production. */
import {createServer} from 'node:http';
import {existsSync} from 'node:fs';
import {readFile,readdir,mkdir} from 'node:fs/promises';
import {resolve,dirname,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes,createHash} from 'node:crypto';
import {Readable} from 'node:stream';
import {Miniflare,convertV4MiniflareOptions} from '../cloudflare/node_modules/miniflare/dist/src/index.js';
import {connect,Store} from '../cloudflare/src/database.ts';
import {hash} from '../cloudflare/src/auth.ts';
import {createHandler} from '../cloudflare/src/index.ts';
import {PhysicsMedia} from '../cloudflare/src/physics-media.ts';
import {conceptPackage} from './physics-concept-package.mjs';
import {importLocalMathMedia} from './local-math-question-media.mts';
import {trialManifest} from '../cloudflare/src/trial-question-boundary.ts';
const classroom=process.argv.includes('--classroom'),questionPreview=classroom||process.argv.includes('--questions');
const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const root=existsSync(resolve(repo,'../一键提交发布.bat')) && existsSync(resolve(repo,'../app-design/student-pages.js')) ? dirname(repo) : repo;
const lessons=resolve(root,'物理/知识点视频'),assets=resolve(repo,'app/src/main/assets/web'),work=resolve(root,classroom?'.nmai/local-course-media':questionPreview?'.nmai/tmp/physics-question-media/classroom':'.nmai/tmp/physics-media-preview');
await mkdir(work,{recursive:true});
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:'export default {fetch(){return new Response("ok")}}',compatibilityDate:'2026-10-22',d1Databases:['DB'],r2Buckets:['MEDIA'],d1Persist:resolve(work,'d1'),r2Persist:resolve(work,'r2')}));
const db=connect(await mf.getD1Database('DB')),bucket=await mf.getR2Bucket('MEDIA');
// Migrations are tracked locally, so restarts preserve only this preview's own records.
await db.query('CREATE TABLE IF NOT EXISTS LocalPreviewMigrations(Name TEXT PRIMARY KEY)');
for(const name of (await readdir(resolve(repo,'cloudflare/migrations'))).filter(n=>n.endsWith('.sql')).sort()){
 if((await db.query('SELECT Name FROM LocalPreviewMigrations WHERE Name=?1',[name])).length)continue;
 for(const sql of (await readFile(resolve(repo,'cloudflare/migrations',name),'utf8')).replace(/^\s*--.*$/gm,'').split(';').map(s=>s.trim()).filter(Boolean))await db.query(sql);
 await db.query('INSERT INTO LocalPreviewMigrations(Name) VALUES(?1)',[name]);
}
// This isolated preview uses the current classroom bank, including records from
// other physics chapters. Install its validation manifest without running the
// production reset/migration, which would rewrite existing student records.
if(questionPreview){
 if(!trialManifest.ready)throw Error('本地课堂试点题库清单尚未就绪。');
 const manifest=JSON.stringify(trialManifest);
 await db.query('INSERT INTO GrowingTrialQuestionBanks(Version,Manifest,Fingerprint,ActivatedAt,ActorId) VALUES(?1,?2,?3,?4,?5) ON CONFLICT(Version) DO NOTHING',[trialManifest.version,manifest,createHash('sha256').update(manifest).digest('hex'),new Date().toISOString(),'local-media-preview']);
}
const store=new Store(db),students=['30000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000002'],tokens=[randomBytes(32).toString('hex'),randomBytes(32).toString('hex')];
for(let i=0;i<2;i++){
 if(!(await db.query('SELECT Id FROM GrowingUsers WHERE Id=?1',[students[i]])).length)await store.register({id:students[i],username:'local_physics_'+i,displayName:'本地验收'+(i+1),role:'Student',roleConfirmed:1,passwordHash:'isolated-local-preview'});
 await store.createSession(await hash(tokens[i]),students[i],new Date(Date.now()+86400000).toISOString(),'isolated-local-preview','Student');
}
const admin={id:students[0],username:'local-author',displayName:'本地导入',role:'Admin' as const,roleConfirmed:1,passwordHash:''};
const media=new PhysicsMedia(db,admin,bucket as any);
const lessonReceipts=[];
for(const unitId of (await readdir(lessons)).filter(n=>/^physics-8[ab]-\d{2}$/.test(n))){
 const unit=resolve(lessons,unitId);
 for(const node of (await readdir(unit)).filter(n=>n.startsWith('phy-'))){
 // Thermal lessons predate per-node verification files and were already accepted.
 if(unitId!=='physics-8a-04'){
  let verification;try{verification=JSON.parse(await readFile(resolve(unit,node,'v1/verification.json'),'utf8'));}catch(e:any){if(e.code==='ENOENT')continue;throw e;}
  if(verification.status!=='verified-local')continue;
 }
 const folder=resolve(unit,node,'v1/packaged'),manifest=JSON.parse(await readFile(resolve(folder,'manifest.json'),'utf8'));
 const concept=await conceptPackage(root,folder,manifest),row=await media.register(manifest);
 if(!row.ready){for(const mode of ['concept','solution'] as const)await media.upload(row.id,mode,new Request('http://localhost/upload',{method:'PUT',body:await readFile(mode==='concept'?concept:resolve(folder,'solution.html'))}));await media.publish(row.id);}
 lessonReceipts.push({unitId,nodeId:node,questionId:manifest.question.id,id:row.id,ready:true});
 console.log(node+': local media ready');
 }
}
const {writeFile}=await import('node:fs/promises');await writeFile(resolve(work,'lesson-receipts.json'),JSON.stringify(lessonReceipts,null,2));
if(questionPreview){
 const imports=JSON.parse(await readFile(resolve(root,'物理/题目讲解/physics-8a-04/imports.json'),'utf8')),receipts=[];
 // Import additional question artifacts only after their individual local checks.
 let additional=[];try{additional=JSON.parse(await readFile(resolve(root,'物理/题目讲解/remaining-units/imports.json'),'utf8'));}catch(e:any){if(e.code!=='ENOENT')throw e;}
 for(const item of additional){
  const verification=JSON.parse(await readFile(resolve(root,item.verificationManifest),'utf8'));
  if(verification.status==='verified-local'&&verification.questionId===item.questionId&&verification.artifact===item.artifact)imports.push(item);
 }
 for(const item of imports){const manifest=JSON.parse(await readFile(resolve(root,item.manifest),'utf8')),row=await media.register(manifest);if(!row.ready){await media.upload(row.id,'solution',new Request('http://localhost/upload',{method:'PUT',body:await readFile(resolve(root,item.artifact))}));await media.publish(row.id);}receipts.push({questionId:item.questionId,id:row.id,ready:true});}
 const {writeFile}=await import('node:fs/promises');await writeFile(resolve(work,'receipts.json'),JSON.stringify(receipts,null,2));console.log(receipts.length+' independent question videos ready in local D1/R2');
}
const handler=createHandler(()=>db),port=classroom?62966:questionPreview?62965:62963;
if(classroom){
 const receipts=await importLocalMathMedia(root,db,admin,bucket);
 await writeFile(resolve(work,'math-question-receipts.json'),JSON.stringify(receipts,null,2));
 console.log(receipts.length+' published math question packages ready in local D1/R2');
}
const localSessions=new Map<string,Promise<void>>();
async function classroomSession(key:string){
 const digest=createHash('sha256').update(key).digest('hex'),id=[digest.slice(0,8),digest.slice(8,12),'4'+digest.slice(13,16),'8'+digest.slice(17,20),digest.slice(20,32)].join('-');
 if(!localSessions.has(digest)){
  const pending=(async()=>{if(!(await db.query('SELECT Id FROM GrowingUsers WHERE Id=?1',[id])).length)await store.register({id,username:'local_'+digest.slice(0,18),displayName:'本机学习',role:'Student',roleConfirmed:1,passwordHash:'local-only'});await db.query('INSERT INTO GrowingSessions(TokenHash,UserId,ExpiresAt) VALUES(?1,?2,?3) ON CONFLICT(TokenHash) DO UPDATE SET ExpiresAt=excluded.ExpiresAt WHERE UserId=excluded.UserId',[await hash(key),id,new Date(Date.now()+86400000*30).toISOString()]);})();
  localSessions.set(digest,pending);pending.catch(()=>localSessions.delete(digest));
 }
 await localSessions.get(digest);
}
const contextScript=`
// Injected only by the isolated local preview server, never shipped in app assets.
window.GrowingQuestionAttempts=window.GrowingQuestionAttempts||{};
window.GrowingQuestionAttempts.context=async()=>{
 const index=Number(sessionStorage.getItem('physics-preview-account')||0)===1?1:0;
 const studentId=${JSON.stringify(students)}[index],token=${JSON.stringify(tokens)}[index];
 const active=()=>((Number(sessionStorage.getItem('physics-preview-account')||0)===1?1:0)===index);
 const request=async(path,options={})=>{if(!active())throw Error('学习账号已切换。');const response=await fetch('/api'+path,{...options,cache:'no-store',headers:{'X-Growing-Client':'1','Content-Type':'application/json',Authorization:'Bearer '+token}});if(!active())throw Error('学习账号已切换。');if(!response.ok)throw Error((await response.json()).error);return response;};
 const flush=async()=>{
  if(!${questionPreview})return;
  const value=localStorage.getItem('growing-physics-lessons-v1');if(!value)return;
  const run=async()=>{if(!active())throw Error('账号已切换');const docs=await(await request('/student/state')).json(),previous=docs.find(d=>d.key==='growing-physics-lessons-v1');if(previous?.value===value)return;await request('/student/state/growing-physics-lessons-v1',{method:'PUT',body:JSON.stringify({value,revision:previous?.revision||0})});};
  const pending=(window.__physicsPreviewSync||Promise.resolve()).then(run,run);window.__physicsPreviewSync=pending;await pending;
 };
 return {studentId,active,flush,api:async(path,options)=> (await request(path,options)).json(),mediaFile:async(path,{signal}={})=>(await request(path,{signal})).blob()};
};`;
const types:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.mp3':'audio/mpeg'};
const server=createServer(async(req,res)=>{try{
 const host=req.headers.host;if(![`127.0.0.1:${port}`,`localhost:${port}`].includes(host||'')||(req.headers.origin&&req.headers.origin!=='http://'+host)||!['same-origin','none',undefined].includes(req.headers['sec-fetch-site'] as any)){res.writeHead(403);res.end();return;}
 const url=new URL(req.url||'/','http://'+host);
 if(classroom&&url.pathname==='/health'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({service:'growing-local-course-media',version:1}));return;}
 if(url.pathname.startsWith('/api/')){
  if(classroom){
   const key=req.headers['x-local-classroom-key'];
   if(typeof key!=='string'||! /^[a-f0-9]{64}$/.test(key)||!/^\/api\/(?:physics-media(?:\/|$)|question-bank\/media\/(?:lookup$|[a-f0-9]{64}\/file$)|student\/state(?:\/|$))/.test(url.pathname)){res.writeHead(403,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'本机课堂身份或资源地址无效。'}));return;}
   await classroomSession(key);req.headers.authorization='Bearer '+key;delete req.headers['x-local-classroom-key'];
  }
  const limit=req.method==='PUT'&&url.pathname.startsWith('/api/student/state/')?2200000:100000;
  const chunks:Buffer[]=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>limit)throw Error('Request too large');chunks.push(chunk);}
  const request=new Request(url,{method:req.method,headers:req.headers as any,...(chunks.length?{body:Buffer.concat(chunks)}:{})});
  const response=await handler(request,{RESOURCE_FILES:bucket,AUTH_LIMITER:{limit:async()=>({success:true})}} as any,{waitUntil(){}});
  res.writeHead(response.status,Object.fromEntries(response.headers));if(response.body)Readable.fromWeb(response.body as any).pipe(res);else res.end();return;
 }
 if(classroom){res.writeHead(404);res.end();return;}
 if(url.pathname==='/'){res.writeHead(302,{Location:'/app-design/physics-course.html?chapter=physics-8a-04&node=phy-temperature'});res.end();return;}
 const relative=decodeURIComponent(url.pathname).replace(/^\//,''),path=resolve(assets,relative);
 if(!path.startsWith(assets+sep)||relative.split('/').some(p=>p.startsWith('.'))||relative.includes('\\')){res.writeHead(404);res.end();return;}
 let body=await readFile(path);if(path.endsWith(sep+'question-attempts.js'))body=Buffer.from(body.toString('utf8')+contextScript);
 res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
 }catch(e:any){if(classroom)console.error(String(e?.message||'Local media error').replace(/[a-f0-9]{32,}/gi,'[redacted]'));res.writeHead(e.code==='ENOENT'?404:500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.code==='ENOENT'?'File not found':'Local preview request failed'}));}});
server.listen(port,'127.0.0.1',()=>console.log('Integrated local classroom: http://127.0.0.1:'+port+'/'));
process.on('SIGINT',()=>{server.close();mf.dispose().then(()=>process.exit());});
