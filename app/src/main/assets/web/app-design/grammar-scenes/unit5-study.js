(()=>{
 'use strict';
 const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),unit=params.get('unit')||'english-8a-05',course=window.GrowingEnglishPointCourses?.get(unit),P=course?.practice||(unit==='english-8a-05'?window.GrowingUnit5Practice:null),L=course?.lessons||window.GrowingGrammarSceneLessons,embedded=params.get('embed')==='1',reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(!P||!L)throw Error('当前单元的要点课程未加载');
 let lesson=Object.hasOwn(P.groups,params.get('lesson'))?params.get('lesson'):Object.keys(P.groups)[0],pointIndex=0,bridge=null,ready=!embedded,pending=false,blocked=false,raf=0,elapsed=0,last=0,end=0;
 const cache={},bases={};let demoView=null;
 const practiceOnly=params.get('practice')==='1';
 if(practiceOnly)document.body.classList.add('practice-only');
 const helpPilot=unit==='english-8a-01';
 let helpDialog=null,helpTrigger=null,helpQuestionId=null;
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
 function showHelp(q,p){
  if(!helpDialog){
   helpDialog=document.createElement('dialog');helpDialog.className='question-help-dialog';helpDialog.setAttribute('aria-label','题目详情');document.body.append(helpDialog);
   helpDialog.addEventListener('close',()=>{clearHelpViewport();helpTrigger?.setAttribute('aria-expanded','false');helpTrigger?.focus({preventScroll:true});});
  }
  helpDialog.replaceChildren();const header=document.createElement('header'),title=document.createElement('h2'),close=document.createElement('button');title.textContent='题目详情';close.type='button';close.textContent='×';close.setAttribute('aria-label','关闭题目详情');close.addEventListener('click',closeHelp);header.append(title,close);helpDialog.append(header);
  const section=(title,text)=>{const el=document.createElement('section'),heading=document.createElement('h3'),body=document.createElement('p');heading.textContent=title;body.textContent=text;el.append(heading,body);helpDialog.append(el);return body;};
  const source=q.source,label=typeof source==='string'?source:[source?.title,source?.year,source?.page!=null?'第 '+source.page+' 页':'',source?.questionNumber!=null?'第 '+source.questionNumber+' 题':''].filter(Boolean).join(' · ');
  const origin=section('题目来源',label||'未提供题目来源');
  if(source?.note){const note=document.createElement('p');note.textContent=source.note;origin.parentNode.append(note);}
  try{const url=new URL(source?.url);if(['http:','https:'].includes(url.protocol)){const link=document.createElement('a');link.href=url.href;link.target='_blank';link.rel='noopener noreferrer';link.textContent=origin.textContent;origin.replaceChildren(link);}}catch{}
  const knowledge=q.knowledgePoints?.map(value=>typeof value==='string'?value:value.title).filter(Boolean);
  section('考核知识点',knowledge?.length?knowledge.join('、'):p.title||'未提供考核知识点');
  section('答案',q.type==='fill'?q.answers.map((forms,i)=>(i+1)+'. '+forms.join(' / ')).join('；'):Number.isInteger(q.answer)?String.fromCharCode(65+q.answer)+'. '+q.options[q.answer]:q.answer??'未提供答案');
  section('解析',q.explanation||q.explain||'未提供解析');positionHelp();helpDialog.showModal();watchHelpViewport();positionHelp();helpDialog.scrollTop=0;helpTrigger.setAttribute('aria-expanded','true');close.focus({preventScroll:true});
 }
 const clone=x=>JSON.parse(JSON.stringify(x)),key=()=>lesson+':'+point().id,point=()=>P.groups[lesson][pointIndex],step=()=>L[lesson].steps[pointIndex],record=()=>cache[key()];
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
  const p=point(),r=record(),q=p.questions[r.index],locked=!ready||blocked||pending;
  $('practice-form').hidden=!q;document.querySelector('.question-nav').hidden=!q;
  $('practice-title').textContent='练一练 · '+p.title;
  if(!q){closeHelp();helpQuestionId=null;$('question').replaceChildren();$('options').replaceChildren();$('score').textContent='暂无已核验题目';$('feedback').textContent='本知识点暂未收录合适题目，可以继续学习讲解和动画。';$('feedback').className='';$('check').disabled=true;$('retry-question').hidden=true;$('previous').disabled=true;$('next').disabled=true;$('question-position').textContent='0 题';return;}
  const a=r.answers[q.id];
  if(helpPilot){
   if(helpQuestionId!==q.id){closeHelp();helpQuestionId=q.id;}
   const prompt=document.createElement('span');prompt.textContent=q.prompt;
   helpTrigger=document.createElement('button');helpTrigger.type='button';helpTrigger.className='question-help-trigger';helpTrigger.textContent='?';helpTrigger.setAttribute('aria-label','查看题目来源、知识点与解析');helpTrigger.setAttribute('aria-haspopup','dialog');helpTrigger.setAttribute('aria-expanded',String(!!helpDialog?.open));helpTrigger.addEventListener('click',()=>showHelp(q,p));
   $('question').replaceChildren(prompt,helpTrigger);$('question').classList.add('question-with-help');
  }else $('question').textContent=(q.type==='fill'?'填空题 · ':'')+q.prompt;
  $('question-position').textContent=(r.index+1)+' / '+p.questions.length;
  const correct=P.score(p,r),checked=p.questions.filter(q=>r.answers[q.id]?.checked).length;
  const legacyBest=p.bankRevision?0:r.legacyBest||(p.questionSet&&r.questionSet!==p.questionSet?r.best:0);
  $('score').textContent=correct+'/'+p.questions.length+' 正确'+(pending?' · 未保存':p.questions.length>0&&correct===p.questions.length&&ready&&!blocked?' · 本要点通过':'')+(legacyBest?' · 旧版 '+legacyBest+'/10 已保留':'');
  $('practice-title').textContent='练一练 · '+p.title;
  $('options').replaceChildren();
  $('options').classList.toggle('fill-answers',q.type==='fill');
  if(q.type==='fill')q.answers.forEach((forms,i)=>{const label=document.createElement('label'),caption=document.createElement('span'),input=document.createElement('input');caption.textContent='第 '+(i+1)+' 空';input.type='text';input.id='fill-answer-'+i;input.dataset.blank=String(i);input.value=a?.texts?.[i]||'';input.maxLength=160;input.autocomplete='off';input.spellcheck=false;input.setAttribute('autocapitalize','off');input.disabled=locked||!!a?.checked;label.append(caption,input);if(a?.checked){const ok=forms.some(form=>P.correct({...q,answers:[[form]]},{texts:[a.texts[i]]}));label.className=ok?'correct':'wrong';input.setAttribute('aria-invalid',String(!ok));caption.textContent+=(ok?' ✓':' ✗');}$('options').append(label);});
  else q.options.forEach((option,i)=>{const label=document.createElement('label'),input=document.createElement('input');input.type='radio';input.name='answer';input.value=String(i);input.checked=a?.choice===i;input.disabled=locked||!!a?.checked;label.append(input,document.createTextNode(String.fromCharCode(65+i)+'. '+option));if(a?.checked&&i===q.answer&&(!helpPilot||a.choice===i))label.className='correct';else if(a?.checked&&i===a.choice)label.className='wrong';$('options').append(label);});
  $('check').hidden=!!a?.checked;$('check').disabled=locked;
  $('retry-question').hidden=!a?.checked;$('retry-question').disabled=locked;
  $('previous').disabled=locked||r.index===0;$('next').disabled=locked||r.index===p.questions.length-1;
  const right=a?.checked&&(q.type==='fill'?P.correct(q,a):a.choice===q.answer),answer=q.type==='fill'?q.answers.map((forms,i)=>(i+1)+'. '+forms.join(' / ')).join('；'):q.options[q.answer];
  $('feedback').textContent=a?.checked?(helpPilot?(right?'✓ 答对了。':'✗ 答错了。'):(right?'✓ 答对了。':'✗ 易错点：正确答案是 '+answer+'。')+'\n'+q.explanation)+(checked===p.questions.length?'\n本轮 '+correct+'/'+p.questions.length+'；全部正确后本要点通过。':''):'';
  const lastCorrect=a?.checked?!!right:a?.lastCorrect;
  $('practice-form').dataset.feedback=typeof lastCorrect==='boolean'?(lastCorrect?'correct':'incorrect'):'';
  if(!a?.checked&&typeof lastCorrect==='boolean')$('feedback').textContent=lastCorrect?'✓ 上次答对':'✕ 上次答错，请订正后检查答案。';
  $('feedback').className=typeof lastCorrect==='boolean'?(lastCorrect?'good':'bad'):'';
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
 $('options').addEventListener('change',e=>{if(pending||blocked||!ready)return;const q=point().questions[record().index];if(q.type==='fill'||record().answers[q.id]?.checked)return;record().answers[q.id]={...record().answers[q.id],choice:Number(e.target.value),checked:false};save();renderQuestion();});
 $('options').addEventListener('input',e=>{if(pending||blocked||!ready)return;const q=point().questions[record().index];if(q.type!=='fill'||record().answers[q.id]?.checked||e.target.dataset.blank===undefined)return;const a=record().answers[q.id]||{texts:q.answers.map(()=>''),checked:false};a.texts[Number(e.target.dataset.blank)]=e.target.value;record().answers[q.id]=a;if(!save())renderQuestion();});
 $('practice-form').addEventListener('submit',e=>{e.preventDefault();if(pending||blocked||!ready||!point().questions.length)return;const q=point().questions[record().index],a=record().answers[q.id];if(!a||q.type==='fill'&&a.texts.some(t=>!t.trim())){$('feedback').textContent=q.type==='fill'?'请填写所有空格后再检查。':'请先选择答案。';return;}if(a.checked)return;a.checked=true;save();renderQuestion();});
 $('retry-question').addEventListener('click',()=>{if(pending||blocked||!ready||!point().questions.length)return;const q=point().questions[record().index],a=record().answers[q.id];if(!a?.checked)return;a.lastCorrect=q.type==='fill'?P.correct(q,a):a.choice===q.answer;a.checked=false;save();renderQuestion();});
 for(const [id,delta] of [['previous',-1],['next',1]])$(id).addEventListener('click',()=>{if(pending||blocked||!ready||record().index+delta<0||record().index+delta>=point().questions.length)return;record().index+=delta;save();renderQuestion();});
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
