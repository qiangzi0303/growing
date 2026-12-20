/* Discover only accepted media; no network, no generation/TTS, no deployment. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {mediaIdentity} from '../shared/question-media.mjs';
import {physicsHash} from '../shared/physics-media.mjs';
import {conceptPackage} from './physics-concept-package.mjs';
export const digest=b=>createHash('sha256').update(b).digest('hex');
export const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
export function mathQuestionMediaCatalog(items){
 return items.filter(i=>i.type==='math-question'&&i.manifest.identity&&!i.manifest.identity.studentId&&i.manifest.release!==false).map(({manifest:m})=>({
  unitId:m.identity.unitId,questionId:m.identity.questionId,contentHash:m.identity.contentHash,mode:m.mode
 }));
}
export function inside(root,p){
 const actual=fs.realpathSync(path.resolve(root,p)),rel=path.relative(fs.realpathSync(root),actual);
 if(!rel||rel==='..'||rel.startsWith('..'+path.sep)||path.isAbsolute(rel))throw Error('Media path escapes project');
 return actual;
}
function walk(dir,name){
 if(!fs.existsSync(dir))return [];
 return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isSymbolicLink()?[]:e.isDirectory()?walk(path.join(dir,e.name),name):name(e.name)?[path.join(dir,e.name)]:[]);
}
export function checkedFile(root,file,meta){
 const p=inside(root,file),bytes=fs.readFileSync(p);
 if(!Number.isSafeInteger(meta.sizeBytes)||meta.sizeBytes<1||meta.sizeBytes>100*1024*1024||bytes.length!==meta.sizeBytes||digest(bytes)!==meta.sha256)throw Error('Media file size/hash mismatch: '+file);
 return bytes;
}
export function embedLesson(html,lesson,version){
 const identity=JSON.stringify({type:'math-lesson-embed',nodeId:lesson.id,version});
 return html.replace(/<header class="video-heading">[\s\S]*?<\/header><nav class="unit-nav"[^>]*>[\s\S]*?<\/nav>/,'')
 .replace("group.addEventListener('keydown'","group?.addEventListener('keydown'")
 .replace('</head>','<style>body.pv{margin:0;padding:12px;min-height:0;height:auto;overflow:hidden}.shell{width:100%;max-width:100%;margin:0}.video-heading,.unit-nav,.viewing-hint{display:none!important}.ctrl{flex-wrap:wrap}.ctrl #bar{flex:1;min-width:100px}</style></head>')
 .replace('</body>',`<script>(()=>{
 const audio=document.getElementById('audio'),shell=document.querySelector('.shell');
 const send=(event,extra={})=>parent.postMessage({...${identity},event,...extra},'*');
 const pause=()=>{if(audio&&!audio.paused)document.getElementById('play')?.click();};
 addEventListener('message',e=>{if(e.source!==parent||e.data?.type!=='math-lesson-control')return;if(e.data.event==='pause')pause();if(e.data.event==='exit-fullscreen'){document.getElementById('exit-fullscreen')?.click();send('fullscreen',{active:false});}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
 audio?.addEventListener('play',()=>send('playing'));
 document.getElementById('fullscreen')?.addEventListener('click',()=>send('fullscreen',{active:true}));
 document.getElementById('exit-fullscreen')?.addEventListener('click',()=>send('fullscreen',{active:false}));
 if(shell)new ResizeObserver(()=>send('resize',{height:Math.ceil(document.body.getBoundingClientRect().height+24)})).observe(document.body);
 })();</script></body>`);
}
function save(file,data){fs.mkdirSync(path.dirname(file),{recursive:true});const text=JSON.stringify(data,null,2)+'\n';if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==text)fs.writeFileSync(file,text);}
export async function writeCatalogs(root,items){
 const repo=path.join(root,'growing');
 save(path.join(repo,'learning-ui/src/math-question-media-catalog.json'),mathQuestionMediaCatalog(items));
 save(path.join(repo,'learning-ui/src/math-lesson-video-catalog.json'),items.filter(i=>i.type==='math-lesson').map(i=>i.manifest));
 const lessons={},questions={};for(const item of items.filter(i=>i.type==='physics')){const m=item.manifest,entry={unitId:m.unitId,questionId:m.question.id,contentHash:await physicsHash(m.question)};if(m.kind==='question')questions[m.question.id]=entry;else lessons[m.nodeId]=entry;}
 save(path.join(repo,'learning-ui/src/physics-media-catalog.json'),lessons);save(path.join(repo,'learning-ui/src/physics-question-media-catalog.json'),questions);
}
export async function collect(root,{catalogs=false,manifests}={}){
 const selected=manifests?.map(p=>inside(root,p));
 const discover=(dir,name)=>selected?selected.filter(p=>{const rel=path.relative(dir,p);return rel&&!rel.startsWith('..')&&!path.isAbsolute(rel)&&name(path.basename(p));}):walk(dir,name);
 console.log('Media discovery: loading current question banks');
 const repo=path.join(root,'growing'),items=[],skipped=[],keys=new Map();
 const add=item=>{const key=JSON.stringify(item.key);const old=keys.get(key);if(old&&JSON.stringify(old.files)!==JSON.stringify(item.files))throw Error('Multiple accepted versions for '+key+'; retire the superseded manifest first');if(!old){keys.set(key,item);items.push(item);}};
 const context=vm.createContext({});
 for(const name of ['math-source-bank.js','thermal-source-bank.js','jiangnanhui-source-data.js','jiangnanhui-source-bank.js','trial-source-bank.js']){
  const file=path.join(repo,'app/src/main/assets/web/app-design',name);
  if(fs.existsSync(file))vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:name,timeout:10000});
 }
 const banks=new Map();
 const current=(unit,id)=>{if(!banks.has(unit))banks.set(unit,context.GrowingTrialSourceBank?.bank(unit)||context.GrowingMathSourceBank?.bank(unit)||context.GrowingThermalSourceBank?.bank(unit));return banks.get(unit)?.questions.find(q=>q.id===id);};
 console.log('Media discovery: verifying math question packages');
 for(const p of discover(path.join(root,'数学/题目讲解'),n=>n==='manifest.json')){
  const m=read(p);if(!m.identity||!m.entry||m.release===false)continue;
  if(!['pending-upload','ready','uploaded'].includes(m.status)||!['math','browser','portable'].every(k=>m.verification?.[k]==='passed')){skipped.push({file:path.relative(root,p),reason:'not-verified'});continue;}
  if(m.identity.studentId){skipped.push({file:path.relative(root,p),reason:'private-media-requires-admin-import'});continue;}
  const q=current(m.identity.unitId,m.identity.questionId);
  if(!q|| (await mediaIdentity(q,{unitId:m.identity.unitId})).contentHash!==m.identity.contentHash){skipped.push({file:path.relative(root,p),reason:'question-version-not-current'});continue;}
  const file=inside(root,path.resolve(path.dirname(p),m.entry));checkedFile(root,file,m);
  add({type:'math-question',key:['math-question',m.identity.unitId,m.identity.questionId,m.mode],manifest:m,files:{file:{path:path.relative(root,file),sha256:m.sha256,sizeBytes:m.sizeBytes}}});
 }
 console.log('Media discovery: verifying physics question packages; math accepted='+items.length);
 for(const p of discover(path.join(root,'物理/题目讲解'),n=>n==='manifest.json')){
  const m=read(p);if(m.subject!=='physics'||m.status!=='verified-local'||!m.artifact||m.reusedNode||m.release===false)continue;
  if(m.scope!=='public')throw Error('Private physics media is not supported by release');
  const upload=read(inside(root,m.uploadManifest||path.join(path.dirname(m.artifact),'upload.json'))),q=current(m.unitId,m.questionId);
  if(!q||await physicsHash(q)!==m.contentHash){skipped.push({file:path.relative(root,p),reason:'question-version-not-current'});continue;}
  if(upload.kind!=='question'||upload.unitId!==m.unitId||upload.question.id!==m.questionId||await physicsHash(upload.question)!==m.contentHash||upload.solution.sha256!==m.artifactSha256)throw Error('Physics identity mismatch: '+p);
  checkedFile(root,m.artifact,upload.solution);
  add({type:'physics',key:['physics-question',m.unitId,m.questionId],manifest:upload,files:{solution:{path:m.artifact,...upload.solution}}});
 }
 console.log('Media discovery: verifying physics lesson packages; accepted='+items.length);
 for(const p of discover(path.join(root,'物理/知识点视频'),n=>n==='manifest.json').filter(p=>path.basename(path.dirname(p))==='packaged')){
  const base=path.dirname(path.dirname(p)),m=read(p);
  if(m.release===false)continue;
  const vfile=['verification.json','delivery-verification.json'].map(n=>path.join(base,n)).find(fs.existsSync);
  if(!vfile||read(vfile).status!=='verified-local'){skipped.push({file:path.relative(root,p),reason:'not-verified'});continue;}
  const q=current(m.unitId,m.question.id);
  if(q&&await physicsHash(q)!==await physicsHash(m.question)){skipped.push({file:path.relative(root,p),reason:'question-version-not-current'});continue;}
  const concept=await conceptPackage(root,path.dirname(p),m);
  const files={};for(const mode of ['concept','solution']){const file=inside(root,mode==='concept'?concept:path.join(path.dirname(p),'solution.html'));checkedFile(root,file,m[mode]);files[mode]={path:path.relative(root,file),...m[mode]};}
  add({type:'physics',key:['physics-lesson',m.unitId,m.nodeId],manifest:m,files});
 }
 console.log('Media discovery: preparing math lesson packages; accepted='+items.length);
 for(const p of discover(path.join(root,'数学/知识点视频'),n=>/^manifest(?:-[\w-]+)?\.json$/.test(n))){
  const m=read(p);if(!m.lessons||m.release===false||!/^math-8[ab]-\d{2}$/.test(m.unitId))continue;
  for(const lesson of m.lessons){
   if(lesson.status!=='verified'&&m.status!=='local-verified-pending-integration'){skipped.push({file:path.relative(root,p),reason:'not-verified'});continue;}
   const source=inside(root,path.resolve(path.dirname(p),lesson.file)),meta=lesson.sha256?{sha256:lesson.sha256,sizeBytes:lesson.bytes}:m.files?.find(f=>f.path===lesson.file);
   if(!meta)throw Error('Missing knowledge video hash: '+p);
   const raw=checkedFile(root,source,{sha256:meta.sha256,sizeBytes:meta.sizeBytes??meta.bytes});
   const bytes=Buffer.from(embedLesson(raw.toString('utf8'),lesson,m.version)),sha256=digest(bytes);
   const target=path.join(root,'.nmai/tmp/media-release/blobs',sha256+'.html');fs.mkdirSync(path.dirname(target),{recursive:true});if(!fs.existsSync(target)||digest(fs.readFileSync(target))!==sha256)fs.writeFileSync(target,bytes);
   const entry={unitId:m.unitId,id:lesson.id,title:lesson.title,version:m.version,duration:lesson.duration,mediaId:sha256};
   add({type:'math-lesson',key:['math-lesson',m.unitId,lesson.id],manifest:entry,files:{concept:{path:path.relative(root,target),sha256,sizeBytes:bytes.length}}});
  }
 }
 items.sort((a,b)=>JSON.stringify(a.key).localeCompare(JSON.stringify(b.key)));
 if(catalogs)await writeCatalogs(root,items);
 return {schemaVersion:1,fingerprint:digest(JSON.stringify(items)),items,skipped};
}
