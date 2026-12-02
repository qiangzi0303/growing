/* Shared local/cloud tombstone rules for only the two replaced math units. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./math-source-bank.js'),()=>require('./jiangnanhui-source-manifest.js'));else root.GrowingMathSourceMigration=factory(root.GrowingMathSourceBank,()=>root.GrowingJiangnanhuiManifest);})(globalThis,(B,reviewed)=>{
 'use strict';const KEY='growing-math-lessons-v1';
 const parse=value=>{try{return typeof value==='string'?JSON.parse(value):value;}catch{return null;}};
 const replaced=lesson=>Object.keys(B.units).filter(unit=>lesson?.sourcePractice?.[unit]?.revision===B.revision);
 function obsolete(key,value,lesson){
  const units=replaced(lesson);if(!units.length||value==null)return false;
  if(/^growing-diagnosis(?:-year8)?-v1:/.test(key))return units.some(unit=>key.endsWith(':'+unit));
  if(!key.startsWith('growing-handwriting-v1:'))return false;
  const doc=parse(value);if(doc?.subject!=='math'||!units.includes(doc.unitId))return false;
  if(reviewed()?.questions.some(q=>q.type==='solution'&&q.subject===doc.subject&&q.unit===doc.unitId&&q.id===doc.sourceQuestionId&&q.revision===doc.bankRevision))return false;
  const q=B.get(doc.sourceQuestionId);
  return !(doc.bankRevision===B.revision&&q&&B.units[doc.unitId].includes(q.topic));
 }
 function validate(previous,next){
  for(const unit of replaced(previous))if(next?.sourcePractice?.[unit]?.revision!==B.revision)return '这两章已使用新版原资料练习，请刷新后继续，不能恢复旧成绩。';
  for(const unit of replaced(next))for(const node of B.units[unit]){
   const record=next.topics?.[node];if(!record)continue;
   if(record.sourceRevision!==B.revision)return '知识点记录来自旧版本，请刷新后继续。';
   if(record.practice10||record.practicePhoto||record.exams||record.bestQuiz>0)return '旧练习成绩不能写入新版题库。';
   for(const round of [record.practiceRound,record.practiceBestRound].filter(Boolean))if(round.version!==2||round.bankRevision!==B.revision||round.topic!==node)return '练习题组版本不匹配，请刷新后继续。';
  }
  return null;
 }
 function sweep(storage,lesson){const keys=Array.from({length:storage.length},(_,i)=>storage.key(i));for(const key of keys)if(obsolete(key,storage.getItem(key),lesson))storage.removeItem(key);}
 return {KEY,parse,replaced,obsolete,validate,sweep};
});
