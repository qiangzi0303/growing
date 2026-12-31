import {sourceFingerprint} from './math-daily-selection.js';
import {dailySourcePrompt,dailyWideFigure} from './math-daily-layout.js';

const types=['choice','fill','solution','solution'];
const names=['基础选择题','基础填空题','基础解答题','提高解答题'];
const normalize=s=>String(s||'').replace(/\s/g,'');
export function visibleDailySource(bank,q){
 if(!bank?.bankExtrasOnly||!q.application)return true;
 const ids=new Set((bank.resources||[]).map(r=>String(r.documentId)));
 return [q.source,...(q.sourceAliases||[])].some(s=>[s?.documentId,s?.resourceId].some(id=>id!=null&&ids.has(String(id))));
}

// The catalog records a review of this particular source and excerpt. Source
// topic labels may be broad; the catalog's node mapping explains suitability.
export function reviewedDailyPools({bank,profiles,context,figure=()=>'',attempts=[],resolveBank}){
 if(context?.subject&&context.subject!=='math')throw Error('数学每日一练不能加载其他学科题组。');
 if(!context?.unitId||!context?.nodeId)throw Error('每日一练缺少单元或知识点。');
 if(!Array.isArray(bank?.questions))throw Error('题库未加载完整，请刷新后重试。');
 const usedIds=new Set(attempts.flatMap(a=>a.questions.map(q=>q.sourceQuestionId||q.id)));
 const usedPrompts=new Set(attempts.flatMap(a=>a.questions.map(q=>normalize(q.prompt))));
 const pools=[[],[],[],[]],rejected=[];
 const banks=new Map([[context.unitId,bank]]);
 for(const profile of profiles||[]){
  const unitId=profile.sourceUnitId||context.unitId;
  if(!banks.has(unitId))banks.set(unitId,resolveBank?.(unitId));
  const sourceBank=banks.get(unitId),source=sourceBank?.questions?.find(q=>q.id===profile.id);
  if(usedIds.has(profile.id))continue;
  const reject=reason=>rejected.push({id:profile.id,slot:profile.slot,reason});
  if(!source||!visibleDailySource(sourceBank,source)||source.reviewStatus!=='verified'||!source.source?.title){reject('题源未加载、不可见或尚未核验');continue;}
  if(sourceFingerprint(source)!==profile.hash){reject('原题内容已变更，需重新核准');continue;}
  if(!Number.isInteger(profile.slot)||!types[profile.slot]||!profile.reason||!profile.rubric){reject('缺少分层依据或评分细则');continue;}
  const type=profile.type||source.type;
  if(type!==types[profile.slot]||profile.type&&profile.type!==source.type&&!(profile.type==='fill'&&source.type==='solution')){reject('题型与分层不符');continue;}
  if(profile.prompt!=null&&(!profile.sourcePart||profile.answer==null||!profile.explanation)){reject('摘选缺少对应答案或解析');continue;}
  const diagram=figure(source)||source.diagram||'';
  const q={...JSON.parse(JSON.stringify(source)),type,
   prompt:dailySourcePrompt(profile.prompt??source.prompt),answer:profile.answer??source.answer,explanation:profile.explanation??source.explanation,
   points:profile.slot===3?4:2,level:profile.slot===3?'improved':'basic',rubric:profile.rubric,
   sourceQuestionId:source.id,sourceUnitId:unitId,sourceLevel:source.level,sourceContentFingerprint:profile.hash,
   sourcePart:profile.sourcePart||'全题',selectionReason:profile.reason,selectionMethod:'reviewed-source-bank-v1',
   dailyUnitId:context.unitId,dailyNodeId:context.nodeId,diagram,printWide:profile.printWide??source.printWide??dailyWideFigure(source.id,diagram)};
  if(!q.prompt||q.answer==null||!q.explanation||(/如图|图中|下图/.test(q.prompt)&&!q.diagram)){
   reject('题干、答案、解析或必要题图不完整');continue;
  }
  if(q.type==='choice'&&(!Array.isArray(q.options)||q.options.length<2||!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length)){
   reject('选择题选项或答案无效');continue;
  }
  if(!usedPrompts.has(normalize(q.prompt)))pools[profile.slot].push(q);
 }
 return {pools,rejected};
}

// 仅用于同时带有课程补练的本地题库，已核对的原题排在前面。
export function withCourseExtras(result,bank,context,attempts){
 const extra=bank?.courseExtras?.[context.nodeId];
 if(!extra||bank.unit!==context.unitId)return result;
 const used=attempts.flatMap(a=>a.questions);
 extra.forEach((row,index)=>{
  for(const q of row){
   if(q.dailyUnitId!==bank.unit||q.dailyNodeId!==context.nodeId||q.type!==types[index]||
      q.subject!==bank.subject||sourceFingerprint(q)!==q.sourceContentFingerprint)continue;
   if(!used.some(p=>p.sourceQuestionId===q.sourceQuestionId||normalize(p.prompt)===normalize(q.prompt)))
    result.pools[index].push(JSON.parse(JSON.stringify(q)));
  }
 });
 return result;
}

export function chooseReviewedDailySet({pools,rejected=[]},title='本知识点'){
 const missing=pools.map((p,i)=>p.length?null:names[i]).filter(Boolean);
 if(missing.length)throw Error(`${title}尚缺未使用且已核准的${missing.join('、')}，无法组成同难度4题。${rejected.length?'部分候选未通过题源或内容核对。':''}请补充或核准候选题；原记录已保留。`);
 // A source can be eligible for more than one reviewed excerpt. Choose four
 // distinct sources instead of failing merely because the first choices clash.
 function select(slot,chosen){
  if(slot===4)return chosen;
  for(const q of pools[slot]){
   if(chosen.some(p=>p.sourceQuestionId===q.sourceQuestionId||normalize(p.prompt)===normalize(q.prompt)))continue;
   const found=select(slot+1,[...chosen,q]);if(found)return found;
  }
  return null;
 }
 const result=select(0,[]);
 if(!result)throw Error(`${title}剩余候选的来源重复，无法组成4道不同原题。请补充候选题；原记录已保留。`);
 return result;
}
