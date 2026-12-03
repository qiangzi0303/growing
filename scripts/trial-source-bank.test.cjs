const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../app/src/main/assets/web/app-design');
const bank=require(path.join(root,'trial-source-bank.js'));
const answer=require(path.join(root,'math-source-answer.js'));
const math=bank.bank('math-8a-05'),physics=bank.bank('physics-8a-01');
const qs=[...math.questions,...physics.questions],get=id=>qs.find(q=>q.id===id);
const plain=value=>JSON.parse(JSON.stringify(value));
function browserBank(expanded=false){
 const context={};vm.createContext(context);
 for(const file of [...(expanded?['jiangnanhui-source-data.js','jiangnanhui-source-bank.js']:[]),'trial-source-bank.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context);
 return context.GrowingTrialSourceBank;
}
const original=browserBank(),originalMath=plain(original.bank(math.unit)),originalPhysics=plain(original.bank(physics.unit));
const originalQuestions=[...originalMath.questions,...originalPhysics.questions],originalIds=new Set(originalQuestions.map(q=>q.id));
const reviewed=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/jiangnanhui-20261202/reviewed-sources.json'),'utf8'));
const manifest=require(path.join(root,'jiangnanhui-source-manifest.js'));

test('expanded variable-count banks preserve originals and expose exactly the reviewed application questions',()=>{
 assert.equal(math.variableCount,true);assert.equal(physics.variableCount,true);
 assert.equal(math.nodes.length,7);assert.equal(physics.nodes.length,8);
 assert.equal(originalMath.questions.length,39);assert.equal(originalPhysics.questions.length,50);
 assert.deepEqual(plain(original.questions('function-variable')),[]);assert.deepEqual(plain(original.questions('linear-function')),[]);
 assert.equal(bank.bank('unknown'),null);assert.deepEqual(bank.questions('unknown'),[]);
 assert.deepEqual(originalMath.questions.reduce((n,q)=>(n[q.type]++,n),{choice:0,fill:0,solution:0}),{choice:11,fill:12,solution:16});
 assert.deepEqual(originalPhysics.questions.reduce((n,q)=>(n[q.type]++,n),{choice:0,fill:0,solution:0}),{choice:23,fill:15,solution:12});
 for(const [current,base] of [[math,originalMath],[physics,originalPhysics]]){
  const pack=reviewed.units[current.unit];
  assert.deepEqual(current.nodes,base.nodes);assert.equal(current.revision,base.revision);
  assert.deepEqual(current.diagnosticQuestions,base.questions);
  assert.equal(current.preserveHistory,true);assert.equal(current.preserveDiagnostics,false);
  assert.ok(current.applicationVersion.startsWith(reviewed.revision+'-'));
  assert.deepEqual(current.questions.map(q=>q.id),[...base.questions,...pack.questions].map(q=>q.id));
  assert.deepEqual(pack.questions.map(q=>q.id).sort(),manifest.questions.filter(q=>q.unit===current.unit).map(q=>q.id).sort());
  for(const expected of [...base.questions,...pack.questions]){
   const actual=current.questions.find(q=>q.id===expected.id);
   assert.deepEqual(actual,{...expected,bankRevision:base.revision,...(pack.aliases?.[expected.id]?{sourceAliases:[...(expected.sourceAliases||[]),...pack.aliases[expected.id]]}:{})},expected.id);
  }
  for(const node of current.nodes){
   assert.deepEqual(bank.questions(node),current.questions.filter(q=>q.topic===node&&q.application),node);
   assert.equal(bank.forNode(node).unit,current.unit);
  }
 }
 for(const node of ['function-variable','linear-function'])assert.ok(bank.questions(node).length,'new reviewed questions fill '+node);
 for(const id of ['jnh-157764-3','jnh-159111-8']){
  const q=get(id);assert.equal(q.application,false);assert.ok(!bank.questions(q.topic).some(item=>item.id===id),id);
 }
 const native=require(path.join(root,'math-source-bank.js')).bank('math-8a-04'),extended=bank.bank('math-8a-04');
 assert.equal(extended.preserveDiagnostics,true);
 for(const q of native.questions)assert.ok(extended.questions.some(item=>item.id===q.id),q.id);
});

test('stable IDs, bank revisions, source locations and original types stay internally consistent',()=>{
 assert.equal(new Set(qs.map(q=>q.id)).size,qs.length);
 assert.equal(new Set(qs.map(q=>q.signature)).size,qs.length);
 for(const q of qs){
  const b=bank.bank(q.unitId);assert.ok(b.nodes.includes(q.topic));
  if(originalIds.has(q.id)||q.subject==='physics')assert.ok(Array.isArray(q.knowledgePoints),q.id);
  if(q.knowledgePoints){assert.ok(q.knowledgePoints.includes(q.topic),q.id);assert.ok(q.knowledgePoints.every(n=>b.nodes.includes(n)),q.id);}
  assert.equal(q.bankRevision,bank.revision);assert.equal(q.reviewStatus,'verified');
  assert.ok(q.source.title&&q.source.questionNumber&&q.source.documentId);
  if(originalIds.has(q.id))assert.ok(Number.isInteger(q.source.page)&&q.source.page>0,q.id);
  else {
   assert.equal(q.source.url,'https://szzx100.cn/Item/'+q.source.documentId+'.aspx',q.id);
   assert.ok(reviewed.units[q.unitId].resources.some(r=>r.documentId===q.source.documentId),q.id);
   if(q.source.page!==undefined)assert.ok(Number.isInteger(q.source.page)&&q.source.page>0,q.id);
   if(q.source.pages!==undefined)assert.ok(Array.isArray(q.source.pages)&&q.source.pages.length>0&&q.source.pages.every(page=>Number.isInteger(page)&&page>0),q.id);
  }
  assert.equal(typeof q.prompt,'string');assert.ok(q.prompt.trim(),q.id);
  assert.equal(typeof q.explanation,'string');assert.ok(q.explanation.trim(),q.id);
  if(originalIds.has(q.id))assert.ok(q.explanation.length>15,q.id);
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

// Pin reviewed static markup instead of permitting arbitrary SVG or table HTML.
const sha256=value=>require('node:crypto').createHash('sha256').update(value).digest('hex');
const reviewedMarkup={
 'jnh-143346-13':'91df0417b28e732f2a99dfd1c376eb0e0f858cdeb5274243fe822fc001296ad8',
 'jnh-143346-8':'ac9a32f16aeb4fb2028707cf27710f348d29b053a99e7f85420bb81b768f6faa'
};
function mediaImages(html,id,field){
 if(!html)return [];
 if(reviewedMarkup[id]&&field==='diagram'){
  assert.equal(sha256(html),reviewedMarkup[id],id+' reviewed markup');
  return [];
 }
 assert.doesNotMatch(html,/\bon\w+\s*=|data:|https?:|javascript:|\.\./i,id);
 const images=[];
 const rest=html.replace(/<div style="(?:display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start|flex:1 1 140px;min-width:0;max-width:240px)">|<\/div>|<p>图[A-D]<\/p>/g,'')
  .replace(/<(?:div|span)>(?:[A-D]\. )?|<\/span>/g,'')
  .replace(/<img\b((?:\s+(?:src|alt|width|height|style)="[^"<>]*")*)\s*\/?>/g,(tag,attrs)=>{
   const values={};
   for(const [,name,value] of attrs.matchAll(/(src|alt|width|height|style)="([^"]*)"/g)){
    assert.equal(values[name],undefined,id+' duplicate media attribute');values[name]=value;
    if(name==='style')assert.equal(value,'max-width:100%;height:auto',id);
    if(name==='width'||name==='height')assert.match(value,/^\d+(?:\.\d+)?$/,id);
   }
   const rel=values.src;
   assert.match(rel,/^(?:trial-source-assets\/[a-z0-9-]+\.png|jiangnanhui-source-assets\/(?:math|physics)\/[a-z0-9-]+\.(?:png|svg))$/,id);
   const file=path.resolve(root,rel);assert.ok(file.startsWith(root+path.sep),id);
   const bytes=fs.readFileSync(file);
   if(rel.endsWith('.svg')){
    assert.equal(id,'jnh-157764-5-occ2');assert.equal(field,'explanationDiagram');
    assert.equal(rel,'jiangnanhui-source-assets/math/8a695cfad9221be500b64d3e.svg');
    assert.equal(sha256(bytes),'8a695cfad9221be500b64d3e4183e2f8067085403c62aeffd5742c6e8ec4a74c');
   }else{
    assert.deepEqual(bytes.subarray(0,8),Buffer.from([137,80,78,71,13,10,26,10]),id);
    assert.ok(bytes.readUInt32BE(16)>20&&bytes.readUInt32BE(20)>20,id);
   }
   images.push(rel);return '';
  });
 assert.equal(rest.trim(),'',id+' unexpected media markup');
 return images;
}

test('question prose contains no embedded HTML, source watermarks or answer headings',()=>{
 const invalid=[];
 for(const q of qs)for(const [field,value] of [['prompt',q.prompt],...q.options.map((value,i)=>['option '+i,value]),['answer',String(q.answer)],['explanation',q.explanation]]){
  if(/<\/?(?:p|img|table|svg|script)\b|data:image|江南汇|Jyeoo|【解答】|【答案】|参考答案/i.test(value))invalid.push(q.id+': '+field);
 }
 assert.deepEqual(invalid,[],'HTML in prose is escaped by the classroom formatter; keep figures in diagram fields');
});

test('question and explanation media retain local asset safety and reviewed SVG identities',()=>{
 for(const q of qs){
  const images=mediaImages(q.diagram,q.id,'diagram');
  mediaImages(q.explanationDiagram,q.id,'explanationDiagram');
  if(q.questionImages)assert.deepEqual(q.questionImages,images,q.id);
  if(q.questionImage!==undefined)assert.equal(q.questionImage,images[0],q.id);
  if(!originalIds.has(q.id))continue;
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

test('media checks reject active markup, remote paths and altered SVG drawings',()=>{
 const local='jiangnanhui-source-assets/math/93dd98e868980b788454f174.png';
 for(const html of [
  '<img src="https://example.com/a.png">','<img src="//example.com/a.png">',
  '<img src="data:image/png;base64,AA==">','<img src="../outside.png">',
  '<img src="jiangnanhui-source-assets/math/&#46;&#46;/outside.png">',
  `<img src="${local}" onerror = "alert(1)">`,`<img src="${local}" style="background:url(x)">`,
  `<img src="${local}" src="other.png">`,'<script>alert(1)</script>',
  '<svg><foreignObject>unsafe</foreignObject></svg>',
  '<img src="jiangnanhui-source-assets/math/8a695cfad9221be500b64d3e.svg">'
 ])assert.throws(()=>mediaImages(html,'unreviewed','diagram'),undefined,html);
 assert.throws(()=>mediaImages(get('jnh-143346-13').diagram.replace('<svg ','<svg onload="alert(1)" '),'jnh-143346-13','diagram'));
});

test('all question, option and help formulas render through the real shared formatter',()=>{
 const context={katex:require('../cloudflare/node_modules/katex')};vm.createContext(context);
 vm.runInContext(fs.readFileSync(path.resolve(root,'../cloud/math-format.js'),'utf8'),context);
 for(const q of qs)for(const value of [q.prompt,...q.options,String(q.answer),q.explanation])assert.doesNotMatch(context.GrowingMathFormat.html(value),/math-format-error/,q.id);
});

test('browser global API and returned snapshots cannot mutate the stored bank',()=>{
 const browser=browserBank(true);
 for(const api of [bank,browser])for(const current of [math,physics]){
  assert.deepEqual(plain(api.bank(current.unit)),current);
  for(const node of current.nodes)assert.deepEqual(plain(api.questions(node)),bank.questions(node));
  const snapshot=api.bank(current.unit);snapshot.diagnosticQuestions[0].prompt='changed';
  snapshot.questions.at(-1).source.title='changed';snapshot.nodes.push('changed');
  assert.deepEqual(plain(api.bank(current.unit)),current);
 }
 const before=bank.questions('line-graph')[0].prompt;
 const first=bank.questions('line-graph');first[0].prompt='changed';first[0].source.note='changed';
 assert.equal(bank.questions('line-graph')[0].prompt,before);
 const b=bank.bank('physics-8a-01');b.nodes.push('changed');b.questions[0].options[0]='changed';
 assert.equal(bank.bank('physics-8a-01').nodes.length,8);assert.notEqual(bank.bank('physics-8a-01').questions[0].options[0],'changed');
});

test('corrected numeric boundaries and physics results are supported by independent calculations',()=>{
 assert.equal(answer.check(get('jnh-157758-14'),String(2/(2-1))).passed,true);
 const increasing=get('jnh-157758-17');assert.equal(answer.check(increasing,'m>3').passed,true);assert.equal(answer.check(increasing,'m>=3').passed,false);
 assert.ok(3.01-3>0);assert.equal(3-3,0);
 const slope=get('jnh-157759-3');assert.equal(slope.options[slope.answer],'\\('+((-2-1)/1)+'\\)');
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
