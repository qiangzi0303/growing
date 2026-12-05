import {mediaIdentity} from '../../shared/question-media.mjs';
import {lookupPhysics,loadPhysics} from './physics-media-client.js';

const modes=new Set(['video','interactive-2d','interactive-3d']);
const identityKey=value=>JSON.stringify([value.studentId||null,value.unitId,value.questionId,value.contentHash]);
export const mediaLabel=mode=>mode==='video'?'视频讲解':mode==='interactive-3d'?'3D 交互':'二维交互';
export const mediaBadge=resources=>[resources.some(r=>r.mode==='video')?'视频':'',resources.some(r=>r.mode!=='video')?'交互':''].filter(Boolean).join(' · ');
const CSP="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' data: blob:; style-src 'unsafe-inline' data: blob:; img-src data: blob:; font-src data: blob:; media-src data: blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
export function isolatedMediaHtml(html){
 // Blob URLs do not preserve the HTTP CSP. Install the policy before any generated content.
 return '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+CSP+'">'+html.replace(/^\s*<!doctype[^>]*>/i,'');
}

export function createQuestionMediaClient({getContext,identity=mediaIdentity,delay=20,now=()=>Date.now()}={}){
 const cache=new Map();let pending=[],timer;
 const active=ctx=>!!ctx&&ctx.active?.()!==false;
 async function flush(){
  const batch=pending;pending=[];timer=null;
  const groups=new Map();
  for(const job of batch){if(!active(job.ctx)){job.reject(Error('学习账号已切换。'));continue;}const group=groups.get(job.ctx.studentId)||[];group.push(job);groups.set(job.ctx.studentId,group);}
  await Promise.all([...groups.values()].map(async group=>{
   for(let start=0;start<group.length;start+=100){
    const jobs=group.slice(start,start+100);
    try{
     const result=await jobs[0].ctx.api('/question-bank/media/lookup',{method:'POST',body:JSON.stringify({studentId:jobs[0].ctx.studentId,questions:jobs.map(job=>job.identity)}),background:true});
     if(!Array.isArray(result?.items))throw Error('讲解资源列表格式不正确。');
     for(const job of jobs){
      if(!active(job.ctx)){job.reject(Error('学习账号已切换。'));continue;}
      const row=result.items.find(row=>identityKey(row.identity||{})===identityKey(job.identity));
      const resources=(row?.resources||[]).filter(r=>r&&typeof r.id==='string'&&modes.has(r.mode)&&['text/html','video/mp4'].includes(r.mime)).map(r=>({id:r.id,mode:r.mode,mime:r.mime,title:mediaLabel(r.mode)}));
      job.resolve({identity:job.identity,resources,context:job.ctx});
     }
    }catch(error){for(const job of jobs)job.reject(error);}
   }
  }));
 }
 async function lookup(question,options={},force=false){
  if(options.unitId?.startsWith('physics-')){
   const physics=await lookupPhysics({unitId:options.unitId,question});
   return physics?{physics,identity:{contentHash:physics.contentHash},context:physics.context,resources:[{id:physics.id,mode:'video',mime:'text/html',title:'视频讲解'}]}:null;
  }
  if(!options.unitId?.startsWith('math-'))return null;
  const ctx=await getContext?.();if(!active(ctx))return null;
  const id=await identity(question,{...options,studentId:ctx.studentId});if(!active(ctx))return null;
  const key=ctx.studentId+':'+identityKey(id),old=cache.get(key);
  if(!force&&old&&active(old.context)&&now()-old.at<30000)return old.promise;
  const promise=new Promise((resolve,reject)=>{pending.push({identity:id,ctx,resolve,reject});if(!timer)timer=setTimeout(flush,delay);});
  const entry={promise,context:ctx,at:now()};cache.set(key,entry);
  promise.catch(()=>{if(cache.get(key)===entry)cache.delete(key);});
  if(cache.size>500)cache.delete(cache.keys().next().value);
  return promise;
 }
 async function load(record,resource,{context='bank',scope='',signal}={}){
  if(record?.physics)return new Blob([await loadPhysics(record.physics,'solution',signal)],{type:'text/html'});
  const ctx=record?.context;
  if(!active(ctx))throw Error('学习账号已切换，请重新打开题目。');
  if(typeof ctx.mediaFile!=='function')throw Error('请刷新页面或更新应用后观看讲解。');
  await ctx.flush?.();
  if(!active(ctx)||signal?.aborted)throw Error('讲解加载已取消。');
  const query=new URLSearchParams({studentId:ctx.studentId,context,contentHash:record.identity.contentHash,...(scope?{scope}:{})});
  const blob=await ctx.mediaFile('/question-bank/media/'+encodeURIComponent(resource.id)+'/file?'+query,{signal});
  if(!active(ctx)||signal?.aborted)throw Error('讲解加载已取消。');
  if(blob.type.split(';')[0]!==resource.mime)throw Error('讲解文件类型不匹配，请重新读取。');
  return blob;
 }
 return {lookup,load};
}

export const questionMediaClient=createQuestionMediaClient({getContext:()=>window.GrowingQuestionAttempts?.context?.()});
