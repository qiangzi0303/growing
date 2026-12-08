import {sourceFingerprint} from './math-daily-selection.js';
import {visibleDailySource,chooseReviewedDailySet} from './math-daily-source-selector.js';

export {chooseReviewedDailySet};
const types=['choice','fill','solution','solution'];
const copy=x=>JSON.parse(JSON.stringify(x));
const normalize=s=>String(s||'').replace(/\s/g,'');
export function reviewedPhysicsDailyPools({bank,profiles,context,attempts=[]}){
 if(context?.subject!=='physics'||!context.unitId?.startsWith('physics-')||!context.nodeId)throw Error('物理每日一练缺少正确的学科、单元或知识点。');
 if(!Array.isArray(bank?.questions))throw Error('物理题库尚未加载完整，请刷新。');
 const usedIds=new Set(attempts.flatMap(a=>a.questions.map(q=>q.sourceQuestionId||q.id)));
 const usedPrompts=new Set(attempts.flatMap(a=>a.questions.map(q=>normalize(q.prompt))));
 const pools=[[],[],[],[]],rejected=[];
 for(const p of profiles||[]){
  if(usedIds.has(p.id))continue;
  const source=bank.questions.find(q=>q.id===p.id),reject=reason=>rejected.push({id:p.id,slot:p.slot,reason});
  if(!source||source.subject!=='physics'||source.unitId!==context.unitId||source.reviewStatus!=='verified'||!source.source?.title||!visibleDailySource(bank,source)){reject('题源未加载、不可见、学科单元不符或尚未核验');continue;}
  if(sourceFingerprint(source)!==p.hash){reject('原题内容已变更，需重新核准');continue;}
  if(!Number.isInteger(p.slot)||!types[p.slot]||!p.reason||!p.rubric){reject('缺少分层依据或评分细则');continue;}
  const type=p.type||source.type;
  if(type!==types[p.slot]){reject('题型与分层不符');continue;}
  const adapted=p.prompt!=null||type!==source.type;
  if(adapted&&(!p.prompt||!p.sourcePart||p.answer==null||!p.explanation)){reject('摘选改编缺少当前题干、答案、解析或记录');continue;}
  const q={...copy(source),type,prompt:p.prompt??source.prompt,answer:p.answer??source.answer,explanation:p.explanation??source.explanation,
   options:p.options??copy(source.options||[]),diagram:p.diagram??source.diagram??'',questionImages:copy(p.questionImages??source.questionImages??[]),
   points:p.slot===3?4:2,level:p.slot===3?'improved':'basic',rubric:p.rubric,printWide:!!p.printWide,
   sourceQuestionId:source.id,sourceLevel:source.level,sourceContentFingerprint:p.hash,sourceSnapshot:copy(source),
   sourcePart:p.sourcePart||'全题',selectionReason:p.reason,selectionMethod:'reviewed-physics-daily-v1',
   dailyUnitId:context.unitId,dailyNodeId:context.nodeId,figureCrop:p.figureCrop||null};
  delete q.fillRule;
  if(!q.prompt||q.answer==null||!q.explanation||(/如图|图中|下图/.test(q.prompt)&&!q.diagram)){reject('题干、答案、解析或必要题图不完整');continue;}
  if(type==='choice'&&(!Array.isArray(q.options)||q.options.length<2||!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length)){reject('选择题选项或答案无效');continue;}
  if(!usedPrompts.has(normalize(q.prompt)))pools[p.slot].push(q);
 }
 return {pools,rejected};
}
