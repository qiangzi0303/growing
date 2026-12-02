const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const web=path.resolve(__dirname,'../app/src/main/assets/web/app-design');
const api=require(path.join(web,'thermal-source-bank.js'));
const trial=require(path.join(web,'trial-source-bank.js'));
const review=require(path.join(web,'math-source-review.js'));
const answers=require(path.join(web,'math-source-answer.js'));
const application=require(path.join(web,'application-practice.js'));
const bank=api.bank('physics-8a-04');

test('thermal pack is additive, traceable to all six originals and reachable from every node',()=>{
 assert.equal(bank.preserveHistory,true);assert.equal(bank.variableCount,true);
 assert.equal(bank.preserveDiagnostics,true);
 assert.notEqual(bank.revision,trial.revision);assert.equal(bank.nodes.length,8);
 assert.equal(review.validateBank(bank),true);
 assert.ok(bank.questions.length>150,'the pack must cover the six sources, not a small sample');
 assert.equal(bank.resources.length,6);
 assert.equal(new Set(bank.questions.map(q=>q.id)).size,bank.questions.length);
 for(const node of bank.nodes){
  const qs=api.questions(node);assert.ok(qs.length,node);
  assert.deepEqual(application.questions({id:node},'physics').map(q=>q.id),qs.map(q=>q.id));
  assert.equal(trial.forNode(node).revision,bank.revision);
 }
 for(const r of bank.resources){
  assert.ok(bank.questions.some(q=>q.source.documentId===r.documentId));
  assert.equal(r.url,undefined,'original documents must not have a public download URL');
  const root=path.resolve(__dirname,'../..');
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'试卷下载/江南汇/20261201-物态变化技能测试/download-manifest.json'),'utf8'));
  const document=manifest.items.find(item=>item.id===r.documentId).documents[0];
  const bytes=fs.readFileSync(path.join(root,document.file));
  assert.equal(bytes.subarray(0,2).toString(),'PK');
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),r.sha256);
 }
 assert.equal(fs.existsSync(path.join(web,'thermal-source-documents')),false);
});

test('all answer forms and media are usable, isolated and complete',()=>{
 const context={katex:require('../cloudflare/node_modules/katex')};vm.createContext(context);
 vm.runInContext(fs.readFileSync(path.join(web,'../cloud/math-format.js'),'utf8'),context);
 for(const q of bank.questions){
  assert.equal(q.unitId,bank.unit);assert.equal(q.subject,'physics');
  assert.equal(q.bankRevision,bank.revision);assert.equal(q.application,true);
  assert.ok(q.source.questionNumber&&q.source.url&&q.source.title);
  for(const source of [q.source,...(q.sourceAliases||[])])assert.equal(source.documentUrl,undefined);
  assert.ok(q.knowledgePoints.includes(q.topic));
  assert.ok(q.explanation.trim().length>10,q.id);
  assert.doesNotMatch(q.prompt,/待核对公式|【答案】|【详解】|参考答案/,q.id);
  if(q.type==='fill'){
   assert.equal(answers.check(q,q.answer).passed,true,q.id);
   assert.equal(answers.check(q,'').passed,false,q.id);
   assert.equal(answers.check(q,'完全无关答案').passed,false,q.id);
  }
  if(q.type==='choice'||q.type==='multiple')assert.equal(q.options.length,4,q.id);
  for(const text of [q.prompt,...q.options,String(q.answer),q.explanation]){
   assert.doesNotMatch(text,/【(?:详解|解答|答案)】/,q.id);
   assert.doesNotMatch(text,/<\/?(?:p|img|table|script)\b/);
   assert.doesNotMatch(context.GrowingMathFormat.html(text),/math-format-error/,q.id);
  }
  for(const field of ['diagram','explanationDiagram']){
   const html=q[field]||'';assert.doesNotMatch(html,/data:|https?:|\bon\w+=|<script|<table/,q.id);
   for(const m of html.matchAll(/src=["']([^"']+)/g)){
    assert.match(m[1],/^thermal-source-assets\/[a-z0-9-]+\.png$/);
    const bytes=fs.readFileSync(path.join(web,m[1]));assert.equal(bytes.subarray(1,4).toString(),'PNG');
    assert.ok(bytes.readUInt32BE(16)>0&&bytes.readUInt32BE(20)>0);
   }
  }
 }
});

test('separate thermal snapshots never mutate the old trial banks or original data',()=>{
 assert.equal(trial.bank('physics-8a-01').questions.length,50);
 assert.equal(trial.bank('math-8a-05').questions.length,39);
 const before=api.bank(bank.unit).questions[0].prompt;
 const copy=api.bank(bank.unit);copy.questions[0].prompt='mutated';copy.nodes.push('foreign');
 assert.equal(api.bank(bank.unit).questions[0].prompt,before);
 assert.equal(api.bank(bank.unit).nodes.length,8);
 assert.equal(api.bank('physics-8a-01'),null);
});
