// The initial set is linked to the source bank; retries preserve their own snapshots.
export const DAILY_KEY='growing-math-daily-pilot-v1:math-8a-04:coordinates';
export const dailyStorageKey=(unitId='math-8a-04',nodeId='coordinates')=>unitId==='math-8a-04'&&nodeId==='coordinates'?DAILY_KEY:`growing-math-daily-v1:${unitId}:${nodeId}`;
export const dailyPrompt=q=>q.prompt.replace(/^[（(][^（）()\n]*·[^（）()\n]*(?:期中|期末|模拟|考试|练习|测试|检测|预测)[^（）()\n]*[）)]\s*/,'');
export const LIMIT=15*60*1000, GRACE=5*60*1000;
const copy=value=>JSON.parse(JSON.stringify(value));
export const dayKey=time=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date(time));
export function dailyQuestions(bank,figure=()=> ''){
  const specs=[['ms26-19-2-1',2],['ms26-20-17-1',2],['jnh-168586-variant-2-2',2],['jnh-168587-variant-4-1',4]];
  return specs.map(([id,points],index)=>{
    const original=bank?.questions.find(q=>q.id===id);
    if(!original||original.application||original.reviewStatus!=='verified')throw Error('案例所需真题尚未完整加载，请刷新重试。');
    const q={...copy(original),points,level:index<3?'basic':'improved',sourceQuestionId:id,sourcePart:'',diagram:figure(original)||original.diagram||''};
    q.rubric=index<2?'完全正确得2分，否则0分；不要求推导步骤。':index===2?'答案为3得1分；说明到x轴距离等于纵坐标绝对值，或写出|-3|=3，再得1分。只写正确答案3得1分，不能判0分。':'第(1)①问正确得1分；第(1)②问正确得1分；第(2)问正确列式2(a+3)-1=0得1分，求得a=-5/2再得1分。接受等价步骤，按小问独立给分。';
    if(index===2){
      const end=q.prompt.indexOf('(2)');
      if(end<0)throw Error('基础解答题的小问无法核对。');
      q.prompt=q.prompt.slice(0,end).trim();q.sourcePart='仅第（1）问';
      q.answer='3';q.explanation='点 C 的纵坐标为 −3，到 x 轴的距离为 |−3|=3。';
    }
    return q;
  });
}
export function scoreResult(q,result){
  if(result?.needsReview||!Number.isFinite(result?.score)||result.score<0||result.score>100)return {pending:true,feedback:result?.feedback||'答案待复核，请重试批改。'};
  const correct=result.score===100;
  // Objective questions are all-or-nothing; written work earns half-point steps.
  const score=correct?q.points:q.type==='solution'?Math.min(q.points-.5,Math.floor(result.score/100*q.points*2)/2):0;
  return {score,correct,feedback:result.feedback||'',assessment:result};
}
function completeQuestionSet(questions){
  return Array.isArray(questions)&&questions.length===4&&new Set(questions.map(q=>q?.id)).size===4&&questions.every((q,i)=>q?.id&&q.type===['choice','fill','solution','solution'][i]&&q.points===[2,2,2,4][i]&&q.level===(i<3?'basic':'improved')&&q.prompt&&q.rubric&&q.answer!==undefined&&(q.type!=='choice'||Array.isArray(q.options)&&q.options.length>=2&&Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length));
}
export function createDailyPractice({storage,questions=[],configurationError='',now=Date.now,active=()=>true,grade,beforeSubmit=()=>{},regenerateQuestions,yieldProgress=()=>Promise.resolve(),subject='math',unitId='math-8a-04',nodeId='coordinates',key=dailyStorageKey(unitId,nodeId),validateQuestions=completeQuestionSet,evaluateResult=scoreResult,answerLimit=500,generationMessage='已从题库选出4道同难度题目，点击开始作答后计时。'}){
  const context={subject,unitId,nodeId};
  const attemptScope=subject==='math'&&key!==DAILY_KEY?`${unitId}:${nodeId}`:nodeId;
  const initialError=configurationError||(!validateQuestions(questions)?'本知识点每日一练题组尚未配置完整，暂不能开始。':'');
  let data={version:1,attempts:[]},saved=null,error='',alive=true,busy=false,dirty=false,flushing=false,job=null,abort=null;
  let generating=false,generationAbort=null,generation={status:'idle',percent:0,message:''};
  const listeners=new Set();
  const valid=()=>{try{return alive&&active()!==false;}catch{return false;}};
  let blocked=false;
  try{
    saved=storage.getItem(key);
    if(saved){const parsed=JSON.parse(saved);if(parsed.version!==1||!Array.isArray(parsed.attempts)||parsed.attempts.some(a=>!a.id||!Array.isArray(a.questions)||!a.answers||!a.results||Object.entries(context).some(([k,v])=>a[k]!==undefined&&a[k]!==v)))throw Error('记录格式无效');data=parsed;}
  }catch{blocked=true;error='每日一练记录读取失败，原记录未覆盖，请重新打开课堂。';}
  let attempt=data.attempts.findLast(a=>['ready','running','submitted'].includes(a.status))||data.attempts.findLast(a=>a.day===dayKey(now()))||null;
  const canRegenerate=()=>valid()&&!blocked&&!busy&&!generating&&!dirty&&typeof regenerateQuestions==='function'&&attempt===data.attempts.at(-1)&&attempt?.status==='graded'&&Number.isFinite(attempt.score)&&attempt.score<6;
  const canStart=()=>valid()&&!blocked&&!busy&&!generating&&(attempt?.status==='ready'?validateQuestions(attempt.questions):!attempt&&!initialError);
  function snapshot(){
    const elapsed=attempt?.startedAt==null?0:Math.max(0,Math.min((attempt.submittedAt??now())-attempt.startedAt,LIMIT+GRACE));
    const latest=data.attempts.at(-1),marker=!dirty&&!blocked&&latest?.day===dayKey(now())&&latest.status==='graded'?latest.marker:null;
    return copy({attempt,questions:attempt?.questions||questions,elapsed,busy,generating,generation,error:error||(!attempt?initialError:''),blocked,dirty,marker,canStart:canStart(),canRegenerate:canRegenerate(),viewingHistory:!!attempt&&attempt!==data.attempts.at(-1),warning:attempt?.status==='running'&&elapsed>=LIMIT&&!attempt.warningSeen,
      history:data.attempts.filter(a=>a.id!==attempt?.id).map(a=>({id:a.id,day:a.day,round:a.round||1,status:a.status,score:a.score,elapsed:a.startedAt==null?0:(a.submittedAt??now())-a.startedAt,marker:a.marker}))});
  }
  function emit(){if(valid())for(const listener of listeners)listener(snapshot());}
  function persist(){
    if(!valid()){error='学习账号已变更，请重新打开课堂。';return false;}
    try{
      if(blocked)throw Error('原记录尚未恢复');
      if(storage.getItem(key)!==saved){blocked=true;throw Error('另一页面已更新记录，请重新打开课堂，避免覆盖');}
      // The original archive is also the durable upload queue. Versions prevent a
      // delayed request from replacing newer answers or partially completed grades.
      if(dirty&&attempt)attempt.uploadRevision=(Number.isSafeInteger(attempt.uploadRevision)?attempt.uploadRevision:0)+1;
      const next=JSON.stringify(data);storage.setItem(key,next);
      if(storage.getItem(key)!==next)throw Error('存储未确认');
      saved=next;dirty=false;error='';return true;
    }catch(e){dirty=true;error='保存未完成：'+e.message+'。当前页面的作答仍保留，请勿关闭。';return false;}
  }
  function start(){
    if(!canStart())return false;
    const at=now();
    if(attempt?.status==='ready'){
      if(!persist()){emit();return false;}
      attempt.status='running';attempt.startedAt=at;attempt.day=dayKey(at);
    }else{
      if(data.attempts.some(a=>a.day===dayKey(at)||['ready','running','submitted'].includes(a.status)))return false;
      attempt={...context,id:dayKey(at)+':'+attemptScope,day:dayKey(at),round:1,status:'running',startedAt:at,submittedAt:null,warningSeen:false,questions:copy(questions),answers:{},results:{},score:null,marker:null};
      data.attempts.push(attempt);
    }
    dirty=true;const ok=persist();emit();return ok;
  }
  async function regenerate(){
    if(!canRegenerate())return false;
    if(!persist()){generation={status:'error',percent:0,message:error};emit();return false;}
    const target=attempt;
    generating=true;generationAbort=new AbortController();
    generation={status:'running',percent:0,message:'正在准备重新选题'};emit();
    try{
      const next=await regenerateQuestions(copy(data.attempts),{signal:generationAbort.signal,onProgress:async(percent,message)=>{
        if(!valid())throw Error('学习账号已变更，选题已停止');
        generation={status:'running',percent:Math.max(generation.percent,Math.min(95,percent)),message};emit();await yieldProgress();
      }});
      if(!valid()||attempt!==target)return false;
      const oldPrompts=new Set(data.attempts.flatMap(a=>a.questions.map(q=>q.prompt)));
      if(!validateQuestions(next)||next.some(q=>oldPrompts.has(q.prompt)))throw Error('新题组校验未通过，原记录已保留。');
      // Recheck storage after asynchronous selection, before adding a new round.
      if(!persist())throw Error(error);
      const at=now(),round=data.attempts.filter(a=>a.day===dayKey(at)).length+1;
      const nextAttempt={...context,id:`${dayKey(at)}:${attemptScope}:retry-${data.attempts.length+1}`,day:dayKey(at),round,parentAttemptId:target.id,status:'ready',startedAt:null,submittedAt:null,warningSeen:false,questions:copy(next),answers:{},results:{},score:null,marker:null};
      data.attempts.push(nextAttempt);attempt=nextAttempt;dirty=true;
      if(!persist())throw Error(error);
      generation={status:'complete',percent:100,message:generationMessage};
      return true;
    }catch(e){
      if(valid()){error='重新选题未完成：'+e.message;generation={...generation,status:'error',message:error};}
      return false;
    }finally{generating=false;generationAbort=null;emit();}
  }
  function editable(){
    if(!valid()||blocked||attempt?.status!=='running')return false;
    if(!flushing&&now()>=attempt.startedAt+LIMIT+GRACE){submit(true);return false;}
    return true;
  }
  function answer(id,value){
    if(!editable())return false;
    const q=attempt.questions.find(q=>q.id===id);
    if(!q)return false;
    if(q.type==='solution'){
      if(subject!=='physics'||typeof value!=='string'||value.length>6000)return false;
    }else if(q.type==='choice'&&value!==null&&(!Number.isInteger(value)||value<0||value>=q.options.length)||q.type==='fill'&&(typeof value!=='string'||value.length>answerLimit))return false;
    attempt.answers[id]={...attempt.answers[id],value};dirty=true;persist();emit();return true;
  }
  function document(id,doc,save=true){
    if(!editable()||attempt.questions.find(q=>q.id===id)?.type!=='solution')return false;
    attempt.answers[id]={...attempt.answers[id],doc:copy(doc)};dirty=true;if(save)persist();emit();return !error;
  }
  async function assess(){
    if(!valid()||blocked||!attempt||attempt.status!=='submitted')return;
    if(busy)return job;
    if(!persist()){emit();return;}
    const target=attempt,controller=new AbortController();
    const stopped=()=>controller.signal.aborted||blocked||!valid();
    busy=true;error='';abort=controller;emit();
    job=(async()=>{
      try{
        // Four independent questions. Persist each result as it arrives, keyed by question ID.
        await Promise.all(target.questions.map(async q=>{
          if(stopped()||target.results[q.id]&&!target.results[q.id].pending)return;
          const a=target.answers[q.id];let result;
          const written=q.type==='solution'&&subject==='physics'&&typeof a?.value==='string'&&a.value.trim();
          if(!a||(q.type==='solution'?!written&&!a.doc?.pages.some(p=>p.some(s=>s.tool==='pen'&&s.points.length)):a.value==null||a.value===''))result={score:0,correct:false,feedback:'未作答'};
          else{
            try{result=evaluateResult(q,await grade(q,copy(a),controller.signal,copy(target.results[q.id]||null)));}
            catch(e){result={pending:true,feedback:'批改未完成：'+e.message};}
          }
          if(stopped())return;
          target.results[q.id]=result;dirty=true;
          if(!persist()){controller.abort();return;}
          emit();
        }));
        if(stopped()||dirty)return;
        if(target.questions.every(q=>target.results[q.id]&&!target.results[q.id].pending)){
          target.score=target.questions.reduce((sum,q)=>sum+target.results[q.id].score,0);
          target.marker=target.questions.every(q=>target.results[q.id].correct)?'good':'bad';target.status='graded';
          dirty=true;persist();
        }
      }finally{busy=false;abort=null;job=null;emit();}
    })();
    return job;
  }
  function submit(automatic=false){
    if(!valid()||blocked||!attempt)return Promise.resolve();
    if(attempt.status!=='running')return attempt.status==='submitted'?assess():Promise.resolve();
    flushing=true;try{beforeSubmit();}finally{flushing=false;}
    attempt.submittedAt=Math.min(now(),attempt.startedAt+LIMIT+GRACE);
    attempt.overtime=attempt.submittedAt-attempt.startedAt>LIMIT;attempt.automatic=automatic;attempt.status='submitted';dirty=true;
    return assess();
  }
  function tick(){
    if(!valid()){abort?.abort();generationAbort?.abort();return;}
    if(attempt?.status==='running'&&now()>=attempt.startedAt+LIMIT+GRACE){submit(true);return;}
    if(dirty&&!blocked)persist();emit();
  }
  return {snapshot,start,regenerate,answer,document,submit,retry:assess,tick,
    save(){const ok=persist();emit();return ok;},
    acknowledge(){if(attempt?.status==='running'){attempt.warningSeen=true;dirty=true;persist();emit();}},
    today(){if(!['running','submitted'].includes(attempt?.status)&&!busy&&!generating){attempt=data.attempts.findLast(a=>['ready','running','submitted'].includes(a.status))||data.attempts.findLast(a=>a.day===dayKey(now()))||null;emit();}},
    history(id){if(['running','submitted'].includes(attempt?.status)||busy||generating)return;attempt=data.attempts.find(a=>a.id===id)||attempt;emit();},
    subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);},
    destroy(){if(dirty&&!blocked)persist();alive=false;abort?.abort();generationAbort?.abort();listeners.clear();}
  };
}

