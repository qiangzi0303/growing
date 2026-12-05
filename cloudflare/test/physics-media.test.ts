import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {connect,Store,type Database} from '../src/database';
import {hash} from '../src/auth';
import {createHandler,type Env} from '../src/index';
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,script:'export default {fetch(){return new Response("ok")}}',compatibilityDate:'2026-10-22',d1Databases:['DB'],r2Buckets:['MEDIA']}));
let db:Database,env:Env;const handler=createHandler(()=>db);
const ids={admin:'20000000-0000-4000-8000-000000000001',student:'20000000-0000-4000-8000-000000000002',other:'20000000-0000-4000-8000-000000000003'};
const tokens={admin:'a'.repeat(64),student:'b'.repeat(64),other:'c'.repeat(64)};
const bytes=new TextEncoder().encode('<!doctype html><html><body>Physics test media</body></html>');
const resource={sizeBytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};let serial=0;
async function call(path:string,method='GET',data?:any,who:keyof typeof tokens|'none'='student',headers:Record<string,string>={}){
 return handler(new Request('https://example.test/api'+path,{method,headers:{'X-Growing-Client':'1',...(who==='none'?{}:{Authorization:'Bearer '+tokens[who]}),...headers},body:data===undefined?undefined:data instanceof Uint8Array?data:JSON.stringify(data)}),env,{waitUntil(){}});
}
async function json(response:Response){const data=await response.json() as any;assert.equal(response.status,200,JSON.stringify(data));return data;}
async function make(extra:any={}){const nodeId='phy-test-'+(++serial),data={unitId:'physics-8a-04',nodeId,question:{id:nodeId+'-q',type:'choice',prompt:'判断状态变化',options:['液化','升华','凝华','熔化'],answer:1,explanation:'由固态直接变成气态'},concept:resource,solution:resource,...extra};const row=await json(await call('/admin/physics-media','POST',data,'admin'));return {row,data};}
async function publish(row:any){for(const mode of ['concept','solution'])await json(await call('/admin/physics-media/'+row.id+'/'+mode,'PUT',bytes,'admin'));await json(await call('/admin/physics-media/'+row.id+'/publish','POST',{},'admin'));}
const url=(r:any,mode='solution',student=ids.student)=>'/physics-media/'+r.id+'/'+mode+'?studentId='+student+'&contentHash='+r.manifest.contentHash;
const attempt=(r:any,answer:any,attemptId=randomUUID())=>call('/physics-media/'+r.id+'/attempt','POST',{studentId:ids.student,contentHash:r.manifest.contentHash,attemptId,answer});
before(async()=>{db=connect(await mf.getD1Database('DB'));env={RESOURCE_FILES:await mf.getR2Bucket('MEDIA')} as unknown as Env;for(const f of (await readdir(new URL('../migrations/',import.meta.url))).filter(f=>f.endsWith('.sql')).sort()){for(const sql of (await readFile(new URL('../migrations/'+f,import.meta.url),'utf8')).replace(/^\s*--.*$/gm,'').split(';').map(s=>s.trim()).filter(Boolean))await db.query(sql);}
 const store=new Store(db);for(const name of Object.keys(ids) as (keyof typeof ids)[]){await store.register({id:ids[name],username:name,displayName:name,role:'Student',roleConfirmed:1,passwordHash:'test'});await store.createSession(await hash(tokens[name]),ids[name],new Date(Date.now()+86400000).toISOString(),'test','Student');}await db.query('INSERT INTO GrowingAdministrators(UserId) VALUES(?1)',[ids.admin]);});
