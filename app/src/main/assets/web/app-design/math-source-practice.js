/* Source-bank practice uses the same saved vector originals and grading service as lessons. */
(()=>{
 'use strict';const W=window;
 W.GrowingMathSourcePractice={create({storage,unit,session,bank,currentNode,task=()=>null,round=()=>null,active=()=>true,onSaved=()=>{},onViewChange=()=>{},onNavigate,recordPomodoro=()=>{},now=()=>Date.now(),outcomePlanning=false}){
  const C=W.GrowingHandwriting,A=W.GrowingApplicationPractice,listeners=new Set();
  const subject=bank.subject||'math',questionInteraction=['math','physics'].includes(subject);
  let mode='application',filterTopic='',filterLevel='',filterResource='',group=null,busy=false,message='',job=null,alive=true;
  const unsaved=new Map();
  const valid=()=>alive&&active()!==false;
  function guard(){if(!valid())throw Error('学习账号已变更，请重新进入课堂');}
  const sources=q=>[q.source,...(q.sourceAliases||[])].filter(Boolean);
  const matchesResource=source=>[source.documentId,source.resourceId].some(id=>id!=null&&String(id)===filterResource);
  const draftKey=(ctx,id)=>ctx.key+'\0'+id;
  const groupedFill=q=>q.type==='solution'&&q.originalType==='fill';
  const mixedFill=q=>q.type==='solution'&&!groupedFill(q)&&/[_＿]{2,}|\\underline\{/.test(q.prompt);
  const currentBank=()=>(mode==='wrong'?bank.questions.concat(session.reviewQuestions||[]):bank.questions).filter(q=>(!filterResource||sources(q).some(matchesResource))&&(filterResource||mode!=='bank'||!bank.bankExtrasOnly||!q.application)&&(!filterTopic||q.topic===filterTopic)&&(!filterLevel||q.level===filterLevel));
  function context(){
   const t=task(),r=round();
   if(mode==='application'&&t?.kind==='review'&&t.tab==='practice'){
    const qs=(t.questionIds||[]).map(id=>bank.questions.find(q=>q.id===id)).filter(Boolean);
    return {key:'review:'+(r?.id||'not-started')+':'+t.id,qs,mode:'review',roundId:r?.id,enabled:!!r&&r.planId===t.planId||!!r&&r.reviewQuestions?.[t.id]!==undefined};
   }
   if(mode==='application')return {key:'application:'+currentNode()+(bank.applicationVersion?':'+bank.applicationVersion:''),qs:bank.questions.filter(q=>q.topic===currentNode()&&q.application),mode,enabled:true};
   if(!group){let qs=currentBank();if(mode==='wrong'){const ids=new Set(session.snapshot('').wrongIds);qs=qs.filter(q=>ids.has(q.id));}group={key:session.group(bank.pairedQuestion?'pair:'+bank.pairedQuestion:mode+':'+filterTopic+':'+filterLevel+(filterResource?':resource:'+filterResource:''),qs),qs,mode:'bank',enabled:true};}
   return group;
  }
  function ensure(){guard();const ctx=context();if(ctx.qs.length)session.scope(ctx.key,ctx.qs);return ctx;}
  function docFor(q,ctx){
   const d=session.snapshot(ctx.key).scope?.drafts[q.id],key=d?.key;
   if(!key)return null;const doc=JSON.parse(storage.getItem(key)||'null');
   return doc&&C.validate(doc)&&doc.subject===subject&&doc.unitId===unit&&doc.bankRevision===bank.revision&&doc.sourceQuestionId===q.id&&doc.prompt===A.prompt(q)&&doc.practiceAttempt===ctx.key?{key,doc}:null;
  }
  const hasAnswer=doc=>C.hasAnswer(doc);
  const answered=q=>q.type==='choice'?Number.isInteger(q.choice):q.type==='multiple'?Array.isArray(q.choice)&&q.choice.length>0:q.type==='fill'?q.text.trim():q.hasAnswer&&!q.unsaved;
  function snapshot(){
   const ctx=ensure(),state=session.snapshot(ctx.key),drafts=state.scope?.drafts||{};
   const qs=ctx.qs.map(q=>{const d=drafts[q.id]||{},saved=unsaved.get(draftKey(ctx,q.id))||docFor(q,ctx),history=state.review.questions[q.id],r=(subject==='english'||groupedFill(q)||mixedFill(q))&&q.type==='solution'&&d.result&&!d.result.unanswered&&(!saved||d.result.key!==saved.key||d.result.revision!==saved.doc.revision)?null:d.result,incorrect=r&&!r.unanswered&&!r.needsReview&&!(r.type==='solution'&&r.score===null)?!r.passed:history?.lastVerdict==='incorrect';return {...q,mediaQuestion:q,diagram:W.GrowingMathSourceFigures.render(q),choice:d.choice,text:typeof d.choice==='string'?d.choice:'',answerText:saved?.doc.answerText,blankText:saved?.doc.blankText||'',assisted:!!d.assisted,result:r,feedback:history?.lastVerdict,incorrect,wrongCount:history?.wrongCount||0,answerUnlocked:subject==='physics'&&unit.startsWith('physics-8b-')?!!history?.attempts?.some(a=>a.verdict==='correct')||history?.wrongCount>=2:subject==='math'&&mode!=='application'?session.answerUnlocked(q.id,state.review):undefined,photos:saved?.doc.photos?.filter(Boolean)||[],unsaved:unsaved.has(draftKey(ctx,q.id)),hasAnswer:hasAnswer(saved?.doc),key:saved?.key};});
   const completed=qs.filter(answered).length;
   const t=task(),targetIds=ctx.mode==='application'&&t?.tab==='practice'&&t.nodeId===currentNode()?t.questionIds:[];
   const resourceTitle=filterResource?((bank.resources||[]).find(matchesResource)?.title||bank.questions.flatMap(sources).find(matchesResource)?.title||'专题训练'):'';
   return {subject,unitId:unit,bankRevision:bank.revision,scope:ctx.key,resources:bank.resources||[],mode:ctx.mode,view:mode,questions:qs,targetIds,completed,total:qs.length,busy,message,filterTopic,filterLevel,filterResource,resourceTitle,wrongCount:state.wrongIds.length,enabled:ctx.enabled,score:qs.filter(q=>q.result?.passed).length,submitted:qs.some(q=>q.result),nodes:bank.nodes.map(id=>({id,title:C.knowledgeNodes[id]}))};
  }
  function emit(){if(!valid())return;onSaved(session.read());for(const fn of listeners)fn(snapshot());}
  function change(fn){let saved=false;try{guard();fn();message='';saved=true;}catch(e){message=e.message+'；尚未保存，请重试。';}emit();return saved;}
  function answer(id,value){if(busy)return;change(()=>{
   const ctx=ensure(),q=ctx.qs.find(q=>q.id===id);if(!q||!ctx.enabled)return;
   if(groupedFill(q)||mixedFill(q)){
    if(typeof value!=='string'||value.length>C.MAX_ANSWER_TEXT)return;
    const field=groupedFill(q)?'answerText':'blankText';
    const pendingKey=draftKey(ctx,id);let saved=unsaved.get(pendingKey)||docFor(q,ctx);
    if(saved?.doc[field]===value&&!unsaved.has(pendingKey))return;
    // Keep submitted originals and ink intact; subsequent keystrokes reuse this draft.
    if(!saved||saved.doc.grades.length||field==='answerText'&&!Object.hasOwn(saved.doc,'answerText')&&hasAnswer(saved.doc)){
     const doc=field==='blankText'&&saved?{...JSON.parse(JSON.stringify(saved.doc)),grades:[]}:C.create(subject,unit,A.prompt(q));doc.practiceAttempt=ctx.key;doc.bankRevision=bank.revision;doc.sourceQuestionId=id;
     saved={key:C.PREFIX+crypto.randomUUID(),doc};
    }
    if(saved.doc[field]!==value){C.change(saved.doc);saved.doc[field]=value;}
    unsaved.set(pendingKey,saved);persist(saved.key,saved.doc);session.patch(ctx.key,id,{key:saved.key});unsaved.delete(pendingKey);return;
   }
   if(q.type==='solution')return;
   if(q.type==='choice'&&!(questionInteraction&&value===null)&&(!Number.isInteger(value)||value<0||value>=q.options.length))return;
   if(q.type==='multiple'){if(!Array.isArray(value)||new Set(value).size!==value.length||value.some(i=>!Number.isInteger(i)||i<0||i>=q.options.length))return;value=[...value].sort((a,b)=>a-b);}
   if(q.type==='fill'&&(typeof value!=='string'||value.length>300))return;session.draft(ctx.key,id,value);
  });}
  function help(id){return questionInteraction&&mode!=='application'?checkAndHelp(id):change(()=>{const ctx=ensure();session.help(ctx.key,id);});}
  async function checkAndHelp(id){
   if(busy)return false;
   let ctx,q;
   try{ctx=ensure();q=snapshot().questions.find(q=>q.id===id);}catch(e){message=e.message+'；尚未保存，请重试。';emit();return false;}
   if(!q||!ctx.enabled)return false;
   if(q.unsaved){message='本题原稿尚未保存，请先重试保存。';emit();return false;}
   if(answered(q)&&!await submit(id))return false;
   if(!valid()||context().key!==ctx.key)return false;
   return change(()=>session.help(ctx.key,id));
  }
  function open(next='application'){if(busy)return;mode=next;filterTopic='';filterLevel='';filterResource='';group=null;message='';onViewChange();emit();}
  function resource(documentId){if(busy)return;mode='bank';filterResource=String(documentId??'');filterTopic='';filterLevel='';group=null;message='';onViewChange();emit();}
  function filter(topic,level){if(busy)return;filterTopic=topic;filterLevel=level;group=null;message='';onViewChange();emit();}
  function persist(key,doc){guard();if(!C.validate(doc))throw Error('原稿格式未通过检查');storage.setItem(key,JSON.stringify(doc));}
  async function upload(id,file){
   if(busy)return;const ctx=ensure(),q=ctx.qs.find(q=>q.id===id&&q.type==='solution');if(!q||!ctx.enabled)return;
   busy=true;message='正在保存原稿…';emit();let url;
   try{
    let saved=unsaved.get(draftKey(ctx,id));
    if(file){
     if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('请选择 20MB 以内的照片');
     url=URL.createObjectURL(file);const image=new Image();image.src=url;await image.decode();guard();
     const canvas=document.createElement('canvas');canvas.width=C.WIDTH;canvas.height=C.HEIGHT;const g=canvas.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,C.WIDTH,C.HEIGHT);
     const scale=Math.min(C.WIDTH/image.naturalWidth,C.HEIGHT/image.naturalHeight),w=image.naturalWidth*scale,h=image.naturalHeight*scale;g.drawImage(image,(C.WIDTH-w)/2,(C.HEIGHT-h)/2,w,h);
     let imageData;for(const quality of [.9,.8,.65,.5]){imageData=canvas.toDataURL('image/jpeg',quality);if(imageData.length<=650000)break;}if(imageData.length>650000)throw Error('照片过大，请拍摄清晰的单页答案');
     const previous=saved||docFor(q,ctx),doc=C.create(subject,unit,A.prompt(q));doc.practiceAttempt=ctx.key;doc.bankRevision=bank.revision;doc.sourceQuestionId=q.id;doc.photos=[imageData];if(Object.hasOwn(previous?.doc||{},'blankText'))doc.blankText=previous.doc.blankText;C.change(doc);saved={key:C.PREFIX+crypto.randomUUID(),doc};unsaved.set(draftKey(ctx,id),saved);
    }
    if(!saved)throw Error('请先选择照片');persist(saved.key,saved.doc);session.patch(ctx.key,id,{key:saved.key});unsaved.delete(draftKey(ctx,id));message='原稿已保存。';
   }catch(e){message=e.message+'；原稿尚未保存，请重试。';}finally{if(url)URL.revokeObjectURL(url);busy=false;emit();}
  }
  function handwriting(id){change(()=>{
   const ctx=ensure(),q=ctx.qs.find(q=>q.id===id&&q.type==='solution');if(!q||!ctx.enabled)return;
   const pendingKey=draftKey(ctx,id),pending=unsaved.get(pendingKey);if(pending){persist(pending.key,pending.doc);session.patch(ctx.key,id,{key:pending.key});unsaved.delete(pendingKey);}
   let saved=docFor(q,ctx);if(!saved){const doc=C.create(subject,unit,A.prompt(q));doc.practiceAttempt=ctx.key;doc.bankRevision=bank.revision;doc.sourceQuestionId=q.id;saved={key:C.PREFIX+crypto.randomUUID(),doc};persist(saved.key,doc);session.patch(ctx.key,id,{key:saved.key});}
   const href=A.link(q,subject,unit,saved.key),[path,query]=href.split('?'),params=new URLSearchParams(query);
   params.set('sourceView',mode);if(filterTopic)params.set('sourceTopic',filterTopic);if(filterLevel)params.set('sourceLevel',filterLevel);if(filterResource)params.set('sourceResource',filterResource);
   const t=task();if(mode==='application'&&t){params.set('task',t.id);const plan=round()?.planId;if(plan)params.set('plan',plan);}
   onNavigate(path+'?'+params);
  });}
  async function submit(id){
   if(busy)return false;const ctx=ensure(),s=snapshot(),partial=typeof id==='string';
   if(partial&&(!questionInteraction||mode==='application'))return false;
   const qs=partial?ctx.qs.filter(q=>q.id===id):ctx.qs;
   if(!ctx.enabled){message='请开始本轮复习计时，再作答提交。';emit();return false;}
   if(!qs.length||!(partial?s.questions.some(q=>q.id===id&&answered(q)):s.completed))return false;
   const origin=ctx.roundId||round()?.id||null,previous=session.snapshot(ctx.key).scope.drafts;
   busy=true;job=new AbortController();const controller=job,timer=setTimeout(()=>controller.abort(),235000);let success=false;message=partial?'正在核验本题…':'正在批改已作答题目…';emit();
   try{
    const items=[];
    for(const q of qs){
     guard();if(controller.signal.aborted||job!==controller)throw Error('提交已取消');const draft=session.snapshot(ctx.key).scope.drafts[q.id]||{};
     if(q.type==='choice'){const choice=Number.isInteger(draft.choice)?draft.choice:null;items.push({id:q.id,type:q.type,choice,passed:choice===q.answer,unanswered:choice===null});continue;}
     if(q.type==='multiple'){const choice=Array.isArray(draft.choice)?draft.choice:[];items.push({id:q.id,type:q.type,choice,passed:choice.length===q.answer.length&&new Set(choice).size===choice.length&&choice.every(i=>q.answer.includes(i)),unanswered:choice.length===0});continue;}
     if(q.type==='fill'){const text=typeof draft.choice==='string'?draft.choice:'',result=W.GrowingMathSourceAnswer.check(q,text);items.push({id:q.id,type:q.type,text,passed:result.passed,unanswered:result.verdict==='unanswered',needsReview:result.verdict==='pending'});continue;}
     const saved=docFor(q,ctx);if(!hasAnswer(saved?.doc)||unsaved.has(draftKey(ctx,q.id))){items.push({id:q.id,type:q.type,unanswered:true,choice:null,score:null,passed:false});continue;}
     const doc=saved.doc,revision=doc.revision;let grade=doc.grades.filter(g=>g.revision===revision&&g.source==='handwriting').at(-1);
     if(!grade||grade.needsReview){
      const pages=await W.GrowingHandwritingAI.answerPages(doc);guard();
      const questionImage=await W.GrowingMathSourceFigures.questionImage(q);guard();
      const response=await W.GrowingHandwritingAI.request({subject,unitId:unit,prompt:doc.prompt,nodeIds:[q.topic],pages,...(Object.hasOwn(doc,'answerText')||Object.hasOwn(doc,'blankText')?{studentText:C.studentText(doc)}:{}),reference:(groupedFill(q)?'本题为整组填空，文字答案按空位顺序以分号分隔；核对各空答案，不因未写推导过程扣分。\n':'')+'参考答案：'+q.answer+'\n解析：'+q.explanation,...(questionImage?{questionImage}:{})},controller.signal);guard();
      if(controller.signal.aborted||job!==controller)throw Error('提交已取消');
      const latest=docFor(q,ctx);if(latest?.key!==saved.key||latest.doc.revision!==revision||latest.doc.updatedAt!==doc.updatedAt)throw Error('本题原稿已更新，请重新提交');
      grade={...response,revision,at:new Date(now()).toISOString()};if(!C.grade(grade)||!grade.needsReview&&!C.matchesKnowledge(grade,{nodes:[q.topic]}))throw Error('批改结果不完整，本次不计分');
      latest.doc.grades=[...latest.doc.grades,grade].slice(-10);latest.doc.updatedAt=grade.at;persist(saved.key,latest.doc);
      W.GrowingLearning?.handwriting({subject,unitId:unit,q,doc:latest.doc,key:saved.key,grade,assisted:!!draft.assisted});
     }
     const evaluated=!grade.needsReview&&C.matchesKnowledge(grade,{nodes:[q.topic]})&&grade.knowledge.every(k=>k.score!==null);
     items.push({id:q.id,type:q.type,key:saved.key,revision,at:grade.at,score:evaluated?grade.score:null,needsReview:!evaluated,passed:!!(evaluated&&grade.score>=80&&grade.knowledge.every(k=>k.score>=80))});
    }
    guard();if(controller.signal.aborted)throw Error('提交已取消');
    const saved=session.submit(ctx.key,qs,items,{mode:ctx.mode,roundId:outcomePlanning?origin:ctx.roundId,partial});
    const currentDrafts=session.snapshot(ctx.key).scope.drafts;
    for(const item of saved.items){const q=qs.find(q=>q.id===item.id),signature=currentDrafts[item.id]?.submittedSignature;const unchanged=[signature,signature?.slice(0,-1)+',true]',signature?.slice(0,-1)+',false]'].includes(previous[item.id]?.submittedSignature);if(!q||item.unanswered||unchanged)continue;const assisted=!!currentDrafts[item.id]?.assisted;
     if(q.type==='solution'){const original=docFor(q,ctx),grade=original?.doc.grades.find(g=>g.at===item.at&&g.revision===item.revision);if(grade)W.GrowingLearning?.handwriting({subject,unitId:unit,q,doc:original.doc,key:original.key,grade,assisted});}
     else W.GrowingLearning?.question({subject,unitId:unit,q,source:'source-practice',questionRevision:bank.revision,answer:item.text??(Array.isArray(item.choice)?item.choice.map(i=>q.options[i]):q.options?.[item.choice]??item.choice),correct:item.passed,verdict:item.needsReview?'review':undefined,assisted,feedback:q.explanation});
    }
    const drafts=outcomePlanning?currentDrafts:null;
    for(const item of saved.items)if(!item.unanswered&&(!outcomePlanning||drafts[item.id].submittedSignature!==previous[item.id]?.submittedSignature))recordPomodoro(ctx.qs.find(q=>q.id===item.id),item,outcomePlanning?origin:ctx.roundId);
    message=items.some(i=>i.needsReview)?'已保存；待复核题暂不计分。':'评分已保存。';
    success=true;
   }catch(e){message=e.message+'；本轮评分未完成，草稿和已保存原稿保留。';}
   finally{clearTimeout(timer);if(job===controller){busy=false;job=null;emit();}}
   return success;
  }
  return {snapshot,location:()=>({view:mode,topic:filterTopic,level:filterLevel,resource:filterResource}),subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},actions:{answer,help,open,filter,resource,upload,handwriting,submit,cancel(){job?.abort();}},refresh(){emit();},destroy(){alive=false;job?.abort();listeners.clear();}};
 }};
})();
