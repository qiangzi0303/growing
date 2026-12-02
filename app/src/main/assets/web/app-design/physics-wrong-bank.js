/* Read-only index of actual course practice mistakes; no new grading or storage. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.GrowingPhysicsWrongBank=factory();})(globalThis,()=>{
 'use strict';
 function collect({chapter,records,questions,progress}){
  if(!/^(physics|math)-/.test(chapter?.id||'')||!Array.isArray(chapter.nodes)||typeof questions!=='function')return [];
  const rows=[],seen=new Set();
  for(const node of chapter.nodes){
   const record=records?.[node.id]||{},round=progress?.round(record.practiceRound)?record.practiceRound:null;
   for(const q of questions(node)){
    if(q.topic!==node.id||seen.has(q.id))continue;seen.add(q.id);
    const item=round?.items.find(item=>item.id===q.id),feedback=record.practiceFeedback?.[q.id],result=item||feedback;
    if(!result||result.passed!==false||result.unanswered||result.needsReview||(result.sourceKey||'')!==(q.sourceKey||''))continue;
    // Historical colour alone cannot establish a valid written-answer grade.
    if(q.type==='solution'){
     const original=q.currentOriginal;
     if(!item||item.score===null||!original||original.status!=='graded'||original.passed!==false||original.key!==item.key||original.revision!==item.revision||original.at!==item.at)continue;
    }
    if(q.sourceKey&&q.type==='choice'&&(!item?.gradeId||item.gradeId!==q.sourcePhoto?.latestGrade?.id))continue;
    rows.push({...q,wrongCount:progress.wrongCount?.(record,q)??1,nodeId:node.id,questionId:q.id,nodeTitle:node.title,submittedAt:round?.at||null,result:{...result},source:q.source||q.origin||(!q.sourceKey?{title:'课程应用练习'}:undefined)});
   }
  }
  return rows;
 }
 return {collect};
});