after(()=>mf.dispose());
test('physics upload, login, account scope and answer-free discovery',async()=>{const {row,data}=await make();assert.equal((await call('/admin/physics-media','POST',data)).status,403);assert.equal((await call('/physics-media/lookup','POST',{unitId:data.unitId,nodeId:data.nodeId},'none')).status,401);assert.equal((await call('/admin/physics-media/'+row.id+'/publish','POST',{},'admin')).status,409);assert.equal((await call('/admin/physics-media/'+row.id+'/concept','PUT',new Uint8Array(bytes.length),'admin')).status,400);await publish(row);const found=await json(await call('/physics-media/lookup','POST',{studentId:ids.student,unitId:data.unitId,nodeId:data.nodeId}));assert.equal(found.lesson.question.answer,undefined);assert.equal(found.lesson.answer,undefined);assert.equal((await call(url(row),'GET')).status,403);assert.equal((await call(url(row,'concept'),'GET')).status,200);assert.equal((await call(url(row,'concept',ids.other),'GET')).status,404);});
test('empty and repeated drafts do not count; second distinct error immediately unlocks; replay is idempotent',async()=>{const {row}=await make();await publish(row);assert.equal((await attempt(row,null)).status,400);assert.equal((await attempt(row,'')).status,400);const id=randomUUID();let r=await json(await attempt(row,0,id));assert.equal(r.state.wrongCount,1);assert.equal(r.state.unlocked,false);r=await json(await attempt(row,0));assert.equal(r.submitted,false);assert.equal(r.state.wrongCount,1);r=await json(await attempt(row,2));assert.equal(r.state.unlocked,true);assert.equal(r.state.wrongCount,2);r=await json(await attempt(row,0,id));assert.equal(r.state.wrongCount,2);assert.equal(r.submitted,false);assert.equal((await call(url(row))).status,200);assert.equal((await call(url(row,'solution',ids.other),'GET',undefined,'other')).status,403);const range=await call(url(row),'GET',undefined,'student',{Range:'bytes=0-14'});assert.equal(range.status,206);assert.equal((await range.arrayBuffer()).byteLength,15);assert.match(range.headers.get('Cache-Control')||'',/no-store/);});
test('first correct answer opens immediately; changing content expires old links and attempts',async()=>{const {row,data}=await make();await publish(row);assert.equal((await json(await attempt(row,1))).state.unlocked,true);const newer=await json(await call('/admin/physics-media','POST',{...data,question:{...data.question,prompt:'更新后的题面',answer:2}},'admin'));await publish(newer);assert.equal((await call(url(row))).status,409);assert.equal((await call(url(newer))).status,403);assert.equal((await attempt(row,1)).status,409);assert.equal((await call('/admin/physics-media/'+row.id+'/publish','POST',{},'admin')).status,409);});
test('fill aliases normalize whitespace and delimiters without counting equivalent drafts twice',async()=>{const {row}=await make({question:{id:'fill-q',type:'fill',prompt:'吸放热；温度',options:[],answer:'吸收；不变',fillRule:{values:['吸热；不变']}}});await publish(row);assert.equal((await json(await attempt(row,'放出 ， 升高'))).state.wrongCount,1);assert.equal((await json(await attempt(row,'放出;升高'))).state.wrongCount,1);assert.equal((await json(await attempt(row,'吸热；不变'))).state.unlocked,true);});
test('legacy current bank records unlock across source and lesson entries without changing grades',async()=>{const {row,data}=await make({question:{id:'legacy-q',type:'choice',prompt:'旧记录',options:['A','B','C'],answer:0,bankRevision:'physics-test-1'}});await publish(row);const value=JSON.stringify({topics:{},sourcePractice:{[data.unitId]:{revision:'physics-test-1',review:{questions:{'legacy-q':{wrongCount:2,attempts:[{id:'one',verdict:'incorrect'},{id:'two',verdict:'incorrect'}]}}},scopes:{}}}});await db.query("INSERT INTO GrowingDocuments(StudentId,Key,Value,Revision,UpdatedAt) VALUES(?1,'growing-physics-lessons-v1',?2,1,'2026-12-05') ON CONFLICT(StudentId,Key) DO UPDATE SET Value=excluded.Value",[ids.student,value]);assert.equal((await call(url(row))).status,200);const found=await json(await call('/physics-media/lookup','POST',{studentId:ids.student,unitId:data.unitId,questionId:'legacy-q',contentHash:row.manifest.contentHash}));assert.equal(found.lesson.state.unlocked,true);const [saved]=await db.query<any>("SELECT Value AS value FROM GrowingDocuments WHERE StudentId=?1 AND Key='growing-physics-lessons-v1'",[ids.student]);assert.equal(saved.value,value);});

async function questionMedia(id:string,nodeId:string,extra:any={}){
 const {row,data}=await make({kind:'question',nodeId,concept:undefined,question:{id,type:'choice',prompt:'本题原始条件',options:['甲','乙','丙'],answer:1,...extra}});
 await json(await call('/admin/physics-media/'+row.id+'/solution','PUT',bytes,'admin'));
 await json(await call('/admin/physics-media/'+row.id+'/publish','POST',{},'admin'));
 return {row,data};
}
test('independent questions coexist under a node, without replacing its lesson or exposing a concept',async()=>{
 const lesson=await make();await publish(lesson.row);
 const a=await questionMedia('separate-a',lesson.data.nodeId),b=await questionMedia('separate-b',lesson.data.nodeId);
 for(const item of [a,b]){const found=await json(await call('/physics-media/lookup','POST',{studentId:ids.student,unitId:item.data.unitId,questionId:item.data.question.id,contentHash:item.row.manifest.contentHash}));assert.equal(found.lesson.id,item.row.id);assert.equal((await call(url(item.row,'concept'))).status,404);assert.equal((await call(url(item.row))).status,403);}
 const node=await json(await call('/physics-media/lookup','POST',{studentId:ids.student,unitId:lesson.data.unitId,nodeId:lesson.data.nodeId}));assert.equal(node.lesson.id,lesson.row.id);
 await json(await attempt(a.row,1));assert.equal((await call(url(a.row))).status,200);assert.equal((await call(url(b.row))).status,403);
 const newer=await questionMedia('separate-a',lesson.data.nodeId,{prompt:'已修改原题'});
 assert.equal((await call(url(a.row))).status,409);assert.equal((await call(url(newer.row))).status,403);assert.equal((await call(url(b.row))).status,403);
 assert.equal((await call('/admin/physics-media/'+a.row.id+'/publish','POST',{},'admin')).status,409);
});
test('subjective questions cannot self-grade; pending results do not unlock and reviewed records do',async()=>{
 const {row,data}=await questionMedia('experiment-q','phy-experiment',{type:'solution',options:[],answer:'控制变量',bankRevision:'experiment-rev'});
 assert.equal((await attempt(row,'随便一个答案')).status,400);
 const value={sourcePractice:{[data.unitId]:{revision:'experiment-rev',review:{questions:{'experiment-q':{wrongCount:0,attempts:[{verdict:'needs-review'}]}}},scopes:{}}}};
 const save=()=>db.query("INSERT INTO GrowingDocuments(StudentId,Key,Value,Revision,UpdatedAt) VALUES(?1,'growing-physics-lessons-v1',?2,1,'2026-12-05') ON CONFLICT(StudentId,Key) DO UPDATE SET Value=excluded.Value",[ids.student,JSON.stringify(value)]);
 await save();assert.equal((await call(url(row))).status,403);
 value.sourcePractice[data.unitId].review.questions['experiment-q'].attempts=[{verdict:'correct'}];await save();assert.equal((await call(url(row))).status,200);
 assert.equal((await call(url(row,'solution',ids.other),'GET',undefined,'other')).status,403);
});
