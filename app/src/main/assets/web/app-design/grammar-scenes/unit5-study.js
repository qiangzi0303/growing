(()=>{
 'use strict';
 const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),unit=params.get('unit')||'english-8a-05',course=window.GrowingEnglishPointCourses?.get(unit),P=course?.practice||(unit==='english-8a-05'?window.GrowingUnit5Practice:null),L=course?.lessons||window.GrowingGrammarSceneLessons,embedded=params.get('embed')==='1',reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(!P||!L)throw Error('当前单元的要点课程未加载');
 let lesson=Object.hasOwn(P.groups,params.get('lesson'))?params.get('lesson'):Object.keys(P.groups)[0],pointIndex=0,bridge=null,ready=!embedded,pending=false,blocked=false,raf=0,elapsed=0,last=0,end=0;
 const cache={},bases={};let demoView=null;
 const practiceOnly=params.get('practice')==='1';
 if(practiceOnly)document.body.classList.add('practice-only');
 const helpPilot=unit==='english-8a-01';
 let helpDialog=null,helpTrigger=null;
 let clearHelpViewport=()=>{};
 function closeHelp(){if(helpDialog?.open)helpDialog.close();}
 function positionHelp(){
  if(!helpDialog||!window.frameElement)return;
  const frame=window.frameElement.getBoundingClientRect(),host=window.parent,viewport=host.visualViewport;
  const viewportTop=viewport?.offsetTop||0,viewportHeight=viewport?.height||host.innerHeight;
  const top=Math.max(0,viewportTop-frame.top),bottom=Math.min(window.innerHeight,viewportTop+viewportHeight-frame.top),height=Math.max(0,bottom-top);
  if(!height){closeHelp();return;}
  const gap=Math.min(16,Math.max(0,(height-96)/2));
  Object.assign(helpDialog.style,{position:'fixed',top:top+gap+'px',bottom:'auto',left:'0',right:'0',margin:'0 auto',maxHeight:Math.max(1,height-gap*2)+'px'});
 }
 function watchHelpViewport(){
  clearHelpViewport();
  const host=window.frameElement?window.parent:window,targets=[...new Set([window,host,host.visualViewport].filter(Boolean))];
  for(const target of targets){target.addEventListener('scroll',positionHelp,true);target.addEventListener('resize',positionHelp);}
  clearHelpViewport=()=>{for(const target of targets){target.removeEventListener('scroll',positionHelp,true);target.removeEventListener('resize',positionHelp);}};
 }
 function showHelp(questions,p,trigger){
  if(pending||blocked||!ready||!questions.every(q=>record().answers[q.id]?.checked))return;
  const q=questions[0],prefix=q=>questions.length>1?'第 '+q.blankNumber+' 空：':'';
  helpTrigger=trigger;
  if(!helpDialog){
   helpDialog=document.createElement('dialog');helpDialog.className='question-help-dialog';helpDialog.setAttribute('aria-label','题目详情');document.body.append(helpDialog);
   helpDialog.addEventListener('close',()=>{clearHelpViewport();helpTrigger?.setAttribute('aria-expanded','false');helpTrigger?.focus({preventScroll:true});});
  }
  helpDialog.replaceChildren();const header=document.createElement('header'),title=document.createElement('h2'),close=document.createElement('button');title.textContent='题目详情';close.type='button';close.textContent='×';close.setAttribute('aria-label','关闭题目详情');close.addEventListener('click',closeHelp);header.append(title,close);helpDialog.append(header);
  const section=(title,text,kind)=>{const el=document.createElement('section'),heading=document.createElement('h3'),body=document.createElement('p');el.className='question-help-'+kind;heading.textContent=title;body.textContent=text;el.append(heading,body);helpDialog.append(el);return body;};
  const knowledge=[...new Set(questions.flatMap(q=>q.knowledgePoints||[]).map(value=>typeof value==='string'?value:value.title).filter(Boolean))];
  const knowledgeBody=section('考核知识点',knowledge?.length?knowledge.join('、'):p.title||'未提供考核知识点','knowledge');
  const mistakes=questions.filter(q=>!answerCorrect(q,record().answers[q.id]));
  if(mistakes.length){const count=document.createElement('p');count.className='question-help-wrong-count';count.textContent=mistakes.map(q=>prefix(q)+'已做错 '+wrongCount(q)+' 次').join('\n');knowledgeBody.after(count);}
  if(!mistakes.some(q=>wrongCount(q)<3)){
  for(const q of questions)record().answers[q.id].assisted=true;if(!save())return;
  section('答案',questions.map(q=>prefix(q)+(q.type==='fill'?q.answers.map((forms,i)=>(q.answers.length>1?(i+1)+'. ':'')+forms.join(' / ')).join('；'):Number.isInteger(q.answer)?String.fromCharCode(65+q.answer)+'. '+q.options[q.answer]:q.answer??'未提供答案')).join('\n'),'answer');
  const explanationBody=section('解析','','explanation');
  for(const q of questions){const part=document.createElement('div');part.className='solution-part';if(questions.length>1){const label=document.createElement('strong');label.textContent=prefix(q);part.append(label);}for(const text of String(q.explanation||q.explain||'未提供解析').split(/(?<=[。；])\s*|\n+/).map(text=>text.trim()).filter(Boolean)){const paragraph=document.createElement('p');paragraph.textContent=text;part.append(paragraph);}explanationBody.before(part);}explanationBody.remove();
  const origin=section('题目来源','','source'),sources=new Map();
  for(const q of questions)for(const source of [q.source||q.origin,...(q.sources||[]),...(q.sourceAliases||[])].filter(Boolean)){
   const key=JSON.stringify(typeof source==='string'?source:{...source,questionNumber:undefined});
   if(!sources.has(key))sources.set(key,{source,numbers:new Set()});
   if(source.questionNumber!=null)sources.get(key).numbers.add(String(source.questionNumber));
  }
  for(const {source,numbers} of sources.values()){
   const number=[...numbers].join('、'),label=typeof source==='string'?source:[source.title,source.year,source.page!=null?'第 '+source.page+' 页':'',number?(/\d/.test(number)?'第 '+number+' 题':number):''].filter(Boolean).join(' · ');
   const item=document.createElement('p');item.textContent=label||'未提供题目来源';origin.before(item);
   for(const text of [source.section,source.note].filter(Boolean)){const note=document.createElement('p');note.textContent=text;origin.before(note);}
   try{const url=new URL(source.url);if(['http:','https:'].includes(url.protocol)){const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=item.textContent;item.replaceChildren(link);}}catch{}
  }
  if(sources.size)origin.remove();else origin.textContent='未提供题目来源';
  }
  positionHelp();helpDialog.showModal();watchHelpViewport();positionHelp();helpDialog.scrollTop=0;helpTrigger.setAttribute('aria-expanded','true');close.focus({preventScroll:true});
 }
 const clone=x=>JSON.parse(JSON.stringify(x)),key=()=>lesson+':'+point().id,point=()=>P.groups[lesson][pointIndex],step=()=>L[lesson].steps[pointIndex],record=()=>cache[key()];
 const answerCorrect=(q,a)=>P.correct?P.correct(q,a):a?.choice===q.answer;
 const wrongCount=q=>{const count=record().wrongCounts?.[q.id],a=record().answers[q.id];return Number.isSafeInteger(count)&&count>=0?count:a?.checked&&!answerCorrect(q,a)||a?.lastCorrect===false?1:0;};
 function questionGroups(questions){
  const groups=[],passages=new Map();
  for(const q of questions){
   const passage=q.type==='fill'&&q.answers.length===1&&typeof q.passageId==='string'&&typeof q.passage==='string'&&Number.isInteger(q.blankNumber)?q.passageId+'\n'+q.passage:null;
   if(passage&&passages.has(passage))passages.get(passage).push(q);
   else{const group=[q];groups.push(group);if(passage)passages.set(passage,group);}
  }
  return groups;
 }
 if(embedded)document.body.classList.add('embedded');
 function stop(){cancelAnimationFrame(raf);raf=0;$('pause').disabled=true;demoView?.pause();}
 function seek(t){const el=$('stage').querySelector('stick-scene');if(el?.v)STICK.at(el,{u:t/8,t});}
 function status(text,bad=false){$('save-status').textContent=text;$('save-status').hidden=!text;$('save-status').className=bad?'bad':'';$('retry-save').hidden=!pending;}
 function load(){
  blocked=false;
  try{
   let saved=bridge?bridge.read(lesson,point().id):cache[key()]||null;
   if(point().bankRevision&&saved?.bankRevision!==point().bankRevision)saved=null;
   if(saved)P.validate(point(),saved);
   bases[key()]=clone(saved);cache[key()]=clone(saved||P.empty());
   status(bridge?'':embedded?'正在连接练习记录…':'独立预览：作答仅在本次打开期间保留。');
  }catch(error){blocked=true;cache[key()]=P.empty();status(error.message+'。请修复记录后重新打开课程。',true);}
 }
 function save(){
  try{
   if(!ready||blocked)throw Error('练习记录尚未连接或无法读取');
   if(bridge){const saved=bridge.write(lesson,point().id,clone(record()),clone(bases[key()]));cache[key()]=saved;bases[key()]=clone(saved);}
   else if(P.savedRecord)cache[key()]=P.savedRecord(point(),record(),bases[key()]);
   else record().best=Math.max(record().best,P.score(point(),record()));
   pending=false;status(bridge?'':'独立预览：作答仅在本次打开期间保留。');return true;
  }catch(error){pending=true;status('未保存：'+error.message+'。当前答案保留，请重试。',true);return false;}
 }
 function renderQuestion(){
  const p=point(),r=record(),locked=!ready||blocked||pending;
  closeHelp();$('question-list').replaceChildren();
  $('practice-title').textContent=practiceOnly?'':'练一练 · '+p.title;
  $('practice-title').hidden=practiceOnly;
  const correct=P.score(p,r),checked=p.questions.filter(q=>r.answers[q.id]?.checked).length;
  const legacyBest=p.bankRevision?0:r.legacyBest||(p.questionSet&&r.questionSet!==p.questionSet?r.best:0);
  $('score').replaceChildren();
  const count=document.createElement('span');count.textContent='已作答 '+checked+' / '+p.questions.length+' 题';$('score').append(count);
  if(checked){const score=document.createElement('span');score.textContent='本轮得分 '+correct+' / '+p.questions.length;score.className=correct<7?'score-low':correct>7?'score-high':'';$('score').append(score);}
  const note=document.createElement('span');note.textContent=(pending?'未保存':p.questions.length&&correct===p.questions.length&&ready&&!blocked?'本要点通过':'')+(legacyBest?' · 旧版 '+legacyBest+'/10 已保留':'');if(note.textContent)$('score').append(note);
  if(!p.questions.length){const empty=document.createElement('p');empty.textContent='本知识点暂未收录合适题目，可以继续学习讲解和动画。';$('question-list').append(empty);}
  const verdict=ok=>{const el=document.createElement('span');el.className='answer-verdict '+(ok?'good':'bad');el.textContent=ok?'答对':'答错';return el;};
  questionGroups(p.questions).forEach((questions,index)=>{
   const q=questions[0],passage=typeof q.passage==='string'&&q.passageId&&Number.isInteger(q.blankNumber),allChecked=questions.every(q=>r.answers[q.id]?.checked),anyChecked=questions.some(q=>r.answers[q.id]?.checked);
   const a=r.answers[q.id],form=document.createElement('form'),fieldset=document.createElement('fieldset'),heading=document.createElement('legend'),prompt=document.createElement('span'),options=document.createElement('div'),feedback=document.createElement('p');
   form.className='practice-question';form.dataset.question=q.id;form.dataset.questions=JSON.stringify(questions.map(q=>q.id));heading.className='question-heading';prompt.className='question-prompt';prompt.textContent=passage?'本组填写第 '+questions.map(q=>q.blankNumber).join('、')+' 空':q.type==='fill'?'第 '+(index+1)+' 题':(index+1)+'. '+q.prompt;heading.append(prompt);fieldset.append(heading,options);options.className='question-options'+(q.type==='fill'?' fill-answers':'');
   const right=a?.checked&&answerCorrect(q,a),results=questions.map(q=>{const a=r.answers[q.id];return a?.checked?answerCorrect(q,a):a?.lastCorrect;}),lastCorrect=results.includes(false)?false:results.every(v=>v===true)?true:undefined;
   form.dataset.feedback=typeof lastCorrect==='boolean'?(lastCorrect?'correct':'incorrect'):'';
   if(allChecked&&!locked){const trigger=document.createElement('button');trigger.type='button';trigger.className='question-help-trigger';const symbol=document.createElement('span');symbol.className='question-help-symbol';symbol.textContent='?';symbol.setAttribute('aria-hidden','true');trigger.append(symbol);trigger.setAttribute('aria-label','查看题目来源、知识点与解析');trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');trigger.addEventListener('click',()=>showHelp(questions,p,trigger));heading.append(trigger);}
   if(q.type==='fill'){
    const body=document.createElement('div');body.className='question-passage';options.append(body);
    const blank=(q,i,hint='')=>{
     const a=r.answers[q.id],wrap=document.createElement('span'),input=document.createElement('input');wrap.className='inline-blank';input.type='text';input.dataset.question=q.id;input.dataset.blank=String(i);input.id='fill-answer-'+q.id+'-'+i;input.value=a?.texts?.[i]||'';input.maxLength=160;input.autocomplete='off';input.spellcheck=false;input.setAttribute('autocapitalize','off');input.setAttribute('aria-label',passage?'第 '+q.blankNumber+' 空':'第 '+(index+1)+' 题第 '+(i+1)+' 空');input.disabled=locked||!!a?.checked;input.placeholder=hint?hint+'…':' ';
     if(passage){const number=document.createElement('small');number.textContent=String(q.blankNumber);number.className='blank-number';wrap.append(number);}wrap.append(input);
     if(a?.checked){const ok=answerCorrect({...q,answers:[q.answers[i]]},{texts:[a.texts[i]]});input.setAttribute('aria-invalid',String(!ok));wrap.append(verdict(ok));}return wrap;
    };
    const text=passage?q.passage:q.prompt,pattern=passage?/\[(\d+)\]/g:/(?:\b[A-Za-z])?_{2,}/g,matches=[...text.matchAll(pattern)];
    const assigned=new Set();let offset=0,blankIndex=0;
    const canInline=passage||matches.length===q.answers.length;
    if(canInline)for(const match of matches){
     body.append(document.createTextNode(text.slice(offset,match.index)));const target=passage?questions.find(q=>q.blankNumber===Number(match[1])):q;
     if(target&&!assigned.has(passage?target.id:blankIndex)){const i=passage?0:blankIndex++;body.append(blank(target,i,passage?'':match[0].replace(/_/g,'')));assigned.add(passage?target.id:i);}else body.append(document.createTextNode(match[0]));offset=match.index+match[0].length;
    }
    body.append(document.createTextNode(text.slice(offset)));
    const missing=questions.flatMap(q=>q.answers.map((_,i)=>({q,i}))).filter(({q,i})=>!assigned.has(passage?q.id:i));
    if(missing.length){const fallback=document.createElement('div');fallback.className='blank-fallback';for(const {q,i} of missing){const label=document.createElement('span');label.textContent=passage?'第 '+q.blankNumber+' 空：':'第 '+(i+1)+' 空：';fallback.append(label,blank(q,i));}options.append(fallback);}
   }
   else q.options.forEach((option,i)=>{
    const label=document.createElement('label'),input=document.createElement('input'),text=document.createElement('span');input.type='radio';input.name='answer-'+q.id;input.dataset.question=q.id;input.value=String(i);input.checked=a?.choice===i;input.disabled=locked||!!a?.checked;text.className='option-text';text.textContent=String.fromCharCode(65+i)+'. '+option;label.append(input,text);
    if(a?.checked&&i===a.choice){label.className=right?'correct':'wrong';label.append(verdict(right));}options.append(label);
   });
   const submit=document.createElement('button');submit.type='submit';submit.className='primary';submit.dataset.action='check';submit.textContent='检查答案';submit.hidden=allChecked;submit.disabled=locked;
   const retry=document.createElement('button');retry.type='button';retry.dataset.action='retry-question';retry.textContent=questions.length>1?'重做本组':'重做本题';retry.hidden=!anyChecked;retry.disabled=locked;
   feedback.className='question-feedback';feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
   if(!allChecked&&typeof lastCorrect==='boolean'){feedback.textContent=lastCorrect?'上次答对':'上次答错，请订正后检查答案。';feedback.classList.add(lastCorrect?'good':'bad');}
   form.append(fieldset,submit,retry,feedback);$('question-list').append(form);
  });
  $('point-tabs').querySelectorAll('button').forEach(b=>b.disabled=pending);
  document.querySelectorAll('[data-lesson]').forEach(b=>b.disabled=pending);
 }
 function showPoint(index,focus=false){
  if(pending)return;
  stop();pointIndex=index;const p=point(),s=step();
  $('point-tabs').querySelectorAll('button').forEach((b,i)=>{b.setAttribute('aria-selected',String(i===index));b.tabIndex=i===index?0:-1;});
  $('point-panel').setAttribute('aria-labelledby','point-tab-'+p.id);
  $('rule').textContent=p.rule;$('sentence')[s.plainText?'textContent':'innerHTML']=s.sentence;$('translation').textContent=s.translation;$('explain')[s.plainText?'textContent':'innerHTML']=s.explain;$('pitfall').textContent=p.pitfall;
  demoView?.dispose();demoView=null;$('stage').replaceChildren();ensureScene();$('play-status').textContent='';
  load();renderQuestion();
  if(focus){const tab=$('point-tabs').querySelector('[aria-selected=true]');tab.focus({preventScroll:true});tab.scrollIntoView({block:'nearest',inline:'nearest'});}
 }
 function showLesson(id){
  if(pending)return;
  lesson=id;$('back').href='english-course.html?unit='+encodeURIComponent(unit)+'&node=lesson:'+encodeURIComponent(id);
  document.querySelectorAll('[data-lesson]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lesson===id)));
  $('point-tabs').innerHTML=P.groups[id].map((p,i)=>`<button id="point-tab-${p.id}" role="tab" type="button" data-point="${i}" aria-controls="point-panel" aria-selected="false" tabindex="-1">${p.title}</button>`).join('');
  showPoint(practiceOnly?Math.max(0,P.groups[id].findIndex(p=>p.id===params.get('point'))):0);
 }
 function ensureScene(){
  if(practiceOnly)return;
  const demo=window.GrowingEnglishPointDemos?.get(unit,lesson,point().id),interactive=demo&&demo.type!=='motion';
  $('animation').setAttribute('aria-label','知识点演示');
  $('animation').querySelector('.playback').hidden=!!interactive;
  if(interactive){if(!$('stage').firstChild)demoView=window.GrowingEnglishPointDemoView.mount($('stage'),demo);return;}
  if(!$('stage').firstChild){const el=document.createElement('stick-scene');el.setAttribute('scene',step().scene||L[lesson].scene);el.setAttribute('play','idle');el.setAttribute('no-font','');el.setAttribute('no-floor','');$('stage').append(el);}
  seek(step().at*8);
 }
 $('play').addEventListener('click',()=>{
  stop();ensureScene();const s=step(),cuts=L[lesson].cuts;
  if(reduced.matches){seek(s.at*8);$('play-status').textContent='静态模式 · 当前要点关键画面';return;}
  elapsed=s.playFrom??(cuts?(pointIndex===0?0:cuts[pointIndex-1]):0);end=s.playUntil??(cuts?(cuts[pointIndex]??6.1)-.02:6.1);
  seek(elapsed);last=performance.now();$('pause').disabled=false;$('play-status').textContent='正在演示本要点';
  const tick=time=>{elapsed+=Math.min((time-last)/1000,.08);last=time;seek(Math.min(end,elapsed));if(elapsed>=end){stop();$('play-status').textContent='本要点演示结束';}else raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);
 });
 $('pause').addEventListener('click',()=>{stop();$('play-status').textContent='已暂停';});
 $('point-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-point]');if(b)showPoint(Number(b.dataset.point));});
 $('point-tabs').addEventListener('keydown',e=>{if(pending)return;const count=P.groups[lesson].length,target=e.key==='ArrowRight'?(pointIndex+1)%count:e.key==='ArrowLeft'?(pointIndex+count-1)%count:e.key==='Home'?0:e.key==='End'?count-1:null;if(target!==null){e.preventDefault();showPoint(target,true);}});
 document.querySelector('.lesson-tabs').innerHTML=Object.entries(L).map(([id,l])=>`<button type="button" data-lesson="${id}">${l.tab}</button>`).join('');
 document.querySelector('.lesson-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-lesson]');if(b)showLesson(b.dataset.lesson);});
 const eventQuestion=e=>point().questions.find(q=>q.id===e.target.closest('[data-question]')?.dataset.question);
 const eventQuestions=e=>questionGroups(point().questions).find(group=>group[0].id===e.target.closest('form[data-question]')?.dataset.question)||[];
 $('question-list').addEventListener('change',e=>{
  if(pending||blocked||!ready)return;const q=eventQuestion(e);if(!q||q.type==='fill'||record().answers[q.id]?.checked||e.target.type!=='radio')return;
  record().index=point().questions.indexOf(q);record().answers[q.id]={...record().answers[q.id],choice:Number(e.target.value),checked:false};if(!save())renderQuestion();
 });
 $('question-list').addEventListener('input',e=>{
  if(pending||blocked||!ready)return;const q=eventQuestion(e);if(!q||q.type!=='fill'||record().answers[q.id]?.checked||e.target.dataset.blank===undefined)return;
  record().index=point().questions.indexOf(q);const a=record().answers[q.id]||{texts:q.answers.map(()=>''),checked:false};a.texts[Number(e.target.dataset.blank)]=e.target.value;record().answers[q.id]=a;if(!save())renderQuestion();
 });
 $('question-list').addEventListener('submit',e=>{
  e.preventDefault();if(pending||blocked||!ready)return;const questions=eventQuestions(e),remaining=questions.filter(q=>!record().answers[q.id]?.checked);if(!remaining.length)return;
  if(remaining.some(q=>{const a=record().answers[q.id];return !a||q.type==='fill'&&(a.texts.length!==q.answers.length||a.texts.some(t=>!t.trim()));})){e.target.querySelector('.question-feedback').textContent=questions[0].type==='fill'?'请填写所有空格后再检查。':'请先选择答案。';return;}
  record().index=point().questions.indexOf(remaining[0]);for(const q of remaining){const a=record().answers[q.id],count=wrongCount(q);record().wrongCounts={...record().wrongCounts,[q.id]:count+(answerCorrect(q,a)?0:1)};a.checked=true;}save();renderQuestion();
 });
 $('question-list').addEventListener('click',e=>{
  if(pending||blocked||!ready||e.target.dataset.action!=='retry-question')return;const questions=eventQuestions(e).filter(q=>record().answers[q.id]?.checked);if(!questions.length)return;
  record().index=point().questions.indexOf(questions[0]);for(const q of questions){const a=record().answers[q.id];a.lastCorrect=answerCorrect(q,a);a.checked=false;}save();renderQuestion();
 });
 $('retry-save').addEventListener('click',()=>{save();renderQuestion();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 window.addEventListener('pagehide',()=>{stop();closeHelp();clearHelpViewport();});window.addEventListener('beforeunload',e=>{if(pending){e.preventDefault();e.returnValue='';}});reduced.addEventListener('change',()=>{stop();ensureScene();});
 window.GrowingEnglishPointStudy=window.GrowingUnit5Study={connect(value){bridge=value;ready=true;load();renderQuestion();},selectPoint(pointId){
  if(pending||!ready)return false;
  const index=P.groups[lesson].findIndex(p=>p.id===pointId);if(index<0)return false;
  showPoint(index);return !blocked;
 }};
 document.querySelector('h1').textContent='Unit '+Number(unit.split('-').at(-1))+' · 要点讲练';document.title=document.querySelector('h1').textContent;
 if(helpPilot)document.querySelector('main>footer')?.remove();
 showLesson(lesson);
})();
