const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('../learning-ui/node_modules/jsdom');
const web=path.resolve(__dirname,'../app/src/main/assets/web'),key='growing-paper-draft-v1:midterm-parallel-20261029';
const read=file=>fs.readFileSync(path.join(web,file),'utf8');
function setup(saved){
 const dom=new JSDOM(read('app-design/math-exam-practice.html'),{runScripts:'outside-only',pretendToBeVisual:true,url:'https://test.invalid/math-exam-practice.html'}),w=dom.window,d=w.document;
 w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};
 if(saved)w.localStorage.setItem(key,JSON.stringify(saved));
 for(const file of ['cloud/vendor/katex/katex.min.js','cloud/math-format.js','app-design/math-exam-practice-data.js','app-design/math-exam-practice-links.js','app-design/math-exam-practice.js'])w.eval(read(file));
 return {w,d,paper:w.GrowingParallelPaper,close:()=>w.close(),saved:()=>JSON.parse(w.localStorage.getItem(key)),
  input(n,value){const el=d.querySelector('#question-'+n+' .fill-answer');el.value=value;el.dispatchEvent(new w.Event('input',{bubbles:true}));return el;},
  flush(){w.dispatchEvent(new w.Event('pagehide'));}};
}

test('the actual paper renders seven single blanks in place, keeping formula structure and other question controls',()=>{
 const s=setup();try{
  const fills=s.paper.questions.filter(q=>q.type==='fill');assert.equal(fills.length,7);
  assert.equal(s.d.querySelectorAll('.fill-label').length,0);
  assert.equal(s.d.querySelectorAll('input.fill-answer').length,7);
  for(const q of fills){
   assert.equal([...q.prompt.matchAll(/_{2,}/g)].length,1);
   const host=s.d.querySelector('#question-'+q.n),prompt=host.querySelector('.prompt');
   assert.equal(host.querySelectorAll('input').length,1);
   assert.ok(prompt.querySelector('input[aria-label]'));
   assert.doesNotMatch(prompt.textContent,/_{2,}/);
   const original=s.d.createElement('div');original.innerHTML=s.w.GrowingMathFormat.html(q.prompt);
   assert.deepEqual([...prompt.querySelectorAll('.katex')].map(el=>el.innerHTML),[...original.querySelectorAll('.katex')].map(el=>el.innerHTML));
  }
  assert.equal(s.d.querySelectorAll('.choices input[type=radio]').length,32);
  assert.equal(s.d.querySelectorAll('input[type=file]').length,16);
 }finally{s.close();}
});

test('multi-value and formula text save verbatim, restore, grade with the existing rules, and clear without a second input',()=>{
 let s=setup(),saved;try{
  s.input(10,'8,-8');s.input(12,'\\frac{1}{2}');s.flush();saved=s.saved();
  assert.equal(saved.answers[10],'8,-8');assert.equal(saved.answers[12],'\\frac{1}{2}');
 }finally{s.close();}
 s=setup(saved);try{
  assert.equal(s.d.querySelector('#question-10 input').value,'8,-8');
  assert.equal(s.d.querySelector('#question-12 input').value,'\\frac{1}{2}');
  s.input(12,'1/2');s.d.querySelector('#submit').click();
  assert.match(s.d.querySelector('#assessment-10').textContent,/正确 · 3\/3分/);
  assert.match(s.d.querySelector('#assessment-12').textContent,/正确 · 3\/3分/);
  assert.equal(s.d.querySelectorAll('#question-10 input').length,1);
  const el=s.input(10,'');s.flush();saved=s.saved();
  assert.equal(saved.answers[10],'');assert.equal(saved.submitted,false);
  assert.ok(el.parentElement.classList.contains('is-empty'));
  assert.equal(s.d.querySelector('#assessment-10').textContent,'');
 }finally{s.close();}
 s=setup(saved);try{assert.equal(s.d.querySelector('#question-10 input').value,'');}finally{s.close();}
});

test('restart clears all inline values, persisted answers, widths and feedback while restoring empty state',()=>{
 const s=setup();try{
  s.input(9,'x不等于4');s.input(10,'8,-8');s.d.querySelector('#submit').click();
  s.d.querySelector('#restart').click();
  assert.deepEqual(s.saved().answers,{});assert.equal(s.saved().submitted,false);
  for(const input of s.d.querySelectorAll('.fill-answer')){
   assert.equal(input.value,'');assert.equal(input.style.width,'5ch');assert.ok(input.parentElement.classList.contains('is-empty'));
  }
  assert.equal(s.d.querySelector('#report').hidden,true);
  assert.equal(s.d.querySelectorAll('.feedback').length,0);
 }finally{s.close();}
});
