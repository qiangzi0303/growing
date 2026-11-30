const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../app/src/main/assets/web/app-design');
const bank=require(path.join(root,'trial-source-bank.js'));
const answer=require(path.join(root,'math-source-answer.js'));
const math=bank.bank('math-8a-05'),physics=bank.bank('physics-8a-01');
const qs=[...math.questions,...physics.questions],get=id=>qs.find(q=>q.id===id);

test('variable-count banks expose every existing node, including explicit empty nodes',()=>{
 assert.equal(math.variableCount,true);assert.equal(physics.variableCount,true);
 assert.equal(math.nodes.length,7);assert.equal(physics.nodes.length,8);
 assert.equal(math.questions.length,39);assert.equal(physics.questions.length,50);
 assert.deepEqual(bank.questions('function-variable'),[]);assert.deepEqual(bank.questions('linear-function'),[]);
 assert.equal(bank.bank('math-8a-04'),null);assert.deepEqual(bank.questions('unknown'),[]);
 assert.deepEqual(math.questions.reduce((n,q)=>(n[q.type]++,n),{choice:0,fill:0,solution:0}),{choice:11,fill:12,solution:16});
 assert.deepEqual(physics.questions.reduce((n,q)=>(n[q.type]++,n),{choice:0,fill:0,solution:0}),{choice:23,fill:15,solution:12});
});

test('stable IDs, bank revisions, source locations and original types stay internally consistent',()=>{
 assert.equal(new Set(qs.map(q=>q.id)).size,qs.length);
 assert.equal(new Set(qs.map(q=>q.signature)).size,qs.length);
 for(const q of qs){
  const b=bank.bank(q.unitId);assert.ok(b.nodes.includes(q.topic));
  assert.ok(q.knowledgePoints.includes(q.topic));assert.ok(q.knowledgePoints.every(n=>b.nodes.includes(n)));
  assert.equal(q.bankRevision,bank.revision);assert.equal(q.reviewStatus,'verified');
  assert.ok(q.source.title&&q.source.questionNumber&&q.source.documentId);
  assert.ok(Number.isInteger(q.source.page)&&q.source.page>0);
  assert.equal(typeof q.prompt,'string');assert.ok(q.prompt.trim());assert.ok(q.explanation.length>15);
  assert.ok(['basic','improved','advanced'].includes(q.level));assert.ok(q.minutes>0);
  assert.equal(q.type,q.originalType==='experiment'?'solution':q.originalType);
  if(q.type==='choice'){assert.equal(q.options.length,4);assert.equal(new Set(q.options).size,4);assert.ok(Number.isInteger(q.answer)&&q.answer>=0&&q.answer<4);}
  else {assert.equal(q.options.length,0);assert.ok(typeof q.answer==='string'&&q.answer.trim());}
 }
 const legacy=require(path.join(root,'math-source-bank.js'));
 for(const unit of ['math-8a-04','math-8b-11'])for(const q of legacy.bank(unit)?.questions||[])assert.ok(!qs.some(t=>t.id===q.id));
});

test('known ambiguous, duplicated and missing-condition originals are excluded',()=>{
 for(const id of ['jnh26-159826-6','jnh26-159826-10','jnh26-159826-12','jnh26-159826-16','jnh26-159826-18','jnh26-159826-19','jnh26-159826-22','jnh26-168579-3','jnh26-168579-27','jnh26-154797-24'])assert.equal(get(id),undefined,id);
 // Earlier-year originals remain traceable after the user removed the year filter.
 assert.equal(get('jnh26-159234-a1').source.originalQuestionYear,2022);
 assert.equal(get('jnh26-159234-a5').source.originalQuestionYear,2021);
 assert.equal(get('jnh26-159234-b2').source.questionNumber,'典型例题2（答案13）');
});

