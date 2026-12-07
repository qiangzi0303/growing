const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('../console-web/node_modules/jsdom');
const assets=path.join(__dirname,'../app/src/main/assets/web/app-design');
const learningClient=require('./learning-test-client.cjs');

test('visible full-answer guide marks first word and retries assisted while later words stay independent',t=>{
 const h=mount(t),client=learningClient();h.w.GrowingLearning=client.learning;
 assert.ok(h.doc.querySelector('.guide-hint').textContent.includes(h.words[0].en));
 h.fill('wrong');h.key('Enter');assert.equal(h.doc.querySelector('.guide-hint').textContent,'');
 h.fill(h.words[0].en);h.key('Enter');h.key('Enter');
 assert.equal(h.doc.querySelector('.guide-hint').textContent,'');h.fill(h.words[1].en);h.key('Enter');
 assert.deepEqual(client.events().map(e=>e.assisted),[true,true,false]);
});

test('copying the first visible guide answer is assisted on the first submission',t=>{
 const h=mount(t),client=learningClient();h.w.GrowingLearning=client.learning;
 assert.ok(h.doc.querySelector('.guide-hint').textContent.includes(h.words[0].en));h.fill(h.words[0].en);h.key('Enter');
 assert.equal(client.events()[0].assisted,true);assert.equal(client.events()[0].verdict,'correct');
});

test('sentence typing captures genuine submissions and suppresses repeated unchanged wrong answers',t=>{
 const h=mount(t),client=learningClient();h.w.GrowingLearning=client.learning;
 h.fill('wrong-spelling');h.key('Enter');h.key('Enter');assert.equal(client.events().length,1);assert.equal(client.events()[0].verdict,'incorrect');assert.equal(client.events()[0].unitId,'english-8a-02');
 h.fill(h.words[0].en);h.key('Enter');assert.equal(client.events().length,2);assert.equal(client.events()[1].verdict,'correct');assert.equal(client.events()[1].expectedAnswer,h.words[0].en);assert.equal(client.events()[1].source,'english-sentence');
});

function mount(t,mobile=true,records={}){
  const dom=new JSDOM(fs.readFileSync(path.join(assets,'english-sentence-demo.html'),'utf8'),{
    url:'https://test.invalid/english-sentence-demo.html?unit=english-8a-02&topic=reading',runScripts:'outside-only'
  });
  t.after(()=>dom.window.close());
  const w=dom.window;
  for(const [key,value] of Object.entries(records))w.localStorage.setItem(key,value);
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
  w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
  w.matchMedia=()=>({matches:mobile});
  for(const name of ['english-sentence-units-13','english-sentence-units-2','english-sentence-units-45','english-sentence-units-678','english-sentence-data','english-sentence-progress','english-sentence-demo']){
    w.eval(fs.readFileSync(path.join(assets,name+'.js'),'utf8'));
  }
  const doc=w.document,editor=doc.querySelector('#typing-answer');
  doc.querySelector('[data-action=start]').click();
  const key=(key,extra={})=>editor.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...extra}));
  const input=(data,inputType='insertText',extra={})=>{
    const options={data,inputType,bubbles:true,...extra};
    const allowed=editor.dispatchEvent(new w.InputEvent('beforeinput',{cancelable:true,...options}));
    if(allowed&&!editor.readOnly){
      editor.value+=inputType==='insertText'?data:'\n';
      editor.dispatchEvent(new w.InputEvent('input',options));
    }
    return allowed;
  };
  const fill=value=>{editor.value=value;editor.dispatchEvent(new w.InputEvent('input',{inputType:'insertText',bubbles:true}));};
  const sentence=w.SentenceDemo.getPractice('english-8a-02','reading').sentences[0];
  return {w,doc,editor,key,input,fill,sentence,words:w.SentenceDemo.wordPrompts(sentence),
    progress:()=>doc.querySelector('[role=progressbar]').getAttribute('aria-valuenow'),
    points:()=>doc.querySelector('#points').textContent};
}

test('sentence questions retain wrong counts across reload and only reveal answers on the third mistake',t=>{
 let h=mount(t),key=h.w.EnglishSentenceProgress.key('english-8a-02');
 for(let count=1;count<=3;count++){
  h.fill('wrong'+count);h.key('Enter');h.key('Enter');
  const counts=JSON.parse(h.w.localStorage.getItem(key)).wrongCounts;assert.equal(Object.values(counts)[0],count);
  h.doc.querySelector('[data-action=reveal]').click();const dialog=h.doc.querySelector('dialog');
  assert.match(dialog.textContent,new RegExp('已做错 '+count+' 次'));
  assert.equal([...dialog.querySelectorAll('h3')].some(el=>el.textContent==='答案'),count===3);
  assert.deepEqual([...dialog.querySelectorAll('section h3')].map(el=>el.textContent),count<3?['考核知识点']:['考核知识点','答案','解析','题目来源']);
  assert.ok(dialog.querySelector('.question-help-knowledge .question-help-wrong-count'));
  assert.equal(h.doc.querySelector('.revealed-answer').textContent,'');
  h.doc.querySelector('[aria-label="关闭题目详情"]').click();
  if(count===1)h=mount(t,true,{[key]:h.w.localStorage.getItem(key)});
 }
 h.fill(h.words[0].en);h.key('Enter');assert.equal(h.points(),'0','only actually revealing the full answer marks assistance');
});

