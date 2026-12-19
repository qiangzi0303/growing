const {test}=require('node:test'),assert=require('node:assert/strict');
const web='../app/src/main/assets/web/app-design/';
const C=require(web+'handwriting-core.js'),B=require(web+'trial-source-bank.js'),A=require(web+'application-practice.js'),M=require(web+'jiangnanhui-source-manifest.js');
test('every reviewed written question creates a valid original with exact subject, unit and revision',()=>{
 const rows=M.questions.filter(q=>q.type==='solution');assert.ok(rows.length>100);
 for(const row of rows){
  const bank=B.bank(row.unit),q=bank.questions.concat(require(web+'physics-exam-review.js').questions(bank),require(web+'math-exam-review.js').questions(bank)).find(q=>q.id===row.id);
  const doc=Object.assign(C.create(row.subject,row.unit,A.prompt(q)),{practiceAttempt:'bank:resource:'+q.source.documentId,sourceQuestionId:q.id,bankRevision:bank.revision});
  assert.equal(C.validate(doc),true,row.id);
  assert.equal(C.validate({...doc,bankRevision:'wrong'}),false,row.id);
  assert.equal(C.validate({...doc,sourceQuestionId:'unknown'}),false,row.id);
  assert.equal(C.validate({...doc,subject:'other'}),false,row.id);
  assert.equal(C.validate({...doc,unitId:'unknown'}),false,row.id);
 }
});
test('reviewed choices and fills cannot masquerade as written originals',()=>{
 for(const row of M.questions.filter(q=>q.type!=='solution')){
  const doc=Object.assign(C.create(row.subject,row.unit,'test'),{practiceAttempt:'bank',sourceQuestionId:row.id,bankRevision:row.revision});
  assert.equal(C.validate(doc),false,row.id);
 }
});
test('legacy trial migration preserves added originals without modifying their content',()=>{
 const reset=require('../platform-web/trial-question-reset.js');
 for(const q of M.questions.filter(q=>q.type==='solution'&&reset.UNITS.includes(q.unit))){
  const doc=Object.assign(C.create(q.subject,q.unit,'test'),{practiceAttempt:'bank',sourceQuestionId:q.id,bankRevision:q.revision});
  const value=JSON.stringify(doc),result=reset.sanitize('growing-handwriting-v1:12345678-1234-1234-1234-123456789abc',value);
  assert.equal(result.changed,false);assert.equal(result.value,value);
 }
});
test('coordinate and radical legacy cleanup retains reviewed topic originals',()=>{
 const migration=require(web+'math-source-migration.js');
 for(const q of M.questions.filter(q=>q.type==='solution'&&['math-8a-04','math-8b-11'].includes(q.unit))){
  const doc=Object.assign(C.create('math',q.unit,'test'),{practiceAttempt:'bank',sourceQuestionId:q.id,bankRevision:q.revision});
  const lesson={sourcePractice:{[q.unit]:{revision:q.revision}}};
  assert.equal(migration.obsolete('growing-handwriting-v1:12345678-1234-1234-1234-123456789abc',JSON.stringify(doc),lesson),false,q.id);
 }
});
test('the three preserved units retain their original application questions',()=>{
 const native=require(web+'math-source-bank.js'),thermal=require(web+'thermal-source-bank.js');
 for(const unit of ['math-8a-04','math-8b-11','physics-8a-04']){
  const old=unit.startsWith('math')?native.bank(unit):thermal.bank(unit),next=B.bank(unit);
  assert.equal(next.revision,old.revision);
  assert.deepEqual(next.questions.filter(q=>q.application).map(q=>q.id),old.questions.filter(q=>q.application).map(q=>q.id));
 }
});
test('additional practice does not replace the installed diagnostic identities',()=>{
 const rules=require('../cloudflare/src/diagnosis-rules.json');
 for(const [subject,unit] of [['math','math-8a-05'],['physics','physics-8a-01']]){
  const data=require(web+subject+'-data.js'),bank=B.bank(unit),nodes=new Set(bank.nodes);
  assert.deepEqual(data.questions.filter(q=>nodes.has(q.topic)).map(q=>q.id),rules[subject].questions.filter(q=>nodes.has(q.topic)).map(q=>q.id));
 }
});

test('expanded and complete installed application rounds retain valid scoring',()=>{
 const P=require(web+'practice-progress.js'),Answer=require(web+'math-source-answer.js');
 function round(bank,questions){return {version:2,bankRevision:bank.revision,topic:questions[0].topic,total:questions.length,at:'2026-12-02T04:00:00Z',items:questions.map(q=>{
  const item={id:q.id,type:q.type,passed:true};
  if(q.type==='choice'||q.type==='multiple')return {...item,choice:q.answer};
  if(q.type==='fill'){
   const text=[q.answer,...(q.aliases||[]),...(q.fillRule?.values||[])].find(v=>typeof v==='string'&&Answer.check(q,v).passed);
   assert.ok(text,'verified fill answer: '+q.id);return {...item,text};
  }
  return {...item,score:100,key:'growing-handwriting-v1:12345678-1234-1234-1234-123456789abc',revision:0,at:'2026-12-02T04:00:00Z'};
 })};}
 let previousRounds=0;
 for(const unit of new Set(M.questions.map(q=>q.unit))){
  const bank=B.bank(unit);if(!bank.applicationVersion)continue;
  for(const topic of bank.nodes){
   const current=bank.questions.filter(q=>q.topic===topic&&q.application);if(!current.length)continue;
   const r=round(bank,current);assert.equal(P.round(r),true,unit+':'+topic);assert.equal(P.result({practiceRound:r}).passed,true);
   const previous=(bank.diagnosticQuestions||[]).filter(q=>q.topic===topic&&q.application);
   if(previous.length&&previous.length!==current.length){assert.equal(P.round(round(bank,previous)),true,'installed round: '+topic);previousRounds++;}
   if(current.length>1&&current.length-1!==previous.length)assert.equal(P.round({...r,total:r.total-1,items:r.items.slice(1)}),false,'incomplete round: '+topic);
   assert.equal(P.round({...r,bankRevision:'unknown'}),false);
  }
 }
 assert.ok(previousRounds>0,'the old trial rounds are included');
});
