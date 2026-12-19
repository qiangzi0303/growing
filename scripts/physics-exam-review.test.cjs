const {test}=require('node:test');
const assert=require('node:assert/strict');
const web='../app/src/main/assets/web/app-design/';
const banks=require(web+'trial-source-bank.js');
const exam=require(web+'physics-exam-review.js');
const session=require(web+'math-source-session.js');
const answers=require(web+'math-source-answer.js');
function account(){
 const data=new Map();
 return {getItem:key=>data.get(key),setItem:(k,v)=>data.set(k,v)};
}
test('monthly retries stay separate from source questions and do not fabricate grades',()=>{
 const storage=account();
 for(const [chapter,numbers] of [[1,[]],[2,[17,21,24]],[3,[8,29]],[4,[25,26,27,28]],[5,[12,13,15,22,23]]]){
  const unit='physics-8a-0'+chapter,bank=banks.bank(unit),reviewQuestions=exam.questions(bank);
  assert.deepEqual(reviewQuestions.map(q=>q.paperNumber),numbers);
  assert.ok(reviewQuestions.every(q=>bank.nodes.includes(q.topic)&&!q.application&&!bank.questions.some(x=>x.id===q.id)));
  const s=session.create({storage,unit,bank,reviewQuestions});
  assert.deepEqual(s.snapshot('').wrongIds,reviewQuestions.map(q=>q.id));
  assert.deepEqual(s.snapshot('').review.questions,{});
 }
});
test('existing answers, independent accounts and significant trailing zero survive reopening',()=>{
 const unit='physics-8a-05',bank=banks.bank(unit),reviewQuestions=exam.questions(bank),a=account(),b=account();
 const old=session.create({storage:a,unit,bank}),prior=bank.questions.find(q=>q.type==='choice');
 const group='wrong::',key=old.group(group,[prior]);
 old.scope(key,[prior]);
 old.draft(key,prior.id,0);
 old.submit(key,[prior],[{id:prior.id,type:'choice',choice:0,passed:false}],{mode:'bank'});
 const open=storage=>session.create({storage,unit,bank,reviewQuestions});
 const s=open(a),all=[prior,...reviewQuestions],q=reviewQuestions.find(q=>q.paperNumber===13);
 assert.equal(s.group(group,all),key);
 assert.equal(s.scope(key,all).drafts[prior.id].choice,0);
 for(const text of ['2.8','2.80']){
  const {passed}=answers.check(q,text);
  assert.equal(passed,text==='2.80');
  s.draft(key,q.id,text);
  s.submit(key,[q],[{id:q.id,type:'fill',text,passed}],{mode:'bank',partial:true});
  assert.equal(open(a).snapshot('').wrongIds.includes(q.id),!passed);
 }
 const rest=all.filter(row=>row.id!==q.id);
 assert.equal(s.group(group,rest),key);
 assert.equal(s.scope(key,rest).drafts[prior.id].choice,0);
 assert.deepEqual(open(a).snapshot('').wrongIds,rest.map(row=>row.id));
 assert.deepEqual(open(b).snapshot('').wrongIds,reviewQuestions.map(row=>row.id));
});