test('sentence hint-only views do not mark assistance and failed save retries count once',t=>{
 const h=mount(t),key=h.w.EnglishSentenceProgress.key('english-8a-02'),write=h.w.Storage.prototype.setItem;
 h.fill('wrong');h.w.Storage.prototype.setItem=()=>{throw Error('quota');};h.key('Enter');h.key('Enter');
 assert.equal(h.w.localStorage.getItem(key),null);assert.equal(h.editor.value,'wrong');assert.match(h.doc.querySelector('#practice-header').textContent,/未保存/);
 h.w.Storage.prototype.setItem=write;h.doc.querySelector('[data-action=save-progress]').click();
 assert.equal(Object.values(JSON.parse(h.w.localStorage.getItem(key)).wrongCounts)[0],1);
 h.doc.querySelector('[data-action=reveal]').click();h.doc.querySelector('[aria-label="关闭题目详情"]').click();
 h.fill(h.words[0].en);h.key('Enter');assert.equal(h.points(),'300');
});

test('mobile keeps the editor editable and advances once with Space or Enter keydown',t=>{
  const h=mount(t);
  for(const key of [' ','Enter']){
    h.fill(h.words[Number(h.progress())].en);h.key('Enter');
    assert.equal(h.editor.readOnly,false,'keep the mobile keyboard available after a correct answer');
    assert.equal(h.doc.activeElement,h.editor);
    const progress=Number(h.progress()),points=h.points();
    h.key(key);
    assert.equal(h.progress(),String(progress+1));assert.equal(h.points(),points);
    assert.equal(h.editor.value,'');assert.equal(h.doc.activeElement,h.editor);
    assert.equal(h.doc.querySelector('#typing-answer'),h.editor);
    h.key(key,{repeat:true});assert.equal(h.progress(),String(progress+1));
    assert.equal(h.doc.querySelector('.feedback').textContent,'');
  }
});

test('mobile advances on text and newline input without keydown, including noncancelable input',t=>{
  for(const [data,type,cancelable] of [[' ','insertText',true],[null,'insertLineBreak',true],[null,'insertParagraph',true],[' ','insertText',false],[null,'insertLineBreak',false]]){
    const h=mount(t);h.input(h.words[0].en+' ');
    assert(h.doc.querySelector('[data-action=next]'),'the submit space must not also advance');
    assert.equal(h.progress(),'0');assert.equal(h.points(),'1000');
    h.input(data,type,{cancelable});
    assert.equal(h.progress(),'1',type+' advances after a correct answer');
    assert.equal(h.editor.value,'');assert.equal(h.points(),'1000');
    assert.equal(h.doc.activeElement,h.editor);
    assert.equal(h.doc.querySelector('.feedback').textContent,'');
  }
});

test('completed answers ignore ordinary edits, IME composition and repeated confirmation keys',t=>{
  const h=mount(t);h.fill(h.words[0].en);h.key('Enter');
  const answer=h.editor.value;
  h.input('x');assert.equal(h.editor.value,answer);
  h.input('x','insertText',{cancelable:false});assert.equal(h.editor.value,answer);
  h.key('Enter',{repeat:true});h.key(' ',{isComposing:true});h.key('Enter',{keyCode:229});
  h.editor.dispatchEvent(new h.w.CompositionEvent('compositionstart',{bubbles:true}));
  h.input(' ','insertText',{isComposing:true});h.key('Enter');
  h.editor.dispatchEvent(new h.w.CompositionEvent('compositionend',{bubbles:true}));
  assert.equal(h.progress(),'0');assert.equal(h.points(),'1000');assert.equal(h.editor.value,answer);
  h.key('Enter');assert.equal(h.progress(),'1');
});

test('ordinary sentence spaces keep typing; final confirmation preserves score and completion',t=>{
  const h=mount(t);
  for(const word of h.words){h.fill(word.en);h.key('Enter');h.input(' ');}
  assert.equal(h.doc.querySelector('.exercise').dataset.phase,'sentence');
  const points=h.points();h.input(h.words[0].en+' ');
  assert.equal(h.doc.querySelector('[data-action=next]'),null);assert.equal(h.points(),points);
  h.fill(h.sentence.en);h.key('Enter');
  assert.equal(h.points(),String((h.words.length+1)*1000));
  h.input(null,'insertLineBreak');
  assert.equal(h.doc.querySelector('.exercise').dataset.phase,'preview');
  assert.equal(h.progress(),'0');
  const saved=JSON.parse(h.w.localStorage.getItem(h.w.EnglishSentenceProgress.key('english-8a-02')));
  assert.equal(h.w.EnglishSentenceProgress.summary([h.sentence],saved).completed,1);
});

test('desktop keeps next-button focus, keyboard activation and redo scoring',t=>{
  const h=mount(t,false);h.fill(h.words[0].en);h.key('Enter');
  assert.equal(h.doc.activeElement,h.doc.querySelector('[data-action=next]'));
  assert.equal(h.editor.readOnly,true);
  h.doc.querySelector('[data-action=redo]').click();h.fill(h.words[0].en);h.key('Enter');
  assert.equal(h.points(),'1000');h.doc.querySelector('[data-action=next]').click();
  assert.equal(h.progress(),'1');assert.equal(h.doc.activeElement,h.editor);
  h.fill(h.words[1].en);h.key('Enter');h.key(' ');
  assert.equal(h.progress(),'2');assert.equal(h.points(),'2000');
});
