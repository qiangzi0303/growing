/* Vue controls, original vector document format and the existing handwriting grader. */
(()=>{
 'use strict';
 window.GrowingStudentHandwriting={create({params=new URLSearchParams(),storage,active:assertActive=()=>{}}){
  const C=window.GrowingHandwriting,AI=window.GrowingHandwritingAI,listeners=new Set();
  const subject=['math','physics','english'].includes(params.get('subject'))?params.get('subject'):'math';
  const unitId=C.units(subject).includes(params.get('unit'))?params.get('unit'):C.units(subject)[0];
  const course=Object.values(window.GrowingCurriculum[subject].terms).flatMap(t=>t.units).find(u=>u.id===unitId),essay=subject==='english';
  let application=window.GrowingApplicationPractice?.tasks(subject,unitId).find(t=>t.id===params.get('practice')),contextError='',questionContext=null;
  if(!application&&!essay&&params.get('sourceView')==='wrong'){
   const bank=window.GrowingTrialSourceBank?.bank(unitId);
   const examReview=subject==='physics'?window.GrowingPhysicsExamReview:window.GrowingMathExamReview;
   const q=examReview?.questions(bank).find(q=>q.id===params.get('practice')&&q.type==='solution');
   if(q)application={id:q.id,title:C.knowledgeNodes[q.topic],prompt:q.prompt,nodes:[q.topic],nodeId:q.topic,question:q,reference:'参考答案：'+q.answer+'\n解析：'+q.explanation};
  }
  if(essay)try{C.clearEnglishOriginals(storage);}catch{contextError='旧手写原稿尚未清理成功，请恢复存储后刷新重试。';}
  const contextId=params.get('context');
  if(params.has('context'))try{
   const original=JSON.parse(storage.getItem(C.PREFIX+params.get('id'))||'null'),context=JSON.parse(storage.getItem('growing-handwriting-question-v1:'+contextId)||'null'),q=context?.question;
   if(!C.KEY.test(C.PREFIX+contextId)||!C.KEY.test(C.PREFIX+params.get('id'))||!C.validate(original)||!['math','physics'].includes(subject)||context?.subject!==subject||context.unitId!==unitId||context.practice!==params.get('practice')||q?.id!==context.practice||q.type!=='solution'||!Object.hasOwn(C.knowledgeUnits[unitId]||{},q.topic)||typeof q.prompt!=='string'||!q.sourceKey||original.subject!==subject||original.unitId!==unitId||original.prompt!==q.prompt||original.practiceSource!==q.sourceKey)throw Error();
   questionContext=context;application={id:q.id,title:C.knowledgeNodes[q.topic],prompt:q.prompt,nodes:[q.topic],nodeId:q.topic,question:q};
  }catch{application=null;contextError='题目与原稿来源不匹配，请返回课堂重新打开手写答案，原有作答保留。';}
  const sourceApplication=!!application?.question?.bankRevision,lessonKey=subject==='english'?'growing-english-source-lessons-v1':'growing-'+subject+'-lessons-v1';
  const writable=!essay&&(sourceApplication||['math','physics'].includes(subject)&&!!application);
  const tasks=[...(application?[application]:[]),...window.GrowingHandwritingTasks.forUnit(subject,unitId)];
  let alive=true,doc,key,page=0,tool='pen',width=4,finger=false,redo=[],stroke=null,canvas=null,job=null,importing=false,blocked=false,dirty=false,saveFailure=false,saveTimer,status='',saveStatus='';
  const photos=new Map();let pendingLearningGrade=null;
  const returnParams=new URLSearchParams(application?(essay?{unit:unitId,sourceNode:application.nodeId,practice:application.id}:{chapter:unitId,node:application.nodeId,practice:'1'}):{});
  const returnKeys=['sourceView','sourceTopic','sourceLevel','sourceResource','plan','task'];
  if(application)for(const name of returnKeys)if(params.has(name))returnParams.set(name,params.get(name));
  const backHref=application?(essay?'english-course.html':subject==='physics'?'physics-course.html':'math-course.html')+'?'+returnParams+'#question-'+encodeURIComponent(application.id):course.entry||(subject==='english'?'english-course.html?unit=':subject==='physics'?'physics-course.html?chapter=':'math-course.html?chapter=')+unitId;
  const error=contextError||(params.has('practice')&&!application?'未找到对应应用题，请返回知识点的应用练习重新选择，原有作答保留。':'');
  const check=()=>{if(!alive)throw Error('学习页面已关闭');assertActive();};
  const currentTask=()=>tasks.find(t=>t.prompt===doc?.prompt&&t.nodes?.length);
  const inlineFill=()=>application?.question?.originalType==='fill'&&(Object.hasOwn(doc||{},'answerText')||!C.hasAnswer(doc));
  const mixedBlanks=()=>sourceApplication&&application.question.type==='solution'&&application.question.originalType!=='fill'&&/[_＿]{2,}|\\underline\{/.test(application.prompt);
  const typedAnswer=()=>essay||inlineFill()||Object.hasOwn(doc||{},'answerText');
  const answerUnlockCount=()=>['math','physics'].includes(subject)?(doc?.sourceQuestionId&&doc.practiceAttempt?.startsWith('bank:')?3:2):0;
  const mathBank=()=>subject==='math'&&!!doc?.sourceQuestionId&&doc.practiceAttempt?.startsWith('bank:');
  function records(){const result=[];try{for(let i=0;i<storage.length;i++){const id=storage.key(i);if(!C.KEY.test(id))continue;const saved=JSON.parse(storage.getItem(id));if(C.validate(saved)&&saved.subject===subject&&saved.unitId===unitId&&saved.prompt===doc?.prompt&&(saved.practiceSource||'')===(doc?.practiceSource||'')&&C.hasAnswer(saved))result.push({key:id,at:saved.updatedAt,current:id===key});}}catch{}return result.sort((a,b)=>b.at.localeCompare(a.at));}
  function questionReview(){
   if(!doc?.sourceQuestionId)return {incorrect:false,wrongCount:0};
   try{const lesson=JSON.parse(storage.getItem(lessonKey)||'null'),source=lesson?.sourcePractice?.[unitId],row=source?.review?.questions?.[doc.sourceQuestionId],saved=JSON.parse(storage.getItem(key)||'null');
    if(source?.revision!==doc.bankRevision)throw Error('题库版本已变更');
    const grade=saved?.grades?.filter(g=>g.revision===doc.revision&&g.source==='handwriting'&&!g.needsReview&&C.matchesKnowledge(g,application)&&g.knowledge.every(k=>k.score!==null)).at(-1);
    return {incorrect:grade?grade.score<80||grade.knowledge.some(k=>k.score<80):row?.lastVerdict==='incorrect',wrongCount:row?.wrongCount||0,answerUnlocked:mathBank()?window.GrowingMathSourceReview.answerUnlocked(row):undefined};
   }catch{return {incorrect:true,wrongCount:0};}
  }
  function snapshot(){window.GrowingLearning?.context(doc?{subject,unitId,contentId:application?.id||'handwriting:'+window.GrowingLearning.fingerprint(doc.prompt),title:doc.prompt.slice(0,2000)||'手写作答',source:'handwriting'}:null);return {unitId,mediaScope:doc?.practiceAttempt||'',kind:error?'error':'handwriting',typed:typedAnswer(),inlineFill:inlineFill(),mixedBlanks:mixedBlanks(),blankText:doc?.blankText||'',answerUnlockCount:answerUnlockCount(),questionReview:questionReview(),records:records(),cloudPractice:!!questionContext,title:essay?'英语'+(sourceApplication?'作答':'作文'):['math','physics'].includes(subject)&&application?window.GrowingCurriculum[subject].name+'手写答案':window.GrowingCurriculum[subject].name+'拍照解答题',courseLabel:course.title,guide:essay?'直接输入答案，按回车分段。':'根据题目画图、列式，写出推导或证明过程。',backHref,error,key,subject,essay,tasks,task:tasks.find(t=>t.prompt===doc?.prompt)?.id||'custom',prompt:doc?.prompt||'',answerText:doc?.answerText||'',maxAnswerText:C.MAX_ANSWER_TEXT,knowledge:(currentTask()?.nodes||[]).map(id=>C.knowledgeNodes[id]).join('、'),hasOriginal:!!doc?.pages.some((p,i)=>p.length||doc.photos?.[i]),page,pageCount:doc?.pages.length||0,tool,width,finger,blocked,unsaved:dirty,locked:blocked||!!job||importing||!!stroke,busy:!!job,importing,application:!!application,canUndo:!!doc?.pages[page]?.length,canRedo:redo.length>0,status,saveStatus,saveFailure,grades:(doc?.grades||[]).slice().reverse().map(g=>({...g,current:g.revision===doc.revision,details:AI.details(g)}))};}
  const emit=()=>{if(alive)for(const fn of listeners)fn(snapshot());};
  function say(text){if(alive){status=text;emit();}}
  function route(){const q=new URLSearchParams({subject,unit:unitId,id:key.slice(C.PREFIX.length)});if(application)q.set('practice',application.id);if(questionContext)q.set('context',contextId);if(application)for(const name of returnKeys)if(returnParams.has(name))q.set(name,returnParams.get(name));window.history.replaceState(null,'','?'+q);}
  function save(){
   clearTimeout(saveTimer);if(!alive||blocked||!doc)return false;
   try{check();if(!C.validate(doc))throw Error('原稿超出保存限制');const raw=JSON.stringify(doc);if(raw.length>900000)throw Error('原稿过大');storage.setItem(key,raw);
    if(doc.sourceQuestionId){const lesson=JSON.parse(storage.getItem(lessonKey)||'null'),source=lesson?.sourcePractice?.[unitId],scope=source?.scopes?.[doc.practiceAttempt];if(source?.revision!==doc.bankRevision||!scope?.ids.includes(doc.sourceQuestionId))throw Error('原题组已变更');scope.drafts[doc.sourceQuestionId]={...scope.drafts[doc.sourceQuestionId],key,result:null};
     const grade=doc.grades.filter(g=>g.revision===doc.revision&&g.source==='handwriting').at(-1);
     if(grade&&!grade.needsReview&&C.matchesKnowledge(grade,application)&&grade.knowledge.every(k=>k.score!==null)){
      const incorrect=grade.score<80||grade.knowledge.some(k=>k.score<80);
      if(incorrect||mathBank()||application?.question?.paperNumber)source.review=window.GrowingMathSourceReview.applyAttempt(source.review,doc.sourceQuestionId,{id:'original:'+key+':'+doc.revision+(['math','physics'].includes(subject)?'':':'+grade.at),at:Date.parse(grade.at),verdict:incorrect?'incorrect':'correct',mode:'bank',assisted:scope.drafts[doc.sourceQuestionId].assisted});
     }
     storage.setItem(lessonKey,JSON.stringify(lesson));}
    if(pendingLearningGrade){window.GrowingLearning?.handwriting(pendingLearningGrade);pendingLearningGrade=null;}
    dirty=false;saveFailure=false;saveStatus='原稿已保存到当前设备 · '+new Date().toLocaleTimeString();emit();return true;}
   catch{dirty=true;saveFailure=true;saveStatus='原稿尚未保存，当前原稿仍在页面中。请勿关闭或切换作业，恢复设备存储后重试保存。';emit();return false;}
  }
  function changed(){C.change(doc);dirty=true;redo=[];save();}
  function loadPhoto(data){if(!photos.has(data))photos.set(data,new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>{photos.delete(data);reject(Error('照片无法读取，请重新拍摄。'));};image.src=data;}));return photos.get(data);}
  function draw(strokes=doc?.pages[page]){
   if(!canvas||!strokes||!alive)return;C.draw(canvas,strokes);const data=doc.photos?.[page];if(!data)return;
   const revision=doc.revision,index=page,documentKey=key,currentCanvas=canvas;
   loadPhoto(data).then(image=>{check();if(documentKey!==key||revision!==doc.revision||index!==page||canvas!==currentCanvas)return;const ctx=canvas.getContext('2d');ctx.globalCompositeOperation='destination-over';ctx.drawImage(image,0,0,C.WIDTH,C.HEIGHT);ctx.globalCompositeOperation='source-over';}).catch(error=>{if(alive)say(error.message);});
  }
  const locked=()=>blocked||!!job||importing||!!stroke;
  function chooseTask(id){
   if(!alive||job||stroke||importing||dirty&&!save()||application)return;
   check();const task=tasks.find(t=>t.id===id);doc=C.create(subject,unitId,task?.prompt||'');key=C.PREFIX+window.crypto.randomUUID();page=0;redo=[];blocked=false;dirty=true;status='已新建作业，原来的原稿仍然保留。';route();save();draw();emit();
  }
  function position(e){const r=canvas.getBoundingClientRect();return [Math.round(Math.max(0,Math.min(C.WIDTH,(e.clientX-r.left)/r.width*C.WIDTH))),Math.round(Math.max(0,Math.min(C.HEIGHT,(e.clientY-r.top)/r.height*C.HEIGHT))),e.pressure||.5];}
  function pointerDown(e){if(!writable||!alive||locked()||!canvas||e.button>0)return;check();if(C.count(doc)>=C.MAX_POINTS){say('原稿笔迹已达上限，请分成新的作业。');return;}e.preventDefault();stroke={id:e.pointerId,tool,width,points:[position(e)]};canvas.setPointerCapture?.(e.pointerId);draw([...doc.pages[page],{tool,width,points:stroke.points}]);}
  function pointerMove(e){if(!stroke||stroke.id!==e.pointerId)return;check();e.preventDefault();if(C.count(doc)+stroke.points.length<C.MAX_POINTS)stroke.points.push(position(e));draw([...doc.pages[page],{tool:stroke.tool,width:stroke.width,points:stroke.points}]);}
  function pointerEnd(e){if(!stroke||stroke.id!==e.pointerId)return;check();doc.pages[page].push({tool:stroke.tool,width:stroke.width,points:stroke.points});stroke=null;changed();draw();emit();}
  function beforeLeave(){if(!alive)return;try{check();if(stroke)pointerEnd({pointerId:stroke.id});else if(dirty)save();}catch{/* A revoked account must not receive a late save. */}}
  function visibility(){if(window.document.hidden)beforeLeave();}
  const beforeUnload=event=>{if(dirty||stroke){event.preventDefault();event.returnValue='';}};
  async function photo(file){
   if(!file||!alive||locked())return;check();
   if(!file.type.startsWith('image/')||file.size>20*1024*1024){say('请选择 20 MB 以内的照片。');return;}
   importing=true;status='正在导入照片…';emit();const documentKey=key,index=page,url=URL.createObjectURL(file);
   try{
    const image=new Image();image.src=url;await image.decode();check();
    const output=window.document.createElement('canvas');output.width=C.WIDTH;output.height=C.HEIGHT;const ctx=output.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,C.WIDTH,C.HEIGHT);
    const scale=Math.min(C.WIDTH/image.naturalWidth,C.HEIGHT/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;ctx.drawImage(image,(C.WIDTH-w)/2,(C.HEIGHT-h)/2,w,h);
    const remaining=650000;let data;
    for(const quality of [.9,.8,.65,.5]){data=output.toDataURL('image/jpeg',quality);if(data.length<=remaining)break;}
    if(data.length>remaining)throw Error('照片保存空间不足，请减少页数或拍摄更清晰的单页。');
    await loadPhoto(data);check();if(documentKey!==key||index!==page)return;
    if(dirty&&!save())throw Error('请先保存当前原稿，再上传照片。');
    const previous=doc,previousKey=key,previousPage=page;doc=C.create(subject,unitId,previous.prompt);if(previous.practiceSource)doc.practiceSource=previous.practiceSource;if(previous.sourceQuestionId)Object.assign(doc,{practiceAttempt:previous.practiceAttempt,bankRevision:previous.bankRevision,sourceQuestionId:previous.sourceQuestionId});if(Object.hasOwn(previous,'blankText'))doc.blankText=previous.blankText;doc.photos=[data];key=C.PREFIX+window.crypto.randomUUID();page=0;dirty=true;
    if(!save()){doc=previous;key=previousKey;page=previousPage;dirty=false;throw Error('照片未保存，历史记录已保留，请释放设备存储后重试。');}
    route();draw();status=questionContext?'照片已保存，请返回课堂统一提交答案。':'照片已保存为新上传记录，可点击“AI批改”。';
   }catch(error){if(alive)status=error.message||'照片导入失败，请重新拍摄。';}
   finally{URL.revokeObjectURL(url);if(alive){importing=false;emit();}}
  }
  async function grade(){
   if(!alive||locked())return;check();
   if(questionContext){say('请返回课堂统一提交答案，由原题库批改。');return false;}
   if(!doc.prompt.trim()||!C.hasAnswer(doc)){say(typedAnswer()?'请填写题目要求，并输入答案。':'请填写完整题目，并上传解答照片。');return;}
   if(!save()){say('请先成功保存原稿，再发送批改。');return;}
   const controller=new AbortController(),revision=doc.revision,documentKey=key;job=controller;status=Object.hasOwn(doc,'answerText')?'AI 正在批改文字答案，请稍候…':'AI 正在逐页查看作答原稿并批改，请稍候…';emit();const timer=setTimeout(()=>controller.abort(),115000);
   try{
    const task=currentTask(),pages=await AI.answerPages(doc,loadPhoto);check();
    const questionImage=await (task?.question?.bankRevision?window.GrowingMathSourceFigures?.questionImage(task.question):window.GrowingWeek13?.questionImage(task));check();
    if(controller.signal.aborted||job!==controller||key!==documentKey||doc.revision!==revision)return;
    const result=await AI.request({subject,unitId,prompt:doc.prompt,pages,...(Object.hasOwn(doc,'answerText')||Object.hasOwn(doc,'blankText')?{studentText:C.studentText(doc)}:{}),...(task?{nodeIds:task.nodes}:{}),...(task?.reference?{reference:(task.question?.originalType==='fill'?'本题为整组填空，文字答案按空位顺序以分号分隔；核对各空答案，不因未写推导过程扣分。\n':'')+task.reference}:{}),...(questionImage?{questionImage}:{})},controller.signal);check();
    if(controller.signal.aborted||job!==controller||key!==documentKey||doc.revision!==revision)return;
    const g={...result,revision,at:new Date().toISOString()};
    if(!C.grade(g)||task&&!g.needsReview&&!C.matchesKnowledge(g,task))throw Error('知识点评估或分数不完整，本次不计分，请重新批改。');
    pendingLearningGrade={subject,unitId,q:task?.question||{id:task?.id,prompt:doc.prompt,reference:task?.reference},doc:JSON.parse(JSON.stringify(doc)),key,grade:g,assisted:!!JSON.parse(storage.getItem(lessonKey)||'null')?.sourcePractice?.[unitId]?.scopes?.[doc.practiceAttempt]?.drafts?.[doc.sourceQuestionId]?.assisted};doc.grades=[...doc.grades,g].slice(-10);doc.updatedAt=new Date().toISOString();dirty=true;if(!save()){status='批改结果未保存，请重试保存原稿；当前结果仍保留在页面中。';return false;}status=g.needsReview?'原稿部分内容需要复核，未生成分数。':'作答原稿批改完成，可查看错误订正与关联知识点。';return true;
   }catch(error){if(alive)status=error.name==='AbortError'?'批改已取消或超时，原稿已保留，本次不计分。':error.message;}
   finally{clearTimeout(timer);if(alive&&job===controller){job=null;emit();}}
  }
  const actions={attachCanvas(value){canvas=value;draw();},pointerDown,pointerMove,pointerEnd,photo,grade,save,cancel(){job?.abort();},chooseTask,
   questionHelp(){try{check();const lesson=JSON.parse(storage.getItem(lessonKey)||'null'),scope=lesson?.sourcePractice?.[unitId]?.scopes?.[doc.practiceAttempt];if(!scope?.ids.includes(doc.sourceQuestionId))throw Error('本轮题组不存在');const review=questionReview();if(mathBank()?!review.answerUnlocked:['math','physics'].includes(subject)?review.wrongCount<answerUnlockCount():review.incorrect&&review.wrongCount<3)return true;scope.drafts[doc.sourceQuestionId]={...scope.drafts[doc.sourceQuestionId],assisted:true};storage.setItem(lessonKey,JSON.stringify(lesson));return true;}catch(e){say('查看解析状态未保存：'+e.message);return false;}},
   records,openRecord(id){if(!alive||locked()||dirty&&!save())return;check();try{const saved=JSON.parse(storage.getItem(id));if(!C.KEY.test(id)||!C.validate(saved)||saved.subject!==subject||saved.unitId!==unitId||saved.prompt!==doc.prompt||(saved.practiceSource||'')!==(doc.practiceSource||''))throw Error();doc=saved;key=id;page=0;route();draw();emit();}catch{say('这份记录无法读取，原记录保留。');}},
   setPrompt(value){if(!alive||locked()||application)return;check();C.change(doc);doc.prompt=String(value).slice(0,6000);dirty=true;saveStatus='正在保存…';clearTimeout(saveTimer);saveTimer=setTimeout(save,400);emit();},
   setAnswerText(value){if(!typedAnswer()||!alive||locked()||typeof value!=='string'||value.length>C.MAX_ANSWER_TEXT||doc.answerText===value)return;check();C.change(doc);doc.answerText=value;dirty=true;saveStatus='正在保存…';clearTimeout(saveTimer);saveTimer=setTimeout(save,400);emit();},
   setBlankText(value){if(!mixedBlanks()||!alive||locked()||typeof value!=='string'||value.length>C.MAX_ANSWER_TEXT||doc.blankText===value)return;check();if(doc.grades.length){doc={...JSON.parse(JSON.stringify(doc)),grades:[]};key=C.PREFIX+window.crypto.randomUUID();route();}C.change(doc);doc.blankText=value;dirty=true;saveStatus='正在保存…';clearTimeout(saveTimer);saveTimer=setTimeout(save,400);emit();},
   setTool(value){if(!alive||locked()||!['pen','eraser'].includes(value))return;tool=value;emit();},setWidth(value){if([2,4,7].includes(Number(value))){width=Number(value);emit();}},setFinger(value){finger=!!value;emit();},
   undo(){if(!alive||locked()||!doc.pages[page].length)return;check();redo.push(doc.pages[page].pop());C.change(doc);dirty=true;save();draw();emit();},
   redo(){if(!alive||locked()||!redo.length)return;check();const s=redo.at(-1);if(C.count(doc)+s.points.length>C.MAX_POINTS){say('当前原稿笔迹已达上限，请新建下一份作业。');return;}doc.pages[page].push(redo.pop());C.change(doc);dirty=true;save();draw();emit();},
   clear(){if(!writable||!alive||locked()||!doc)return;check();C.change(doc);doc.pages=[[]];delete doc.photos;page=0;redo=[];photos.clear();dirty=true;status='已清除当前答案的全部页面内容。';const saved=save();draw();emit();return saved;},
   turn(index){if(!alive||locked())return;page=Math.max(0,Math.min(doc.pages.length-1,index));redo=[];draw();emit();},
   addPage(){if(!alive||locked()||doc.pages.length>=C.MAX_PAGES)return;check();doc.pages.push([]);if(doc.photos)doc.photos.push(null);page=doc.pages.length-1;changed();draw();emit();}
  };
  function destroy(){if(!alive)return;alive=false;job?.abort();job=null;clearTimeout(saveTimer);listeners.clear();photos.clear();canvas=null;window.document.removeEventListener('visibilitychange',visibility);window.removeEventListener('beforeunload',beforeUnload);}
  if(!writable)actions.undo=actions.redo=actions.addPage=actions.setTool=actions.setWidth=actions.setFinger=()=>{};
  const controller={snapshot,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},actions,beforeLeave,destroy};
  if(error)return controller;
  check();doc=C.create(subject,unitId,(application?.prompt||params.get('prompt')||(tasks.find(t=>t.id===params.get('task'))||tasks[0])?.prompt||'').slice(0,6000));key=C.PREFIX+window.crypto.randomUUID();
  const requested=C.PREFIX+params.get('id');
  if(C.KEY.test(requested)){try{check();const saved=JSON.parse(storage.getItem(requested));if(!C.validate(saved)||saved.subject!==subject||saved.unitId!==unitId||application&&saved.prompt!==application.prompt||(saved.practiceSource||'')!==(questionContext?.question.sourceKey||''))throw Error();doc=saved;key=requested;}catch{blocked=true;status='该原稿无法读取或不属于本题，已停止覆盖。原记录保留，请返回课堂后重新进入。';}}
  else{route();dirty=true;save();}
  window.document.addEventListener('visibilitychange',visibility);window.addEventListener('beforeunload',beforeUnload);return controller;
 }};
})();