// Keep case, units, exponents and measured precision intact. Leave equivalence to the grader.
const fillText=value=>String(value).trim().replace(/；/g,';').replace(/−/g,'-');
export function browserGrade(W,{subject='math',unitId='math-8a-04',nodeId='coordinates'}={}){
  return async(q,answer,signal)=>{
    if(signal.aborted)throw Error('批改已取消');
    if(q.type==='choice'){
      if(![q.answer,answer.value].every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length))throw Error('选项无效，请核对题目。');
      const correct=answer.value===q.answer;
      return {score:correct?100:0,needsReview:false,feedback:correct?'作答正确':'请核对选项。'};
    }
    if(q.type==='fill'&&['string','number'].includes(typeof q.answer)&&fillText(q.answer)&&fillText(answer.value)===fillText(q.answer)){
      return {score:100,needsReview:false,feedback:'作答正确'};
    }
    const C=W.GrowingHandwriting,A=W.GrowingHandwritingAI;
    if(!C||!A)throw Error('手写批改服务尚未加载');
    let pages;
    const studentText=subject==='physics'&&q.type==='solution'?answer.value?.trim():'';
    if(q.type==='solution'&&(answer.doc||!studentText)){
      if(!C.validate(answer.doc))throw Error('原稿格式无效，作答已保留');
      if(answer.doc.subject!==subject||answer.doc.unitId!==unitId)throw Error('原稿所属学科或单元不一致，请核对原稿。');
      if(dailyPrompt(answer.doc)!==dailyPrompt(q))throw Error('原稿与当前题目不一致，请核对原稿。');
      const canvas=W.document.createElement('canvas');canvas.width=C.WIDTH;canvas.height=C.HEIGHT;
      const hasInk=answer.doc.photos?.some(Boolean)||answer.doc.pages.some(strokes=>{C.draw(canvas,strokes);return canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.some((n,i)=>i%4===3&&n>20);});
      if(!hasInk&&!studentText)return {score:0,needsReview:false,feedback:'未留下可见的手写答案。'};
      pages=hasInk?await A.answerPages(answer.doc):A.textPages(studentText);
    }else pages=A.textPages(answer.value);
    const controller=new AbortController(),cancel=()=>controller.abort();signal.addEventListener('abort',cancel,{once:true});
    const timer=setTimeout(cancel,100000);
    try{
      if(signal.aborted)throw Error('批改已取消');
      const questionImage=await W.GrowingMathSourceFigures?.questionImage(q);
      if(controller.signal.aborted)throw Error('批改等待超时或已取消');
      return await A.request({subject,unitId,nodeIds:[nodeId],prompt:q.prompt,pages,questionImage,...(studentText?{studentText}:{}),
        reference:`参考答案：${q.answer}\n${q.explanation}\n本题满分${q.points}分。评分细则：${q.rubric}\n请先按细则计算实际得分，再换算为百分制返回（实际得分÷本题满分×100），四项分数之和必须等于百分制总分。仅批改本题，摘选小问以当前题干为准。`},controller.signal);
    }finally{clearTimeout(timer);signal.removeEventListener('abort',cancel);}
  };
}
