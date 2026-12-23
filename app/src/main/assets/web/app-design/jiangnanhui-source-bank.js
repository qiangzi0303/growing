/* Add reviewed public sources without replacing existing question identities or history. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./jiangnanhui-source-data.js'));else root.GrowingJiangnanhuiSource=factory(root.GrowingJiangnanhuiSourceData);})(globalThis,data=>{
 'use strict';
 const clone=value=>JSON.parse(JSON.stringify(value));
 function bank(unit,base=null){
  const pack=data?.units[unit];if(!pack)return base;
  const questions=clone(base?.questions||[]),revision=base?.revision||data.revision;
  for(const question of questions){const aliases=pack.aliases?.[question.id];if(aliases)question.sourceAliases=[...(question.sourceAliases||[]),...clone(aliases)];}
  questions.push(...clone(pack.questions).map(q=>({...q,...(pack.aliases?.[q.id]?{sourceAliases:[...(q.sourceAliases||[]),...clone(pack.aliases[q.id])]}:{}),bankRevision:revision})));
  const resources=new Map((base?.resources||[]).map(r=>[String(r.documentId),clone(r)]));
  for(const resource of pack.resources)resources.set(resource.documentId,{...resources.get(resource.documentId),...clone(resource)});
  return {...(base||{}),unit,dailyNodes:pack.dailyNodes||[],subject:pack.subject,revision,nodes:base?.nodes?.slice()||pack.nodes.slice(),questions,...(base&&!base.preserveDiagnostics?{diagnosticQuestions:clone(base.questions)}:{}),resources:[...resources.values()],preserveHistory:true,preserveDiagnostics:base?!!base.preserveDiagnostics:true,variableCount:base?!!base.variableCount:true,...(pack.questions.some(q=>q.application)?{applicationVersion:data.revision+'-'+pack.applicationVersion}:{})};
 }
 return {revision:data?.revision,has:unit=>!!data?.units[unit],bank,unitForNode:node=>Object.keys(data?.units||{}).find(unit=>data.units[unit].nodes.includes(node))};
});
