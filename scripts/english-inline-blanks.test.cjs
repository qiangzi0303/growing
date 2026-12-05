const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('../learning-ui/node_modules/jsdom');
const root=path.resolve(__dirname,'../app/src/main/assets/web/app-design');
const html=fs.readFileSync(path.join(root,'english-point-scenes.html'),'utf8');
const clone=value=>JSON.parse(JSON.stringify(value));

function setup(unit='english-8a-05',lesson='verb-to',point='plan',records={}){
 const dom=new JSDOM(html,{runScripts:'outside-only',pretendToBeVisual:true,url:'https://test.invalid/english-point-scenes.html?'+new URLSearchParams({unit,lesson,point,practice:'1',embed:'1'})});
 const w=dom.window,d=w.document,load=f=>w.eval(fs.readFileSync(path.join(root,f),'utf8'));
 w.matchMedia=()=>({matches:false,addEventListener(){}});
 w.HTMLElement.prototype.scrollIntoView=()=>{};
 load('grammar-scenes/course-registry.js');
 for(const f of w.GrowingEnglishPointCourses.assets[unit])load('grammar-scenes/'+f);
 const P=w.GrowingEnglishPointCourses.get(unit).practice;
 load('grammar-scenes/unit5-study.js');
 const bridge={read:(lesson,id)=>clone(records[lesson+':'+id]||null),write(lesson,id,record,previous){
  const saved=P.savedRecord(P.point(lesson,id),record,previous);records[lesson+':'+id]=clone(saved);return saved;
 }};
 w.GrowingEnglishPointStudy.connect(bridge);
 return {w,d,P,records,bridge,close:()=>w.close(),select:point=>w.GrowingEnglishPointStudy.selectPoint(point),
  form:id=>d.querySelector('form[data-question="'+id+'"]'),
  input(id,i,value){const input=d.querySelector('input[data-question="'+id+'"][data-blank="'+i+'"]');input.value=value;input.dispatchEvent(new w.Event('input',{bubbles:true}));},
  submit(form){form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));}
 };
}

test('every current English fill renders exactly once at its prompt marker, including passages and initial letters',()=>{
 let count=0,multiple=0,passages=0,hints=0;
 for(let n=1;n<=8;n++){
  const s=setup('english-8a-0'+n);
  try{for(const [lesson,points] of Object.entries(s.P.groups)){
   s.d.querySelector('[data-lesson="'+lesson+'"]').click();
   for(const p of points){
    assert.equal(s.select(p.id),true);
    assert.equal(s.d.querySelectorAll('.blank-fallback').length,0,p.id);
    assert.equal(s.d.querySelectorAll('.point-example input').length,0,'read-only examples remain text');
    assert.equal(s.d.querySelectorAll('.fill-answers input').length,p.questions.filter(q=>q.type==='fill').reduce((n,q)=>n+q.answers.length,0));
    for(const q of p.questions){if(q.type!=='fill')continue;
     count++;if(q.answers.length>1)multiple++;if(q.passage)passages++;
     const inputs=[...s.d.querySelectorAll('input[data-question="'+q.id+'"]')];
     assert.equal(inputs.length,q.answers.length,q.id);
     inputs.forEach((input,i)=>{
      assert.equal(input.dataset.blank,String(i));assert.ok(input.closest('.question-passage'));
      assert.ok(input.hasAttribute('placeholder'));assert.ok(input.getAttribute('aria-label'));
      if(q.passage){assert.equal(input.previousElementSibling.textContent,String(q.blankNumber));assert.equal(input.placeholder,' ');}
      else{
       const markers=[...q.prompt.matchAll(/(?:\b[A-Za-z])?_{2,}/g)],marker=markers[i];
       const start=i?markers[i-1].index+markers[i-1][0].length:0;
       assert.equal(input.parentNode.previousSibling.textContent,q.prompt.slice(start,marker.index));
       const hint=marker[0].replace(/_/g,'');assert.equal(input.placeholder,hint?hint+'…':' ');if(hint)hints++;
      }
     });
    }
   }
  }}finally{s.close();}
 }
 assert.equal(count,392);assert.equal(multiple,190);assert.equal(passages,4);assert.equal(hints,1);
});

test('multiple blanks retain answer indices, drafts, all-or-nothing scoring, retry and legacy history',()=>{
 const records={'verb-to:plan':{version:1,index:0,answers:{},best:9,extra:{keep:true}}};
 const s=setup('english-8a-05','verb-to','plan',records),p=s.P.point('verb-to','plan'),q=p.questions.find(q=>q.answers?.length>1);
 try{
  s.input(q.id,0,q.answers[0][0]);s.submit(s.form(q.id));
  assert.match(s.form(q.id).querySelector('.question-feedback').textContent,/请填写所有空格/);
  assert.equal(records['verb-to:plan'].answers[q.id].checked,false);
  s.input(q.id,1,'wrong');s.submit(s.form(q.id));
  assert.equal(s.P.score(p,records['verb-to:plan']),0);
  assert.equal(s.form(q.id).querySelectorAll('input:disabled').length,2);
  s.form(q.id).querySelector('[data-action="retry-question"]').click();
  assert.equal(s.form(q.id).querySelector('input[data-blank="1"]').value,'wrong');
  s.input(q.id,1,q.answers[1][0]);s.submit(s.form(q.id));
  assert.equal(s.P.score(p,records['verb-to:plan']),1);
  assert.deepEqual(records['verb-to:plan'].answers[q.id].texts,Array.from(q.answers,forms=>forms[0]));
  assert.equal(records['verb-to:plan'].wrongCounts[q.id],1);
  assert.equal(records['verb-to:plan'].legacyBest,9);
  assert.deepEqual(records['verb-to:plan'].extra,{keep:true});
 }finally{s.close();}
 const restored=setup('english-8a-05','verb-to','plan',records);
 try{assert.equal(restored.form(q.id).querySelector('input').value,q.answers[0][0]);assert.equal(restored.form(q.id).querySelectorAll('input:disabled').length,2);}finally{restored.close();}
});

test('numbered passages save each question separately and preserve partial drafts across failed save and retry',()=>{
 const s=setup('english-8a-01','reading','evidence'),p=s.P.point('reading','evidence'),questions=p.questions.filter(q=>q.passage);
 try{
  assert.equal(questions.length,3);
  const first=questions[0],form=s.form(first.id);
  assert.equal(form.querySelectorAll('input').length,questions.length);
  const write=s.bridge.write;s.bridge.write=()=>{throw Error('test save failure');};
  s.input(first.id,0,first.answers[0][0]);
  assert.match(s.d.getElementById('save-status').textContent,/未保存.*test save failure/);
  assert.equal(s.form(first.id).querySelector('input').value,first.answers[0][0]);
  assert.equal(s.form(first.id).querySelectorAll('input:disabled').length,questions.length);
  s.bridge.write=write;s.d.getElementById('retry-save').click();
  s.select('evidence');
  assert.equal(s.form(first.id).querySelector('input').value,first.answers[0][0]);
  for(const q of questions)s.input(q.id,0,q.answers[0][0]);
  s.submit(s.form(first.id));
  assert.equal(s.P.score(p,s.records['reading:evidence']),questions.length);
  for(const q of questions){assert.equal(s.records['reading:evidence'].answers[q.id].texts[0],q.answers[0][0]);assert.equal(s.records['reading:evidence'].answers[q.id].checked,true);}
 }finally{s.close();}
});
