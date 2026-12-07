import {createHash,timingSafeEqual} from 'node:crypto';
import {HttpError,type Database,type User} from './database';
import {QuestionMedia} from './question-media';
import {PhysicsMedia} from './physics-media';
export interface MediaReleaseEnv {RESOURCE_FILES?:R2Bucket;MEDIA_PUBLISH_TOKEN?:string}
const sha=(b:string|Uint8Array)=>createHash('sha256').update(b).digest();
const fail=(code:number,message:string):never=>{throw new HttpError(code,message);};
async function bytes(request:Request,max:number){
 if(!request.body)fail(400,'媒体内容为空。');
 const reader=request.body!.getReader(),chunks:Uint8Array[]=[];let size=0;
 try{while(true){const r=await reader.read();if(r.done)break;size+=r.value.byteLength;if(size>max){await reader.cancel();fail(413,'媒体请求过大。');}chunks.push(r.value);}}finally{reader.releaseLock();}
 const result=new Uint8Array(size);let pos=0;for(const c of chunks){result.set(c,pos);pos+=c.byteLength;}return result;
}
const operator:User={id:'media-release',username:'media-release',displayName:'媒体发布',role:'Admin',roleConfirmed:1,passwordHash:''};
/** Deployment credential permits only public media, never accounts/private student media. */
export async function mediaRelease(request:Request,path:string,db:Database,env:MediaReleaseEnv){
 const token=env.MEDIA_PUBLISH_TOKEN,provided=request.headers.get('Authorization')||'';
 if(!token||token.length<32)fail(503,'媒体发布凭据尚未配置。');
 if(!provided.startsWith('Bearer ')||!timingSafeEqual(sha(provided.slice(7)),sha(token!)))fail(401,'媒体发布凭据无效。');
 if(request.headers.get('X-Growing-Client')!=='1')fail(400,'请求缺少客户端标识。');
 const bucket=env.RESOURCE_FILES;if(!bucket)fail(503,'媒体存储尚未配置。');
 const math=new QuestionMedia(db,operator,bucket),physics=new PhysicsMedia(db,operator,bucket);
 const suffix=path.slice('/api/media-releases'.length);
 if(suffix==='/status'&&request.method==='GET'){
  const mathRows=await db.query('SELECT Status,COUNT(*) AS count FROM GrowingQuestionMedia GROUP BY Status');
  const physicsRows=await db.query('SELECT Kind,Ready,COUNT(*) AS count FROM GrowingPhysicsMedia GROUP BY Kind,Ready');
  return Response.json({version:1,math:mathRows,physics:physicsRows});
 }
 if(['/math','/physics'].includes(suffix)&&request.method==='POST'){
  let data:any;try{data=JSON.parse(new TextDecoder().decode(await bytes(request,100000)));}catch(e){if(e instanceof HttpError)throw e;fail(400,'媒体清单无效。');}
  if(suffix==='/math'){
   if(data?.identity?.studentId!=null)fail(403,'自动发布不接受学生私人题目。');
   return Response.json(await math.create(data));
  }
  return Response.json(await physics.register(data));
 }
 const match=/^\/(math|physics|lesson)\/([a-f0-9]{64})(?:\/(file|concept|solution|publish))?$/.exec(suffix);
 if(!match)fail(404,'未找到媒体发布接口。');
 const [,kind,id,mode]=match!;let row:any,key:string;
 if(kind==='math'){
  [row]=await db.query<any>("SELECT Id AS id,Status AS status,Identity AS identity FROM GrowingQuestionMedia WHERE Id=?1 AND StudentId=''",[id]);
  if(!row)fail(404,'未找到公共题目媒体。');key='question-media/'+id;
 }else if(kind==='physics'){
  [row]=await db.query<any>('SELECT Id AS id,Ready AS ready,Manifest AS manifest FROM GrowingPhysicsMedia WHERE Id=?1',[id]);
  if(!row)fail(404,'未找到物理媒体。');row.manifest=JSON.parse(row.manifest);key=`physics-media/${id}/${mode}.html`;
 }else{row={id,ready:true};key='lesson-media/math/'+id+'.html';}
 if(!mode&&kind!=='lesson'&&request.method==='GET')return Response.json(row);
 if(mode==='publish'&&request.method==='POST'){
  if(kind==='math')return Response.json(await math.publish(id));
  if(kind==='physics')return Response.json(await physics.publish(id));
 }
 const validFile=kind==='lesson'&&!mode||kind==='math'&&mode==='file'||kind==='physics'&&['concept','solution'].includes(mode);
 if(!validFile)fail(404,'媒体类型无效。');
 if(kind==='physics'&&!row.manifest[mode])fail(404,'此题没有该资源。');
 if(request.method==='PUT'){
  if(kind==='math')return Response.json(await math.upload(id,request));
  if(kind==='physics')return Response.json(await physics.upload(id,mode as 'concept'|'solution',request));
  const content=await bytes(request,25*1024*1024);
  if(sha(content).toString('hex')!==id||!/^\s*<!doctype html/i.test(new TextDecoder().decode(content.subarray(0,100))))fail(400,'知识点视频格式或哈希不符。');
  const old=await bucket!.head(key);if(old&&(old.size!==content.length||old.customMetadata?.sha256!==id))fail(409,'已有知识点视频与文件不符。');
  if(!old)await bucket!.put(key,content,{httpMetadata:{contentType:'text/html'},customMetadata:{sha256:id}});
  return Response.json({id,uploaded:true});
 }
 if(request.method==='GET'||request.method==='HEAD'){
  const object=request.method==='HEAD'?await bucket!.head(key):await bucket!.get(key);if(!object)fail(404,'媒体文件尚未上传。');
  return new Response(request.method==='HEAD'?null:(object as R2ObjectBody).body,{headers:{'Content-Type':'application/octet-stream','Content-Length':String(object!.size),
   'X-Media-Sha256':object!.customMetadata?.sha256||'','Content-Disposition':'attachment','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
 }
 return fail(405,'不支持的媒体发布操作。');
}
