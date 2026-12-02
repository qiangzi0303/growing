(()=>{
  'use strict';
  const renderLegacy=()=>{
  const C=window.GrowingHandwriting,$=s=>document.querySelector(s),params=new URLSearchParams(location.search);
  const subject=['math','physics','english'].includes(params.get('subject'))?params.get('subject'):'math';
  const unitId=C.units(subject).includes(params.get('unit'))?params.get('unit'):C.units(subject)[0];
  const course=Object.values(GrowingCurriculum[subject].terms).flatMap(t=>t.units).find(u=>u.id===unitId);
  const applicationTask=window.GrowingApplicationPractice?.tasks(subject,unitId).find(t=>t.id===params.get('practice'));
  if(params.has('practice')&&!applicationTask){document.querySelector('.workspace').innerHTML='<h1>未找到对应应用题</h1><p>请返回知识点的应用练习重新选择，原有作答保留。</p>';return;}
  const tasks=[...(applicationTask?[applicationTask]:[]),...GrowingHandwritingTasks.forUnit(subject,unitId)],essay=subject==='english';
  const currentTask=()=>tasks.find(t=>t.prompt===doc.prompt&&t.nodes?.length);
  const canvas=$('#paper');
  let importing=false;const photoCache=new Map();
  let doc,key,page=0,tool='pen',redo=[],active=null,job=null,blocked=false,dirty=false,saveTimer;
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const returnKeys=['sourceView','sourceTopic','sourceLevel','sourceResource','plan','task'];
  function writingUrl(){const route=new URLSearchParams({subject,unit:unitId,id:key.slice(C.PREFIX.length)});if(applicationTask){route.set('practice',applicationTask.id);for(const name of returnKeys)if(params.has(name))route.set(name,params.get(name));}return '?'+route;}
  $('#course-label').textContent=GrowingCurriculum[subject].name+' · '+course.title+' · '+(subject==='english'?'作文 / 书面表达':'解答题 / 推导过程');
  document.title=GrowingCurriculum[subject].name+'拍照'+(essay?'作文':'解答题')+' · '+course.title;
  $('#page-title').textContent=GrowingCurriculum[subject].name+'拍照'+(essay?'作文':'解答题');
  $('#writing-guide').textContent=essay?'根据本单元主题和写作要求，在纸上写好作文后上传照片，保留你的原始字迹与段落。':'根据本章题目，在纸上完成解答后上传照片，保留你的原始笔迹。';
  $('#task-heading').textContent='本'+(essay?'单元作文题目':'章解答题');
  $('#prompt-label').textContent=essay?'作文题目与写作要求':'解答题题目与作答要求';
  $('#prompt').placeholder=essay?'填写主题、写作情境、要点与词数要求。':'填写完整题目、已知条件和需要求解或证明的问题。';

  $('#task-choice').innerHTML=tasks.map(t=>`<option value="${esc(t.id)}">${esc(t.title)}</option>`).join('')+'<option value="custom">自拟题目 / 老师布置的作业</option>';

  if(tasks.some(t=>t.source))$('#bank-description').textContent='用户提供实卷：'+tasks.filter(t=>t.source).length+'组清晰原题，仅保留题目；选择后在纸上作答并拍照上传，由 AI 看过程评分。原照片中的答案、批改及不清楚部分未录入。';
  function previewTask(){const task=tasks.find(t=>t.id===$('#task-choice').value);$('#task-knowledge').textContent=task?.nodes?'考核知识点：'+task.nodes.map(id=>C.knowledgeNodes[id]).join('、')+'。知识点评分：低于60为薄弱，60–79为不稳，80及以上为本题通过。':'';}
  function matchTask(){const task=tasks.find(t=>t.prompt===doc.prompt);$('#task-choice').value=task?.id||'custom';previewTask();}
  function selectedPrompt(){return tasks.find(t=>t.id===$('#task-choice').value)?.prompt||'';}
  $('#task-choice').onchange=newDoc;
  const returnParams=new URLSearchParams(applicationTask?(essay?{unit:unitId,sourceNode:applicationTask.nodeId,practice:applicationTask.id}:{chapter:unitId,node:applicationTask.nodeId,practice:'1'}):{});
  if(applicationTask)for(const name of returnKeys)if(params.has(name))returnParams.set(name,params.get(name));
  $('#back').href=applicationTask?(essay?'english-course.html':subject==='physics'?'physics-course.html':'math-course.html')+'?'+returnParams:course.entry||(subject==='english'?'english-course.html?unit=':subject==='physics'?'physics-course.html?chapter=':'math-course.html?chapter=')+unitId;
  $('#back').target='_top';
  function say(id,text,error=false){$(id).textContent=text;$(id).classList.toggle('error',error);}
  function save(){
    clearTimeout(saveTimer);if(blocked||!doc)return false;
    try{if(!C.validate(doc))throw Error('原稿超出保存限制');const value=JSON.stringify(doc);if(value.length>900000)throw Error('原稿过大，请新建下一份作业');localStorage.setItem(key,value);dirty=false;say('#save-status','原稿已保存到当前设备 · '+new Date().toLocaleTimeString());return true;}
    catch{dirty=true;say('#save-status','原稿尚未保存，当前原稿仍在页面中。请勿关闭或切换作业，恢复设备存储后点击“立即保存原稿”。',true);return false;}
  }
  function changed(){C.change(doc);dirty=true;redo=[];review();save();}
  function loadPhoto(data){
    if(!photoCache.has(data))photoCache.set(data,new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>{photoCache.delete(data);reject(Error('照片无法读取，请重新拍摄。'));};image.src=data;}));
    return photoCache.get(data);
  }
  function drawPage(strokes){
    C.draw(canvas,strokes);const data=doc.photos?.[page];if(!data)return;
    const revision=doc.revision,currentPage=page,currentKey=key;
    loadPhoto(data).then(image=>{if(key!==currentKey||doc.revision!==revision||page!==currentPage)return;const ctx=canvas.getContext('2d');ctx.globalCompositeOperation='destination-over';ctx.drawImage(image,0,0,C.WIDTH,C.HEIGHT);ctx.globalCompositeOperation='source-over';}).catch(error=>say('#save-status',error.message,true));
  }
  $('#photo-answer').onclick=()=>{if(!job&&!active&&!blocked&&!importing)$('#answer-photo').click();};
  $('#answer-photo').onchange=async event=>{
    const file=event.target.files[0];event.target.value='';if(!file||job||active||blocked||importing)return;
    if(!file.type.startsWith('image/')||file.size>20*1024*1024){say('#ai-status','请选择 20 MB 以内的照片。',true);return;}
    importing=true;render();say('#ai-status','正在导入照片…');
    const currentKey=key,currentPage=page,url=URL.createObjectURL(file);
    try{
      const image=new Image();image.src=url;await image.decode();
      const output=document.createElement('canvas');output.width=C.WIDTH;output.height=C.HEIGHT;
      const ctx=output.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,C.WIDTH,C.HEIGHT);
      const scale=Math.min(C.WIDTH/image.naturalWidth,C.HEIGHT/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;
      ctx.drawImage(image,(C.WIDTH-w)/2,(C.HEIGHT-h)/2,w,h);
      const remaining=650000;
      let data;for(const quality of [.9,.8,.65,.5]){data=output.toDataURL('image/jpeg',quality);if(data.length<=remaining)break;}
      if(data.length>remaining)throw Error('照片保存空间不足，请减少页数或拍摄更清晰的单页。');
      if(key!==currentKey||page!==currentPage)return;
      await loadPhoto(data);if(dirty&&!save())throw Error('请先保存当前原稿，再上传照片。');
      const previous=doc,previousKey=key,previousPage=page;doc=C.create(subject,unitId,previous.prompt);doc.photos=[data];key=C.PREFIX+crypto.randomUUID();page=0;dirty=true;
      if(!save()){doc=previous;key=previousKey;page=previousPage;dirty=false;throw Error('照片未保存，历史记录已保留，请释放设备存储后重试。');}
      history.replaceState(null,'',writingUrl());render();
      say('#ai-status','照片已保存为新上传记录，可点击“AI批改”。');
    }catch(error){say('#ai-status',error.message||'照片导入失败，请重新拍摄。',true);}
    finally{URL.revokeObjectURL(url);importing=false;render();}
  };
  function renderRecords(){
    const records=[];try{for(let i=0;i<localStorage.length;i++){const id=localStorage.key(i);if(!C.KEY.test(id))continue;const d=JSON.parse(localStorage.getItem(id));if(C.validate(d)&&d.subject===subject&&d.unitId===unitId&&d.prompt===doc.prompt&&d.pages.some((p,j)=>p.length||d.photos?.[j]))records.push({id,at:d.updatedAt});}}catch{}
    $('#upload-records').innerHTML='<h2>上传与历史原稿记录</h2>'+records.sort((a,b)=>b.at.localeCompare(a.at)).map(r=>{const q=new URLSearchParams({subject,unit:unitId,id:r.id.slice(C.PREFIX.length)});if(applicationTask)q.set('practice',applicationTask.id);return '<p><a href="?'+esc(q.toString())+'">最后保存：'+esc(new Date(r.at).toLocaleString('zh-CN'))+(r.id===key?' · 当前':'')+'</a></p>';}).join('');
  }
  function render(){
    renderRecords();canvas.parentElement.hidden=!doc.pages.some((p,i)=>p.length||doc.photos?.[i]);
    drawPage(doc.pages[page]);$('#prompt').value=doc.prompt.replaceAll('请在下方手写作答','请在纸上作答后拍照上传');
    $('#page-label').textContent=`第 ${page+1} / ${doc.pages.length} 页`;
    $('#prev').disabled=blocked||!!job||page===0;$('#next').disabled=blocked||!!job||page===doc.pages.length-1;
    $('#add-page').disabled=blocked||!!job||doc.pages.length>=C.MAX_PAGES;
    $('#undo').disabled=blocked||!!job||!doc.pages[page].length;$('#redo').disabled=blocked||!!job||!redo.length;
    $('#prompt').disabled=blocked||!!job||importing||!!applicationTask;review();
    $('#task-choice').disabled=!!job||importing||!!applicationTask;$('#photo-answer').disabled=blocked||!!job||importing;
  }
  function review(){
    $('#grade').disabled=blocked||!!job||importing;
    $('#grades').innerHTML=doc.grades.slice().reverse().map(g=>`<article><strong>${g.revision===doc.revision?'本份原稿':'历史点评 · 原稿已修改'}</strong><p class="score">${g.needsReview?'需要复核 · 不计分':g.score+' / 100'}</p>${g.parts?`<p>${(doc.mode==='essay'?['内容','结构','语言','标点与格式']:['审题','思路','推导','表达']).map((n,i)=>`<span class="${g.parts[i]<(doc.mode==='essay'?[25,20,35,20]:[20,30,30,20])[i]?'assessment-gap':''}">${n} ${g.parts[i]}/${(doc.mode==='essay'?[25,20,35,20]:[20,30,30,20])[i]}</span>`).join(' · ')}</p>`:''}<p class="${g.needsReview||g.score<80?'assessment-gap':''}">${esc(g.feedback)}</p>${GrowingHandwritingAI.details(g)}<small>${esc(g.at.slice(0,19).replace('T',' '))} · ${g.source==='handwriting'?'直接查看作答原稿':'历史文字点评'}</small></article>`).join('');
  }
  function newDoc(){if(job||active||importing||dirty&&!save())return;doc=C.create(subject,unitId,selectedPrompt());key=C.PREFIX+crypto.randomUUID();page=0;redo=[];blocked=false;dirty=true;matchTask();render();save();say('#ai-status',doc.prompt?'已按所选题目新建，请拍照上传'+(essay?'作文。':'解答过程。'):'已新建自拟作业，请先填写'+(essay?'作文要求。':'题目与条件。'));history.replaceState(null,'',writingUrl());}

  $('#save').onclick=()=>{if(!active)save();};
  $('#prompt').oninput=()=>{C.change(doc);doc.prompt=$('#prompt').value;dirty=true;matchTask();review();say('#save-status','正在保存…');clearTimeout(saveTimer);saveTimer=setTimeout(save,400);};
  $('#pen').onclick=()=>selectTool('pen');$('#eraser').onclick=()=>selectTool('eraser');
  function selectTool(t){tool=t;$('#pen').setAttribute('aria-pressed',t==='pen');$('#eraser').setAttribute('aria-pressed',t==='eraser');}
  $('#undo').onclick=()=>{if(importing||active||job||blocked||!doc.pages[page].length)return;const history=redo;history.push(doc.pages[page].pop());C.change(doc);dirty=true;review();save();redo=history;render();};
  $('#redo').onclick=()=>{if(importing||active||job||blocked||!redo.length)return;const s=redo.pop();if(C.count(doc)+s.points.length>C.MAX_POINTS){say('#save-status','当前原稿笔迹已达上限。请新建下一份作业。',true);return;}doc.pages[page].push(s);C.change(doc);dirty=true;review();save();render();};
  function turn(n){if(importing||active||job||blocked)return;page=Math.max(0,Math.min(doc.pages.length-1,n));redo=[];render();}
  $('#prev').onclick=()=>turn(page-1);$('#next').onclick=()=>turn(page+1);
  $('#add-page').onclick=()=>{if(importing||active||job||blocked||doc.pages.length>=C.MAX_PAGES)return;doc.pages.push([]);if(doc.photos)doc.photos.push(null);page=doc.pages.length-1;changed();render();};
  const end=()=>{};
  document.addEventListener('visibilitychange',()=>{if(document.hidden){if(active)end({pointerId:active.id});else if(dirty)save();}});
  window.addEventListener('pagehide',()=>{job?.abort();if(active)end({pointerId:active.id});else if(dirty)save();});
  window.addEventListener('beforeunload',e=>{if(dirty||active){e.preventDefault();e.returnValue='';}});
  async function request(){
    if(job||active||blocked||importing)return;
    if(!doc.prompt.trim()||!doc.pages.some((p,i)=>doc.photos?.[i]||p.some(s=>s.tool==='pen'))){say('#ai-status',essay?'请填写作文要求，并先上传作文照片。':'请填写完整题目，并先上传解答照片。',true);return;}
    if(!save()){say('#ai-status','请先成功保存原稿，再发送批改。',true);return;}
    const controller=new AbortController();job=controller;const revision=doc.revision,documentKey=key;
    const timer=setTimeout(()=>controller.abort(),115000);$('#cancel').hidden=false;render();
    say('#ai-status','AI 正在逐页查看作答原稿并批改，请稍候…');
    try{
      const task=currentTask();
      const pages=await Promise.all(doc.pages.map(async(strokes,i)=>GrowingHandwritingAI.pageImage(strokes,C.draw,C.WIDTH,C.HEIGHT,doc.photos?.[i]?await loadPhoto(doc.photos[i]):null)));
      const result=await GrowingHandwritingAI.request({subject,unitId,prompt:doc.prompt,pages,...(task?{nodeIds:task.nodes}:{})},controller.signal);
      if(controller.signal.aborted||key!==documentKey||doc.revision!==revision)return;
      const g={...result,revision,at:new Date().toISOString()};
      if(task&&!g.needsReview&&!C.matchesKnowledge(g,task))throw Error('知识点评估不完整，本次不计分，请重新批改。');
      doc.grades=[...doc.grades,g].slice(-10);doc.updatedAt=new Date().toISOString();dirty=true;save();
      say('#ai-status',g.needsReview?'原稿部分内容需要复核，未生成分数。请按提示补充清晰内容后重新批改。':'作答原稿批改完成，可查看错误订正与关联知识点。');
    }catch(err){say('#ai-status',err.name==='AbortError'?'批改已取消或超时，原稿已保留，本次不计分。':err instanceof TypeError?'照片批改连接失败，请检查网络后重试；原稿已保留。':err.message,true);}
    finally{clearTimeout(timer);if(job===controller){job=null;$('#cancel').hidden=true;render();}}
  }
  $('#grade').onclick=request;$('#cancel').onclick=()=>job?.abort();
  doc=C.create(subject,unitId,(applicationTask?.prompt||params.get('prompt')||(tasks.find(t=>t.id===params.get('task'))||tasks[0])?.prompt||'').slice(0,6000));key=C.PREFIX+crypto.randomUUID();
  const requested=C.PREFIX+params.get('id');if(C.KEY.test(requested)){try{const d=JSON.parse(localStorage.getItem(requested));if(!C.validate(d)||d.unitId!==unitId||applicationTask&&d.prompt!==applicationTask.prompt)throw Error();doc=d;key=requested;}catch{blocked=true;say('#ai-status','该原稿无法读取或不属于本题，已停止覆盖。原记录保留，请返回课堂后重新进入。',true);}}
  if(!C.KEY.test(requested))history.replaceState(null,'',writingUrl());
  matchTask();render();if(!C.KEY.test(requested)){dirty=true;save();}
  };
  if(!window.GrowingStudentPages?.registerLegacy(renderLegacy))renderLegacy();
})();
