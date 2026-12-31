export function courseDailyPools(bank,subject,context,attempts){
 const sets=bank?.dailySets?.[context.nodeId];
 if(bank?.subject===subject&&bank.unit===context.unitId&&Array.isArray(sets)){
  const used=attempts.flatMap(a=>a.questions);
  const fresh=sets.filter(row=>row.length===4&&row.every(q=>q.dailyNodeId===context.nodeId&&q.dailyUnitId===context.unitId&&
   !used.some(old=>old.sourceQuestionId===q.sourceQuestionId||old.prompt===q.prompt)));
  if(!fresh.length)throw Error('本知识点的备用题组已用完，原记录已保留。');
  return {pools:fresh[0].map(q=>[JSON.parse(JSON.stringify(q))])};
 }
}
