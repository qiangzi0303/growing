import {courseDailyPools} from './course-daily-pools.js';
import catalogA from './math-daily-catalog-a.js';
import catalogB from './math-daily-catalog-b.js';
import catalogC from './math-daily-catalog-c.js';
import catalogD from './math-daily-catalog-d.js';
import {dailyQuestions} from './math-daily-practice.js';
import {selectDailyQuestions} from './math-daily-selection.js';
import {reviewedDailyPools,chooseReviewedDailySet,withCourseExtras} from './math-daily-source-selector.js';

export const MATH_DAILY_CATALOG=[...catalogA,...catalogB,...catalogC,...catalogD];
const catalog=new Map(MATH_DAILY_CATALOG.map(c=>[`${c.unitId}:${c.nodeId}`,c]));
const pilot=c=>c.unitId==='math-8a-04'&&c.nodeId==='coordinates';
const resolveBank=id=>globalThis.GrowingTrialSourceBank?.bank(id)||globalThis.GrowingMathSourceBank?.bank(id);
function pools(bank,figure,context,attempts=[]){
 const course=courseDailyPools(bank,'math',context,attempts);
 if(course)return course;
 const config=catalog.get(`${context.unitId}:${context.nodeId}`);
 if(!config)throw Error(`${context.title||'本知识点'}的每日一练题组尚未配置。`);
 return withCourseExtras(reviewedDailyPools({bank,figure,context,attempts,profiles:config.profiles,resolveBank:context.resolveBank||resolveBank}),bank,context,attempts);
}
export function mathDailyQuestions(bank,figure=()=>'',context={unitId:'math-8a-04',nodeId:'coordinates'}){
 if(pilot(context))return dailyQuestions(bank,figure);
 return chooseReviewedDailySet(pools(bank,figure,context),context.title);
}
export async function selectMathDailyQuestions(bank,attempts,{figure=()=>'',context={unitId:'math-8a-04',nodeId:'coordinates'},onProgress=()=>{},signal}={}){
 if(pilot(context))return selectDailyQuestions(bank,attempts,{figure,onProgress,signal});
 const stage=async(percent,message)=>{signal?.throwIfAborted();await onProgress(percent,message);signal?.throwIfAborted();};
 await stage(10,bank?.dailySets||bank?.courseExtras?'正在读取课程题组':'正在检索真题题库和专题训练');
 const candidates=pools(bank,figure,context,attempts);
 await stage(40,'已排除历史用题，正在匹配考点和难度');
 const selected=chooseReviewedDailySet(candidates,context.title);
 await stage(70,'已选出4道题，正在载入题目和配图');
 await stage(90,'题组已就绪，正在保存新一轮练习');
 return selected;
}
