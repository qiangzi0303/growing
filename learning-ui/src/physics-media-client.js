import {physicsHash} from '../../shared/physics-media.mjs';
import catalog from './physics-media-catalog.json' with {type:'json'};
import questionCatalog from './physics-question-media-catalog.json' with {type:'json'};
export const physicsNodes=Object.keys(catalog);
export const hasPhysicsLesson=(unitId,nodeId)=>catalog[nodeId]?.unitId===unitId;
async function lookup(context,unitId,identity){
 if(context.active?.()===false)throw Error('学习账号已切换。');
 const result=await context.api('/physics-media/lookup',{method:'POST',body:JSON.stringify({studentId:context.studentId,unitId,...identity}),background:true});
 if(context.active?.()===false)throw Error('学习账号已切换。');
 return result.lesson?{...result.lesson,context}:null;
}
export async function lookupPhysics({unitId,nodeId,question,previewConcept=false}){
 const q=question?.mediaQuestion||question;
 const candidate=q?(questionCatalog[q.id]||Object.values(catalog).find(r=>r.unitId===unitId&&r.questionId===q.id)):catalog[nodeId];
 if(!candidate||candidate.unitId!==unitId||q?.sourcePhoto)return null;
 const contentHash=q?await physicsHash(q):candidate.contentHash;
 if(contentHash!==candidate.contentHash)return null;
 const context=await window.GrowingQuestionAttempts?.context?.();
 // Only the local concept player can use digest-checked packages. Keep a live preview account's draft namespace.
 if(!q&&previewConcept&&context?.active?.()!==false&&['127.0.0.1','localhost'].includes(window.location?.hostname)){
  const entry=window.GrowingLocalPhysics?.[nodeId];
  if((!context||entry?.cached===true)&&entry?.unitId===unitId&&entry.contentHash===contentHash&&/^[a-f0-9]{64}$/.test(entry.packageHash)){
   return {unitId,nodeId,contentHash,id:entry.packageHash,context:context||{studentId:'local-preview'},
    previewPath:entry.cached?`/app-design/physics-cache/${entry.packageHash}.bin`:`/p8a/${unitId}/${nodeId}/${entry.packageHash}/concept.html`};
  }
 }
 if(!context||context.active?.()===false||!unitId?.startsWith('physics-')||question?.sourcePhoto)return null;
 // Only question solutions depend on freshly recorded attempts.
 if(q)await context.flush?.();
 return lookup(context,unitId,q?{questionId:q.id,contentHash}:{nodeId});
}
// Reconcile legacy practice evidence without making the concept wait for it.
export async function refreshPhysicsState(record,current){
 const {context,unitId,nodeId}=record;
 if(!context.flush||!current()||context.active?.()===false)return;
 await context.flush();
 if(!current()||record.state.unlocked)return;
 const next=await lookup(context,unitId,{nodeId});
 if(current()&&next?.id===record.id&&next.contentHash===record.contentHash)return next;
}
export async function submitPhysics(record,answer,attemptId){
 if(record.context.active?.()===false)throw Error('学习账号已切换。');
 const result=await record.context.api('/physics-media/'+record.id+'/attempt',{method:'POST',body:JSON.stringify({studentId:record.context.studentId,contentHash:record.contentHash,attemptId,answer})});
 if(record.context.active?.()===false)throw Error('学习账号已切换。');
 return {...result,context:record.context};
}
export async function loadPhysics(record,mode,signal){
 if(record.context.active?.()===false)throw Error('学习账号已切换。');
 if(record.previewPath){
  if(mode!=='concept')throw Error('本地预览仅支持知识点讲解。');
  const response=await fetch(record.previewPath,{signal,credentials:'omit',redirect:'error',mode:'same-origin'});
  if(!response.ok)throw Error('本地讲解资源不可用。');
  const bytes=await response.arrayBuffer();
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  if(Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')!==record.id)
   throw Error('本地讲解版本不匹配。');
  return new TextDecoder().decode(bytes);
 }
 const query=new URLSearchParams({studentId:record.context.studentId,contentHash:record.contentHash});
 const blob=await record.context.mediaFile('/physics-media/'+record.id+'/'+mode+'?'+query,{signal});
 if(signal?.aborted||record.context.active?.()===false)throw Error('加载已取消。');
 return blob.text();
}
