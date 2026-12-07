import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const base=new URL('../../app/src/main/assets/web/app-design/',import.meta.url);
const clone=value=>JSON.parse(JSON.stringify(value));
test('point practice first two wrong submissions show only knowledge and count, third reveals solution after reload',()=>{
 for(const unit of ['english-8a-02','english-8a-03','english-8a-04','english-8a-05','english-8a-06','english-8a-07','english-8a-08']){
  let s=setup(unit);try{
   const q=s.point.questions.find(q=>q.type!=='fill');
   for(let count=1;count<=3;count++){
    if(count>1)s.form(q).querySelector('[data-action=retry-question]').click();
    s.choose(q,(q.answer+1)%q.options.length);s.submit(q);const writes=s.writes;s.submit(q);assert.equal(s.writes,writes);
    assert.equal(s.saved().wrongCounts[q.id],count);
    s.form(q).querySelector('.question-help-trigger').click();const dialog=s.w.document.querySelector('dialog');
    assert.match(dialog.textContent,new RegExp('已做错 '+count+' 次'));
    assert.equal(!!dialog.querySelector('.question-help-answer'),count>=3);assert.equal(!!dialog.querySelector('.question-help-explanation'),count>=3);
    if(count<3){assert.deepEqual([...dialog.querySelectorAll('section h3')].map(el=>el.textContent),['考核知识点']);assert.ok(dialog.querySelector('.question-help-knowledge .question-help-wrong-count'));assert.ok(!dialog.textContent.includes(q.explanation));}
    s.w.document.querySelector('[aria-label="关闭题目详情"]').click();
    if(count===1){const records=clone(s.records);s.close();s=setup(unit,records);assert.equal(s.saved().wrongCounts[q.id],1);}
   }
  }finally{s.close();}
 }
});
test('mixed passage hints never reveal other blanks early and failed save retries count once',()=>{
 const s=setup('english-8a-01');try{
  const group=s.point.questions.filter(q=>q.passageId),q=group[0];
  group.forEach((item,i)=>s.fill(item,i?item.answers.map(a=>a[0]):['wrong']));
  s.fail(true);s.submit(q);assert.equal(s.saved().wrongCounts?.[q.id],undefined);assert.equal(s.form(q).querySelector('.question-help-trigger'),null);
  s.fail(false);s.w.document.querySelector('#retry-save').click();assert.equal(s.saved().wrongCounts[q.id],1);
  s.form(q).querySelector('.question-help-trigger').click();const dialog=s.w.document.querySelector('dialog');assert.equal(dialog.querySelector('.question-help-answer'),null);assert.match(dialog.textContent,/已做错 1 次/);
  s.w.document.querySelector('[aria-label="关闭题目详情"]').click();
  for(let count=2;count<=3;count++){s.form(q).querySelector('[data-action=retry-question]').click();s.submit(q);assert.equal(s.saved().wrongCounts[q.id],count);}
  s.form(q).querySelector('.question-help-trigger').click();assert.ok(dialog.querySelector('.question-help-answer'));assert.ok(dialog.querySelector('.question-help-explanation'));
  for(const item of group.slice(1))assert.equal(s.saved().wrongCounts[item.id],0);
 }finally{s.close();}
});
function setup(unit='english-8a-02',records={},prepare=()=>{}){
 const dom=new JSDOM(readFileSync(new URL('english-point-scenes.html',base),'utf8'),{url:'https://test.invalid/english-point-scenes.html?unit='+unit+'&lesson=reading&embed=1&practice=1',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 w.matchMedia=()=>({matches:false,addEventListener(){}});
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
 const load=file=>w.eval(readFileSync(new URL(file,base),'utf8'));
 load('grammar-scenes/course-registry.js');for(const file of w.GrowingEnglishPointCourses.assets[unit])load('grammar-scenes/'+file);
 const P=w.GrowingEnglishPointCourses.get(unit).practice;
 prepare(P);
 load('grammar-scenes/unit5-study.js');let fail=false,writes=0;
 w.GrowingEnglishPointStudy.connect({read:(l,p)=>records[l+':'+p]||null,write(l,p,r,expected){if(fail)throw Error('quota');assert.deepEqual(clone(expected),clone(records[l+':'+p]||null));const saved=P.savedRecord(P.point(l,p),r,expected);records[l+':'+p]=clone(saved);writes++;return saved;}});
 const point=P.groups.reading.find(p=>p.questions.length);w.GrowingEnglishPointStudy.selectPoint(point.id);
 const form=q=>w.document.querySelector('[data-question="'+q.id+'"].practice-question')||w.document.querySelector('input[data-question="'+q.id+'"]').closest('form');
 const choose=(q,index=q.answer)=>{const input=form(q).querySelector('input[value="'+index+'"]');input.checked=true;input.dispatchEvent(new w.Event('change',{bubbles:true}));};
 const fill=(q,values=q.answers.map(forms=>forms[0]))=>values.forEach((value,i)=>{const input=form(q).querySelector('input[data-question="'+q.id+'"][data-blank="'+i+'"]');input.value=value;input.dispatchEvent(new w.Event('input',{bubbles:true}));});
 const submit=q=>form(q).dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
 return {w,dom,P,point,records,form,choose,fill,submit,fail:value=>fail=value,get writes(){return writes;},saved:()=>records['reading:'+point.id],close:()=>dom.window.close()};
}

test('all eight units display every question in the selected point without next/previous paging',()=>{
 for(let n=1;n<=8;n++){
  const s=setup('english-8a-0'+n);try{
   assert.equal([...s.w.document.querySelectorAll('.practice-question')].flatMap(form=>JSON.parse(form.dataset.questions)).length,s.point.questions.length);
   assert.equal(s.w.document.querySelector('#next,#previous'),null);
   assert.equal(s.w.document.querySelector('.question-help-trigger'),null);
   assert.equal(new Set([...s.w.document.querySelectorAll('input[id]')].map(el=>el.id)).size,s.w.document.querySelectorAll('input[id]').length);
  }finally{s.close();}
 }
});

test('shared Lily passage renders once with only this point blanks, and group submit preserves four original question scores',()=>{
 const s=setup('english-8a-01');try{
  const group=s.point.questions.filter(q=>q.passageId),other=s.point.questions.find(q=>!q.passageId);
  assert.equal(group.length,3);assert.equal(s.w.document.querySelectorAll('.practice-question').length,2);
  assert.equal(s.w.document.querySelectorAll('.question-passage').length,2);
  const form=s.form(group[0]);assert.match(form.querySelector('.question-heading').textContent,/39、40、41/);
  assert.equal(form.querySelectorAll('input').length,3);assert.equal((form.textContent.match(/I have a best friend named Lily/g)||[]).length,1);assert.match(form.textContent,/\[42\].*\[43\]/s);
  s.fill(group[0]);const before=s.writes;s.submit(group[0]);assert.equal(s.writes,before);assert.equal(s.saved().answers[group[0].id].checked,false);assert.equal(form.querySelector('.question-help-trigger'),null);
  s.fill(group[1]);s.fill(group[2]);s.fill(other);const otherDraft=clone(s.saved().answers[other.id]),writes=s.writes;
  s.submit(group[1]);assert.equal(s.writes,writes+1);assert.equal(s.P.score(s.point,s.saved()),3);assert.deepEqual(s.saved().answers[other.id],otherDraft);assert.equal(Object.keys(s.saved().answers).length,4);
  const trigger=s.form(group[0]).querySelector('.question-help-trigger');trigger.click();const dialog=s.w.document.querySelector('dialog');assert.match(dialog.querySelector('.question-help-source').textContent,/39、40、41/);assert.doesNotMatch(dialog.querySelector('.question-help-answer').textContent,/第 42|第 43/);s.w.document.querySelector('[aria-label="关闭题目详情"]').click();
  s.submit(group[0]);assert.equal(s.writes,writes+1,'already checked group cannot be saved again');
  s.submit(other);assert.equal(s.P.score(s.point,s.saved()),4);assert.match(s.w.document.querySelector('#score').textContent,/本轮得分 4 \/ 4/);
  s.form(group[0]).querySelector('[data-action=retry-question]').click();assert.ok(group.every(q=>!s.saved().answers[q.id].checked&&s.saved().answers[q.id].lastCorrect));assert.equal(s.saved().answers[other.id].checked,true);assert.equal(s.form(group[0]).querySelector('.question-help-trigger'),null);
 }finally{s.close();}
});

test('partially checked passage restores exactly and atomic failed submission retries without disturbing another question',()=>{
 const seed=setup('english-8a-01');let records;try{
  const [first]=seed.point.questions.filter(q=>q.passageId);seed.fill(first);records=clone(seed.records);records['reading:'+seed.point.id].answers[first.id].checked=true;
 }finally{seed.close();}
 const s=setup('english-8a-01',records);try{
  const group=s.point.questions.filter(q=>q.passageId),other=s.point.questions.find(q=>!q.passageId),firstBefore=clone(s.saved().answers[group[0].id]);
  assert.equal(s.form(group[0]).querySelector('input[data-question="'+group[0].id+'"]').disabled,true);assert.equal(s.form(group[1]).querySelector('input[data-question="'+group[1].id+'"]').disabled,false);assert.equal(s.form(group[0]).querySelector('.question-help-trigger'),null);
  s.fill(group[1]);s.fill(group[2]);s.fill(other);const before=clone(s.saved()),writes=s.writes;s.fail(true);s.submit(group[0]);assert.deepEqual(s.saved(),before);assert.equal(s.form(group[0]).querySelector('.question-help-trigger'),null);assert.ok([...s.w.document.querySelectorAll('.practice-question input')].every(input=>input.disabled));
  s.fail(false);s.w.document.querySelector('#retry-save').click();assert.equal(s.writes,writes+1);assert.deepEqual(s.saved().answers[group[0].id],firstBefore);assert.deepEqual(s.saved().answers[other.id],before.answers[other.id]);assert.equal(s.P.score(s.point,s.saved()),3);
 }finally{s.close();}
});

test('generic multi blanks stay inline, first-letter hints do not duplicate typed words, and unmatched prompts retain every field',()=>{
 let multi,fallback;
 const s=setup('english-8a-02',{},P=>{const fills=P.groups.reading[0].questions.filter(q=>q.type==='fill');[multi,fallback]=fills;multi.prompt='She is ___ and h___ today.';multi.answers=[['honest'],['humorous']];fallback.prompt='Write the two descriptions.';fallback.answers=[['kind'],['helpful']];});try{
  const passage=s.form(multi).querySelector('.question-passage');assert.equal(passage.querySelectorAll('input').length,2);assert.equal(passage.querySelectorAll('label').length,0);assert.equal(passage.querySelectorAll('input')[1].placeholder,'h…');assert.equal(passage.textContent,'She is  and  today.');assert.equal(s.form(multi).querySelector('.blank-fallback'),null);
  s.fill(multi);s.submit(multi);assert.deepEqual(s.saved().answers[multi.id].texts,['honest','humorous']);assert.equal(s.form(multi).querySelectorAll('.answer-verdict').length,2);
  assert.equal(s.form(fallback).querySelectorAll('.blank-fallback input').length,2);s.fill(fallback);s.submit(fallback);assert.deepEqual(s.saved().answers[fallback.id].texts,['kind','helpful']);
 }finally{s.close();}
});

test('independent choice and fill drafts persist across rerender, point change and reload; help requires saved submission',()=>{
 const s=setup();try{
  const choice=s.point.questions.find(q=>q.type!=='fill'),fill=s.point.questions.find(q=>q.type==='fill');
  s.choose(choice);s.fill(fill);assert.equal(s.w.document.querySelector('.question-help-trigger'),null);
  const draft=clone(s.saved());s.submit(choice);
  assert.deepEqual(clone(s.saved().answers[fill.id]),draft.answers[fill.id]);assert.ok(s.form(choice).querySelector('.question-help-trigger'));assert.equal(s.form(fill).querySelector('.question-help-trigger'),null);
  assert.equal(s.form(choice).querySelector('.answer-verdict').textContent,'答对');assert.equal(s.form(choice).querySelectorAll('.answer-verdict').length,1);
  s.submit(fill);assert.ok(s.form(fill).querySelector('.question-help-trigger'));assert.match(s.w.document.querySelector('#score').textContent,/已作答 2 \/ 10 题.*本轮得分 2 \/ 10/);
  const trigger=s.form(fill).querySelector('.question-help-trigger');trigger.click();
  assert.deepEqual([...s.w.document.querySelectorAll('dialog section h3')].map(el=>el.textContent),['考核知识点','答案','解析','题目来源']);
  s.w.document.querySelector('[aria-label="关闭题目详情"]').click();assert.equal(s.w.document.activeElement,trigger);
  const other=s.P.groups.reading.find(p=>p.id!==s.point.id);s.w.GrowingEnglishPointStudy.selectPoint(other.id);s.w.GrowingEnglishPointStudy.selectPoint(s.point.id);
  assert.ok(s.form(choice).querySelector('input:checked'));assert.ok(s.form(fill).querySelector('.question-help-trigger'));
  const again=setup('english-8a-02',s.records);try{assert.ok(again.form(choice).querySelector('.question-help-trigger'));assert.equal(again.form(fill).querySelector('input').value,fill.answers[0][0]);}finally{again.close();}
 }finally{s.close();}
});

test('wrong result stays beside the selected answer, redo hides details while preserving history and other questions',()=>{
 const s=setup();try{
  const q=s.point.questions.find(q=>q.type!=='fill');s.choose(q,(q.answer+1)%q.options.length);s.submit(q);
  assert.equal(s.form(q).dataset.feedback,'incorrect');assert.equal(s.form(q).querySelectorAll('.answer-verdict').length,1);assert.equal(s.form(q).querySelector('.answer-verdict').textContent,'答错');
  assert.equal(s.form(q).querySelector('label.correct'),null,'correct answer is not leaked');
  s.form(q).querySelector('[data-action="retry-question"]').click();assert.equal(s.form(q).querySelector('.question-help-trigger'),null);assert.equal(s.form(q).querySelector('.answer-verdict'),null);assert.equal(s.form(q).dataset.feedback,'incorrect');
  s.choose(q);s.submit(q);assert.equal(s.form(q).querySelector('.answer-verdict').textContent,'答对');assert.equal(s.saved().answers[q.id].checked,true);
 }finally{s.close();}
});

test('save failure retains all drafts, hides details and locks switching until retry saves exactly once',()=>{
 const s=setup();try{
  const q=s.point.questions.find(q=>q.type!=='fill'),fill=s.point.questions.find(q=>q.type==='fill');s.choose(q);s.fill(fill);const before=clone(s.saved()),writes=s.writes;
  s.fail(true);s.submit(q);assert.deepEqual(s.saved(),before);assert.equal(s.form(q).querySelector('.question-help-trigger'),null);assert.match(s.w.document.querySelector('#save-status').textContent,/未保存/);
  assert.equal(s.w.GrowingEnglishPointStudy.selectPoint(s.P.groups.reading.find(p=>p.id!==s.point.id).id),false);
  assert.ok([...s.w.document.querySelectorAll('.practice-question input')].every(el=>el.disabled));
  s.fail(false);s.w.document.querySelector('#retry-save').click();assert.equal(s.writes,writes+1);assert.equal(s.saved().answers[q.id].checked,true);assert.deepEqual(s.saved().answers[fill.id],before.answers[fill.id]);assert.ok(s.form(q).querySelector('.question-help-trigger'));
 }finally{s.close();}
});

test('empty trial point shows no impossible questions and old direct Unit 5 entry remains usable',()=>{
 const s=setup('english-8a-01');try{const empty=s.P.groups.reading.find(p=>!p.questions.length);if(empty){s.w.GrowingEnglishPointStudy.selectPoint(empty.id);assert.equal(s.w.document.querySelectorAll('.practice-question').length,0);assert.match(s.w.document.querySelector('#question-list').textContent,/暂未收录/);}}finally{s.close();}
 const dom=new JSDOM(readFileSync(new URL('english-unit5-scenes.html',base),'utf8'),{url:'https://test.invalid/english-unit5-scenes.html?practice=1',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
 try{w.matchMedia=()=>({matches:false,addEventListener(){}});for(const file of ['unit5-lessons.js','unit5-practice.js','unit5-study.js'])w.eval(readFileSync(new URL('grammar-scenes/'+file,base),'utf8'));assert.equal(w.document.querySelectorAll('.practice-question').length,10);const input=w.document.querySelector('input');input.checked=true;input.dispatchEvent(new w.Event('change',{bubbles:true}));w.document.querySelector('form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));assert.ok(w.document.querySelector('.question-help-trigger'));}finally{w.close();}
});
