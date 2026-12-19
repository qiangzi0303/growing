const {test}=require('node:test');
const assert=require('node:assert/strict');
const web='../app/src/main/assets/web/app-design/';
const banks=require(web+'trial-source-bank.js'),exam=require(web+'math-exam-review.js');
const session=require(web+'math-source-session.js'),answers=require(web+'math-source-answer.js');
const manifest=require(web+'jiangnanhui-source-manifest.js');
function account(){
 const data=new Map();
 return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
}
function open(unit,storage=account()){
 const bank=banks.bank(unit),reviewQuestions=exam.questions(bank);
 return session.create({unit,bank,storage,reviewQuestions});
}
test('December math review uses original numbers, verified units and no synthetic attempts',()=>{
 const ids=[];
 for(const [chapter,nums] of [[1,[4,15,24]],[2,[9]],[3,[16,25]],[4,[]],[5,[23]],[6,[]],[7,[]],[8,[]],[9,[3,6]],[10,[]],[11,[17]]]){
  const unit='math-8'+(chapter<=5?'a':'b')+'-'+String(chapter).padStart(2,'0');
  const bank=banks.bank(unit),s=open(unit),qs=s.reviewQuestions;
  assert.deepEqual(qs.map(q=>q.paperNumber),nums);
  assert.deepEqual(s.snapshot('').wrongIds,qs.map(q=>q.id));
  assert.deepEqual(s.snapshot('').review.questions,{});
  for(const q of qs){
   ids.push(q.id);
   assert.ok(bank.nodes.includes(q.topic)&&!q.application&&!bank.questions.some(row=>row.id===q.id));
   assert.equal(!!q.diagram,[15,16,24,25].includes(q.paperNumber));
   assert.ok(manifest.questions.some(r=>r.id===q.id&&r.unit===unit&&r.type===q.type&&r.revision===bank.revision));
  }
 }
 assert.equal(new Set(ids).size,10);
 assert.deepEqual(exam.questions(banks.bank('physics-8a-02')),[]);
});
test('December answers and fill rules distinguish both square roots and the surface distance',()=>{
 const rows=[1,2,3,9].flatMap(n=>open('math-8'+(n<6?'a':'b')+'-0'+n).reviewQuestions);
 const q=n=>rows.find(item=>item.paperNumber===n);
 assert.deepEqual([3,4,6].map(n=>q(n).answer),[1,3,3]);
 for(const [n,correct,wrong] of [[9,'±9','9'],[9,'-9,9','-9'],[15,'12','8'],[16,'20','28'],[25,'240','90']]){
  assert.equal(answers.check(q(n),correct).verdict,'correct');
  assert.equal(answers.check(q(n),wrong).verdict,'incorrect');
  assert.equal(answers.check(q(n),'').verdict,'unanswered');
 }
});
test('monthly retries preserve existing wrong drafts and clear independently per account',()=>{
 const unit='math-8a-01',bank=banks.bank(unit),a=account(),b=account();
 const prior=bank.questions.find(q=>q.type==='choice'),old=session.create({storage:a,unit,bank});
 const key=old.group('wrong::',[prior]);
 old.scope(key,[prior]);
 old.draft(key,prior.id,0);
 old.submit(key,[prior],[{id:prior.id,type:'choice',choice:0,passed:false}],{mode:'bank'});
 const s=open(unit,a),qs=[prior,...s.reviewQuestions],q=qs[1];
 assert.equal(s.group('wrong::',qs),key);
 assert.equal(s.scope(key,qs).drafts[prior.id].choice,0);
 s.draft(key,q.id,q.answer);
 s.submit(key,[q],[{id:q.id,type:'choice',choice:q.answer,passed:true}],{mode:'bank',partial:true});
 assert.deepEqual(open(unit,a).snapshot('').wrongIds,qs.filter(x=>x!==q).map(x=>x.id));
 assert.deepEqual(open(unit,b).snapshot('').wrongIds,s.reviewQuestions.map(x=>x.id));
});
