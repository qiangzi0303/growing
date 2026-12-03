/* Shared review rules for curated source questions. No storage or network side effects. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.GrowingMathSourceReview=factory();})(globalThis,()=>{
 'use strict';
 const DAY=86400000;
 const empty=()=>({version:1,questions:{}});
 function answerUnlocked(row){
  if(!row)return false;
  if(row.wrongCount>=3)return true;
  let wrong=0;
  for(const attempt of row.attempts||[]){
   if(!['correct','incorrect'].includes(attempt.verdict))continue;
   if(wrong>=2)return true;
   if(attempt.verdict==='incorrect')wrong++;
  }
  return false;
 }
 const isWrong=row=>!!row&&row.wrongCount>0&&(row.independentRounds||[]).length<2;
 function wrongIds(state,questions){return questions.filter(q=>isWrong(state.questions[q.id])).map(q=>q.id);}
 function applyAttempt(state,questionId,event){
  if(!event||!event.id||!Number.isFinite(event.at)||!['correct','incorrect','pending','unanswered'].includes(event.verdict))throw Error('作答结果不完整');
  // A failed recognition or unanswered question is not evidence of a mistake.
  if(event.verdict==='pending'||event.verdict==='unanswered')return state;
  const before=state.questions[questionId]||{attempts:[],wrongCount:0,independentRounds:[]};
  // Earlier writers appended a grading timestamp; grading the same original
  // revision again is not a new answer, including across editor/classroom entry.
  const revisionEvent=/^original:.*:\d+$/.test(event.id);
  const originalId=id=>revisionEvent&&typeof id==='string'&&id.startsWith('original:')?id.replace(/:(\d+):\d{4}-\d{2}-\d{2}T.*$/,':$1'):id;
  if(before.attempts.some(a=>originalId(a.id)===event.id))return state;
  if(before.lastAt>event.at)throw Error('本题已有更新的作答结果，请刷新后重试');
  let rounds=[...before.independentRounds];
  const wrong=event.verdict==='incorrect';
  if(wrong)rounds=[];
  // Viewing a solution never counts as independent mastery. Two distinct review
  // sessions are necessary; repeated submission within one session counts once.
  else if(before.wrongCount&&event.mode==='review'&&event.roundId&&!event.assisted&&!rounds.includes(event.roundId))rounds.push(event.roundId);
  const row={...before,attempts:[...before.attempts,{id:event.id,at:event.at,verdict:event.verdict,assisted:!!event.assisted,mode:event.mode,roundId:event.roundId||null}],wrongCount:before.wrongCount+Number(wrong),independentRounds:rounds.slice(-2),lastAt:event.at,lastVerdict:event.verdict,nextReviewAt:wrong?event.at:event.at+DAY*(rounds.length>=2?7:1)};
  return {...state,questions:{...state.questions,[questionId]:row}};
 }
 function selectReview(questions,state,{minutes=5,learnedNodes=[],now=Date.now(),excludeIds=[]}={}){
  if(!Number.isFinite(minutes)||minutes<=0)return {questions:[],minutes:0,deferred:[]};
  const learned=new Set(learnedNodes),excluded=new Set(excludeIds),seen=new Set();
  const candidates=questions.filter(q=>{
   if(seen.has(q.id)||excluded.has(q.id)||!learned.has(q.topic)||q.reviewStatus!=='verified')return false;
   seen.add(q.id);return true;
  }).map(q=>{
   const r=state.questions[q.id],wrong=isWrong(r),due=r&&r.nextReviewAt<=now;
   return {q,r,priority:wrong?0:due?1:!r&&!q.application?2:3};
  }).filter(x=>x.priority<3).sort((a,b)=>a.priority-b.priority||(a.priority===0?(b.r.wrongCount-a.r.wrongCount):0)||((a.r?.lastAt||0)-(b.r?.lastAt||0))||a.q.id.localeCompare(b.q.id));
  let used=0;const chosen=[],deferred=[];
  for(const {q} of candidates){
   const estimate=Number(q.minutes);
   if(!Number.isFinite(estimate)||estimate<=0)throw Error('题目缺少有效预计用时：'+q.id);
   if(used+estimate<=minutes){chosen.push(q);used+=estimate;}else deferred.push(q);
  }
  return {questions:chosen,minutes:used,deferred};
 }
 function validateBank(bank){
  const ids=new Set(),signatures=new Set();
  for(const q of bank.questions){
   if(!q.id||ids.has(q.id))throw Error('题目编号重复');ids.add(q.id);
   if(!q.signature||signatures.has(q.signature))throw Error('原题尚未完成去重');signatures.add(q.signature);
   if(!bank.nodes.includes(q.topic)||!['basic','improved','advanced'].includes(q.level))throw Error('题目分类不完整');
   if(!['choice','multiple','fill','solution'].includes(q.type))throw Error('题型尚未接入：'+q.id);
   if(q.type==='multiple'&&(!Array.isArray(q.options)||q.options.length<2||!Array.isArray(q.answer)||q.answer.length<2||new Set(q.answer).size!==q.answer.length||q.answer.some(i=>!Number.isInteger(i)||i<0||i>=q.options.length)))throw Error('多选题答案无效：'+q.id);
   if(!q.prompt||!q.source||!q.explanation||q.answer===undefined||q.reviewStatus!=='verified')throw Error('题目尚未核验：'+q.id);
   if(!Number.isFinite(q.minutes)||q.minutes<=0||q.minutes>20)throw Error('题目用时不适合番茄任务：'+q.id);
   if(q.type==='choice'&&(!Array.isArray(q.options)||q.options.length<2||!Number.isInteger(q.answer)||q.answer<0||q.answer>=q.options.length))throw Error('选择题答案无效：'+q.id);
  }
  for(const node of bank.variableCount?[]:bank.nodes){
   const selected=bank.questions.filter(q=>q.topic===node&&q.application);
   if(selected.length!==10||selected.filter(q=>q.level==='basic').length!==6||selected.filter(q=>q.level==='improved').length!==3||selected.filter(q=>q.level==='advanced').length!==1)throw Error('知识点必须是6基础、3提高、1拔尖：'+node);
  }
  return true;
 }
 return {empty,isWrong,wrongIds,answerUnlocked,applyAttempt,selectReview,validateBank};
});
