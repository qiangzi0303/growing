import {courseDailyPools} from './course-daily-pools.js';
import {withCourseExtras} from './math-daily-source-selector.js';
import lower from './physics-daily-catalog-8b.js';
import sound from './physics-daily-catalog-01.js';
import light from './physics-daily-catalog-02.js';
import lenses from './physics-daily-catalog-03.js';
import thermal from './physics-daily-catalog-04.js';
import motion from './physics-daily-catalog-05.js';
import {physicsDailyQuestions as lengthQuestions,selectPhysicsDailyQuestions as selectLengthQuestions} from './physics-daily-practice.js';
import {reviewedPhysicsDailyPools,chooseReviewedDailySet} from './physics-daily-selector.js';

export const PHYSICS_DAILY_CATALOG=[...sound,...light,...lenses,...thermal,...motion,...lower];
const configs=new Map(PHYSICS_DAILY_CATALOG.map(c=>[`${c.unitId}:${c.nodeId}`,c]));
const pilot=c=>c.unitId==='physics-8a-05'&&c.nodeId==='phy-length';
export const physicsDailyKey=(unitId,nodeId)=>`${unitId==='physics-8a-05'&&nodeId==='phy-length'?'growing-physics-daily-pilot-v1':'growing-physics-daily-v1'}:${unitId}:${nodeId}`;
function pools(bank,context,attempts=[]){
 const course=courseDailyPools(bank,'physics',context,attempts);
 if(course)return course;
 const config=configs.get(`${context.unitId}:${context.nodeId}`);
 if(!config&&!bank?.courseExtras?.[context.nodeId])throw Error(`${context.title||'本知识点'}的物理每日一练尚未配置。`);
 return withCourseExtras(reviewedPhysicsDailyPools({bank,context,attempts,profiles:config?.profiles}),bank,context,attempts);
}
export function physicsDailyQuestions(bank,context){
 if(pilot(context))return lengthQuestions(bank);
 return chooseReviewedDailySet(pools(bank,context),context.title);
}
export async function selectPhysicsDailyQuestions(bank,attempts,{context,onProgress=()=>{},signal}={}){
 if(pilot(context))return selectLengthQuestions(bank,attempts,{onProgress,signal});
 const stage=async(n,text)=>{signal?.throwIfAborted();await onProgress(n,text);signal?.throwIfAborted();};
 await stage(10,bank?.dailySets||bank?.courseExtras?'正在读取课程题组':'正在检索已核验的物理真题与专题训练');
 const candidates=pools(bank,context,attempts);
 await stage(45,'已排除历史用题，正在核对考点、难度和当前题图');
 const questions=chooseReviewedDailySet(candidates,context.title);
 await stage(90,'四题已核对，正在保存新一轮练习');
 return questions;
}
