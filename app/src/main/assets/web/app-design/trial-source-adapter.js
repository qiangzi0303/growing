/* Replace only approved trial exercise and diagnosis banks; teaching content is retained. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./trial-source-bank.js'));else root.GrowingTrialSourceAdapter=factory(root.GrowingTrialSourceBank);})(globalThis,B=>{
 'use strict';
 function apply(data){
  if(!B)throw Error('试点题库尚未加载');
  const banks=data.chapters.map(c=>B.bank(c.id)).filter(Boolean),nodes=new Set([...(data.variableQuestionNodes||[]),...banks.flatMap(b=>b.nodes)]);
  const replaced=banks.filter(b=>!b.preserveDiagnostics),replacedNodes=new Set(replaced.flatMap(b=>b.nodes));
  for(const chapter of data.chapters){const bank=B.bank(chapter.id);if(!bank)continue;
   chapter.bankRevision=bank.revision;chapter.variableCount=true;
   if(bank.preserveDiagnostics)continue;
   for(const node of chapter.nodes)node.practice=B.questions(node.id);
   chapter.questions=bank.nodes.flatMap(topic=>(bank.diagnosticQuestions||bank.questions).filter(q=>q.topic===topic&&q.application!==false&&q.type==='choice').slice(0,2).map((q,i)=>({...q,difficulty:i?'basic':'standard'})));
  }
  return {...data,variableQuestionNodes:[...nodes],questions:[...data.questions.filter(q=>!replacedNodes.has(q.topic)),...data.chapters.filter(c=>replaced.some(b=>b.unit===c.id)).flatMap(c=>c.questions)]};
 }
 return {apply};
});
