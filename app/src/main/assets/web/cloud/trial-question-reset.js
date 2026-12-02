/* Exact, opt-in cleanup for the three approved question-bank trial units. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(()=>require('../app/src/main/assets/web/app-design/jiangnanhui-source-manifest.js'));else root.GrowingTrialQuestionReset=factory(()=>root.GrowingJiangnanhuiManifest);})(globalThis,reviewed=>{
 'use strict';
 const VERSION='jiangnanhui-trial-20261130-v1',HEADER='X-Growing-Question-Bank';
 const UNITS=['math-8a-05','english-8a-01','physics-8a-01'];
 const NODES={math:['function-variable','linear-function','line-graph','line-monotone','line-coefficients','line-model','line-system'],physics:['phy-source','phy-medium','phy-echo','phy-pitch','phy-loudness','phy-timbre','phy-noise','phy-ultrasound'],english:['eng1-reading','eng1-forms','eng1-comparison','eng1-suffixes']};
 const marker='growing-question-bank-reset-local-v1',object=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const questionFields=['practiceChoices','practiceChoiceSources','photoChoiceRequests','practiceBestRound','practiceSet','practice10','practicePhoto','practiceRound','practiceMode','bestQuiz','exams'];
 const parse=value=>value===null?null:JSON.parse(value),clone=value=>JSON.parse(JSON.stringify(value));
 const candidate=key=>key==='growing-math-lessons-v1'||key==='growing-physics-lessons-v1'||key==='growing-english-course-v1:english-8a-01'||key.startsWith('growing-handwriting-v1:')||/^growing-diagnosis-(?:year8-v1:|physics-v1:|v1:)/.test(key)&&UNITS.some(u=>key.endsWith(':'+u));
 function kind(key,data){
  if(key==='growing-math-lessons-v1')return 'math';
  if(key==='growing-physics-lessons-v1')return 'physics';
  if(key==='growing-english-course-v1:english-8a-01')return 'english';
  if(/^growing-diagnosis-(?:year8-v1:|physics-v1:|v1:)/.test(key)&&UNITS.some(u=>key.endsWith(':'+u)))return 'diagnosis';
  if(key.startsWith('growing-handwriting-v1:')&&object(data)){
   if(UNITS.includes(data.unitId))return 'handwriting';
   if(!data.unitId||(data.unitIds||[]).some(id=>UNITS.includes(id))||(data.grades||[]).some(g=>(g.knowledge||[]).some(k=>Object.values(NODES).some(nodes=>nodes.includes(k.nodeId)))))return 'ambiguous-handwriting';
  }
  return null;
 }
 function isAffectedKey(key,value){return candidate(key)&&!!kind(key,typeof value==='string'?parse(value):value);}
 const questionItem=i=>['question','point','lesson'].includes(i?.kind)||/^(?:question|point|lesson):/.test(i?.id||'');
 function cleanRound(round){
  const next=clone(round);
  if(Array.isArray(next.items))next.items=next.items.filter(i=>!questionItem(i));
  if(Array.isArray(next.targets))next.targets=next.targets.filter(t=>!questionItem(t));
  if(Array.isArray(next.rounds))next.rounds=next.rounds.map(cleanRound);
  return next;
 }
 function sanitize(key,value,{force=false,manifest=null}={}){
  if(value===null||!candidate(key))return {value,changed:false,reasons:[]};
  const data=parse(value),type=kind(key,data);
  if(!type)return {value,changed:false,reasons:[]};
  if(!object(data))throw Error('试点存档格式无效，已停止清理：'+key);
  if(!force&&data.questionBankVersion===VERSION)return {value,changed:false,reasons:[]};
  if(type==='ambiguous-handwriting')throw Error('原稿单元归属不明确，需人工核对：'+key);
  if(type==='handwriting'){
   if(!force&&reviewed()?.questions.some(q=>q.type==='solution'&&q.id===data.sourceQuestionId&&q.unit===data.unitId&&q.subject===data.subject&&q.revision===data.bankRevision))return {value,changed:false,reasons:[]};
   if(!force&&manifest?.version===VERSION&&data.bankRevision===VERSION&&manifest.questions?.some(q=>q.id===data.sourceQuestionId&&q.unit===data.unitId))return {value,changed:false,reasons:[]};
   if(data.subject&&data.subject!==data.unitId.split('-')[0])throw Error('原稿学科与单元不一致，需人工核对：'+key);
   const ids=Array.isArray(data.unitIds)?data.unitIds:[data.unitId];
   const nodes=NODES[data.unitId.split('-')[0]]||[];
   if(ids.some(id=>id!==data.unitId)||nodes.length&&(data.grades||[]).some(g=>(g.knowledge||[]).some(k=>!nodes.includes(k.nodeId))))throw Error('跨单元原稿需人工核对，已停止清理：'+key);
   if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}:[1-9]\d*:[1-9]\d*$/i.test(data.practiceSource||''))throw Error('无法区分题目作答与概念复述，需人工核对：'+key);
   return {value:null,changed:true,reasons:[type]};
  }
  if(type==='diagnosis')return {value:null,changed:true,reasons:[type]};
  if(data.version!==1)throw Error('试点存档版本无法识别，已停止清理：'+key);
  const next=clone(data);
  if(type==='english'){
   if(!object(next.words)||!object(next.lessons))throw Error('英语存档缺少课程结构，已停止清理');
   delete next.pointPractice;
   for(const lesson of ['reading','forms','comparison','suffixes'])delete next.lessons[lesson];
   if(next.pomodoro?.rounds)next.pomodoro.rounds=next.pomodoro.rounds.map(cleanRound);
   if(next.pomodoro?.plan)next.pomodoro.plan=cleanRound(next.pomodoro.plan);
  }else{
   if(!object(next.topics))throw Error('学科存档缺少知识点结构，已停止清理');
   for(const id of NODES[type]){
    if(object(next.topics[id]))for(const field of questionFields)delete next.topics[id][field];
    if(object(next.tools?.mastery))delete next.tools.mastery[id];
    for(const day of Object.values(next.tools?.days||{}))if(object(day?.[id]))for(const field of ['practice','special','correct','total'])day[id][field]=0;
   }
   const unit=type==='math'?'math-8a-05':'physics-8a-01';
   if(object(next.sourcePractice))delete next.sourcePractice[unit];
   if(next.pomodoro?.[unit]?.rounds)next.pomodoro[unit].rounds=next.pomodoro[unit].rounds.map(cleanRound);
   if(next.pomodoro?.[unit]?.plan)next.pomodoro[unit].plan=cleanRound(next.pomodoro[unit].plan);
  }
  next.questionBankVersion=VERSION;
  const output=JSON.stringify(next);return {value:output,changed:output!==value,reasons:['question-practice', 'question-summary']};
 }
 function prepareStorage(storage,options={}){
  if(storage.getItem(marker)===VERSION)return {changes:[],blockers:[],alreadyApplied:true};
  const changes=[],blockers=[];
  for(let i=0;i<storage.length;i++){
   const key=storage.key(i);if(!key||key===marker)continue;
   try{const result=sanitize(key,storage.getItem(key),options);if(result.changed)changes.push({key,...result});}
   catch(error){blockers.push({key,reason:error instanceof SyntaxError?'存档结构无法识别，需人工核对':error.message});}
  }
  return {changes,blockers,alreadyApplied:false};
 }
 function planStorage(storage,options={}){
  const plan=prepareStorage(storage,options);
  return {version:VERSION,alreadyApplied:plan.alreadyApplied,changes:plan.changes.map(row=>({key:row.key,action:row.value===null?'remove':'rewrite',reasons:row.reasons})),blockers:plan.blockers};
 }
 function applyStorage(storage,options={}){
  const plan=prepareStorage(storage,options);
  if(plan.alreadyApplied)return {changed:0,alreadyApplied:true};
  if(plan.blockers.length)throw Error(plan.blockers.map(row=>row.key+'：'+row.reason).join('；'));
  const changes=plan.changes;
  // Validate the entire logical account before any writes; mark only after every write succeeds.
  for(const row of changes){if(row.value===null)storage.removeItem(row.key);else storage.setItem(row.key,row.value);}
  storage.setItem(marker,VERSION);return {changed:changes.length,alreadyApplied:false};
 }
 return {VERSION,HEADER,UNITS,NODES,isAffectedKey,sanitize,cleanRound,planStorage,applyStorage};
});