test('every fill answer actually passes the existing answer checker and blank input never passes',()=>{
 for(const q of qs.filter(q=>q.type==='fill')){
  assert.equal(answer.check(q,q.answer).passed,true,q.id+' canonical answer');
  assert.equal(answer.check(q,'').verdict,'unanswered',q.id);
  assert.equal(answer.check(q,'完全无关的回答').passed,false,q.id);
 }
 assert.equal(answer.check(get('jnh26-159826-11'),'7.5').passed,true);
 assert.equal(answer.check(get('jnh26-159826-15'),'(2,2.25)').passed,true);
 assert.equal(answer.check(get('jnh26-159234-a2'),'-6或-0.6').passed,true);
 assert.equal(answer.check(get('jnh26-159234-a3'),'-3<=x<=-1.5').passed,true);
 assert.equal(answer.check(get('jnh26-159234-a3'),'-3<x<-1.5').passed,false);
 assert.equal(answer.check(get('jnh26-168579-19'),'0.053；1').passed,false);
 assert.equal(answer.check(get('jnh26-168579-19'),'20/340；1').passed,true);
});

test('question media are deployable PNGs with no external or data-URI payloads',()=>{
 for(const q of qs){
  for(const value of [q.prompt,...q.options,String(q.answer),q.explanation])assert.doesNotMatch(value,/<\/?(?:p|img|table|svg|script)\b|data:image|江南汇|Jyeoo|【解答】|【答案】|参考答案/i,q.id);
  if(!q.diagram){assert.equal(q.questionImage,undefined);continue;}
  assert.equal(q.questionImage,q.questionImages[0]);assert.ok(q.questionImages.length>0);
  assert.equal((q.diagram.match(/<img\b/g)||[]).length,q.questionImages.length);
  assert.doesNotMatch(q.diagram,/<(?!img\b)|\bon\w+=|data:|https?:|\.\./i,q.id);
  for(const rel of q.questionImages){
   assert.match(rel,/^trial-source-assets\/[a-z0-9-]+\.png$/);
   const file=path.resolve(root,rel);assert.ok(file.startsWith(root+path.sep));
   const bytes=fs.readFileSync(file);assert.equal(bytes.subarray(1,4).toString(),'PNG');assert.ok(bytes.readUInt32BE(16)>20&&bytes.readUInt32BE(20)>20);
  }
 }
});

test('all question, option and help formulas render through the real shared formatter',()=>{
 const context={katex:require('../cloudflare/node_modules/katex')};vm.createContext(context);
 vm.runInContext(fs.readFileSync(path.resolve(root,'../cloud/math-format.js'),'utf8'),context);
 for(const q of qs)for(const value of [q.prompt,...q.options,String(q.answer),q.explanation])assert.doesNotMatch(context.GrowingMathFormat.html(value),/math-format-error/,q.id);
});

test('browser global API and returned snapshots cannot mutate the stored bank',()=>{
 const context={};vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(root,'trial-source-bank.js'),'utf8'),context);
 assert.equal(context.GrowingTrialSourceBank.bank('physics-8a-01').questions.length,50);
 const before=bank.questions('line-graph')[0].prompt;
 const first=bank.questions('line-graph');first[0].prompt='changed';first[0].source.note='changed';
 assert.equal(bank.questions('line-graph')[0].prompt,before);
 const b=bank.bank('physics-8a-01');b.nodes.push('changed');b.questions[0].options[0]='changed';
 assert.equal(bank.bank('physics-8a-01').nodes.length,8);assert.notEqual(bank.bank('physics-8a-01').questions[0].options[0],'changed');
});

test('corrected numeric boundaries and physics results are supported by independent calculations',()=>{
 const f=(x,k)=>k*x+2*k+1;
 for(const x of [-3,-1.5])for(const k of [-1.999,-1,0,.999])assert.ok(f(x,k)>0);
 assert.equal(-2*Math.abs(10-1)+3,-15);assert.ok(-2*Math.abs(9.999-1)+3>-15);
 assert.equal(0-1.5,2*(-.75));assert.equal(-6-(-4.5),2*(-.75));
 assert.equal((28+22)*97/500,9.7);assert.ok(Math.abs(20/340-.0588235294)<1e-10);
 assert.ok(20/340-20/3000<.1);
 assert.equal(Number((Number((80/60).toFixed(2))-Number((2.89/60).toFixed(2))).toFixed(2)),1.28);
 assert.match(get('jnh26-168579-26').source.note,/修正/);
 assert.match(get('jnh26-159234-a3').source.note,/纠正/);
});
