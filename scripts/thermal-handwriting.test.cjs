const {test}=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/web/app-design/handwriting-core.js');
const B=require('../app/src/main/assets/web/app-design/thermal-source-bank.js');
const A=require('../app/src/main/assets/web/app-design/application-practice.js');
const bank=B.bank('physics-8a-04');
const original=q=>Object.assign(C.create('physics',bank.unit,A.prompt(q)),{practiceAttempt:'application:'+q.topic,bankRevision:bank.revision,sourceQuestionId:q.id});
test('all actual thermal written originals pass the shared browser/server document validator',()=>{
 const questions=bank.questions.filter(q=>q.type==='solution');assert.ok(questions.length>0);
 for(const q of questions){const doc=original(q);assert.equal(C.validate(doc),true,q.id);doc.pages[0]=[{tool:'pen',width:4,points:[[10,10,.5],[20,20,.5]]}];assert.equal(C.validate(JSON.parse(JSON.stringify(doc))),true,q.id);}
});
test('thermal originals reject wrong unit, subject, revision, unknown IDs and non-written questions',()=>{
 const q=bank.questions.find(q=>q.type==='solution'),doc=original(q);
 for(const patch of [{subject:'math'},{unitId:'physics-8a-01'},{bankRevision:'jiangnanhui-trial-20261130-v1'},{bankRevision:'jnh-thermal-20261201-v2'},{sourceQuestionId:'jnhthermal-170697-999'},{sourceQuestionId:bank.questions.find(q=>q.type!=='solution').id},{practiceAttempt:''}])assert.equal(C.validate({...doc,...patch}),false,JSON.stringify(patch));
 for(const field of ['bankRevision','sourceQuestionId','practiceAttempt']){const broken={...doc};delete broken[field];assert.equal(C.validate(broken),false);}
});
