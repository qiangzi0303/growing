import {physicsHash} from '../../shared/physics-media.mjs';
import catalog from './physics-media-catalog.json' with {type:'json'};
import questionCatalog from './physics-question-media-catalog.json' with {type:'json'};
export const physicsNodes=['phy-temperature','phy-cooling','phy-evaporation','phy-boiling','phy-liquid','phy-melting','phy-sublimation','phy-water-cycle'];
export async function lookupPhysics({unitId,nodeId,question}){
 const q=question?.mediaQuestion||question;
 const candidate=q?(questionCatalog[q.id]||Object.values(catalog).find(r=>r.unitId===unitId&&r.questionId===q.id)):catalog[nodeId];
 if(!candidate||candidate.unitId!==unitId||q?.sourcePhoto)return null;
 const contentHash=q?await physicsHash(q):candidate.contentHash;
 if(contentHash!==candidate.contentHash)return null;
 const context=await window.GrowingQuestionAttempts?.context?.();
 if(!context||context.active?.()===false||!unitId?.startsWith('physics-')||question?.sourcePhoto)return null;
 await context.flush?.();
 const identity=q?{questionId:q.id,contentHash}:{nodeId};
 const result=await context.api('/physics-media/lookup',{method:'POST',body:JSON.stringify({studentId:context.studentId,unitId,...identity}),background:true});
 if(context.active?.()===false)throw Error('学习账号已切换。');
 return result.lesson?{...result.lesson,context}:null;
}
export async function submitPhysics(record,answer,attemptId){
 if(record.context.active?.()===false)throw Error('学习账号已切换。');
 const result=await record.context.api('/physics-media/'+record.id+'/attempt',{method:'POST',body:JSON.stringify({studentId:record.context.studentId,contentHash:record.contentHash,attemptId,answer})});
 if(record.context.active?.()===false)throw Error('学习账号已切换。');
 return {...result,context:record.context};
}
export async function loadPhysics(record,mode,signal){
 if(record.context.active?.()===false)throw Error('学习账号已切换。');
 const query=new URLSearchParams({studentId:record.context.studentId,contentHash:record.contentHash});
 const blob=await record.context.mediaFile('/physics-media/'+record.id+'/'+mode+'?'+query,{signal});
 if(signal?.aborted||record.context.active?.()===false)throw Error('加载已取消。');
 return blob.text();
}
