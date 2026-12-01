/* Deterministic classroom goals; estimates organize work, never award mastery. */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.GrowingCoursePomodoroPlan=factory();
})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const clean=value=>String(value||'').replace(/\s+/g,' ').trim();
 function order(chapter){
  const nodes=new Map(chapter.nodes.map(n=>[n.id,n])),done=new Set(),pending=new Set(),result=[];
  function visit(n){
   if(done.has(n.id))return;
   if(pending.has(n.id))throw Error('知识点先修关系存在循环，请先核对课程');
   pending.add(n.id);
   for(const edge of chapter.edges||[])if(edge.to===n.id&&nodes.has(edge.from))visit(nodes.get(edge.from));
   pending.delete(n.id);done.add(n.id);result.push(n);
  }
  chapter.nodes.forEach(visit);return result;
 }
 function build(chapter,subject,questionsForNode,{legacy=false}={}){
  if(!['math','physics'].includes(subject))throw Error('番茄计划暂不支持此学科');
  if(!chapter||!chapter.id?.startsWith(subject+'-')||!Array.isArray(chapter.nodes)||!chapter.nodes.length||typeof questionsForNode!=='function')throw Error('单元内容未完整加载，暂不能安排番茄');
  if(chapter.nodes.some(n=>!n.id||!n.title)||new Set(chapter.nodes.map(n=>n.id)).size!==chapter.nodes.length)throw Error('单元知识点信息不完整');
  if(!legacy&&(chapter.bankRevision||chapter.nodes.some(n=>questionsForNode(n,subject)?.[0]?.bankRevision)))return sourcePlans(chapter,questionsForNode);
  const nodes=order(chapter),byId=new Map(nodes.map(n=>[n.id,n])),bank=new Map(),allIds=new Set(),work=[];
  const task=(kind,n,title,goal,tab,questionIds,minutes)=>({kind,nodeId:n.id,title,goal,tab,questionIds,minutes});
  const questionMinutes=q=>q.type==='solution'?(q.level==='comprehensive'?(legacy?10:8):(legacy?8:6)):q.level==='improved'?(legacy?3:2):(legacy?2:1);
  function practice(n,qs,group){
   const numbers=group.map(q=>qs.indexOf(q)+1);
   return task('practice',n,n.title+' · 第 '+numbers.join('、')+' 题','完成第 '+numbers.join('、')+' 题并订正通过；说明理由'+(subject==='physics'?'，写清适用条件与单位。':'。'),'practice',group.map(q=>q.id),group.reduce((sum,q)=>sum+questionMinutes(q),0));
  }
  for(const n of nodes){
   const qs=questionsForNode(n,subject);
   if(!Array.isArray(qs)||qs.length!==10||qs.some(q=>!q.id||allIds.has(q.id))||new Set(qs.map(q=>q.id)).size!==10)throw Error('“'+n.title+'”的十题练习不完整或题号重复');
   qs.forEach(q=>allIds.add(q.id));bank.set(n.id,qs);
   const steps=(n.steps||[]).map(clean).filter(Boolean),point=steps[0]||clean(n.criterion)||clean(n.review)||n.title;
   const study=Math.min(12,5+steps.length+Math.floor(clean(n.example).length/160));
   work.push(task('learn',n,'理解 · '+n.title,'结合讲解与例子说明：'+point,'learn',[],study));
   work.push(task('recall',n,'复述 · '+n.title,'合上讲解，说明“'+n.title+'”的条件、方法并举例；有效评分至少 8 分且无核心错误。','recall',[],legacy?4:3));
   let group=[],minutes=0;
   function flush(){if(!group.length)return;work.push(practice(n,qs,group));group=[];minutes=0;}
   for(const q of qs){
    // Short concept choices are grouped; written reasoning keeps a separate time allowance.
    const duration=questionMinutes(q);
    if(q.type==='solution'){flush();group=[q];minutes=duration;flush();continue;}
    if(group.length===(legacy?3:6)||minutes+duration>6)flush();
    group.push(q);minutes+=duration;
   }
   flush();
  }
  const plans=[],taught=[],assigned=new Set();
  function review(n,minutes,entry=false){
   const choices=bank.get(n.id).filter(q=>q.type!=='solution'&&assigned.has(q.id));
   const ids=choices.length?[choices[0].id,...(legacy&&choices.length>1?[choices.at(-1).id]:[])]:[];
   const point=clean(n.steps?.[0]||n.criterion||n.review||n.title);
   return task('review',n,(entry?'入门回忆 · ':'复习 · ')+n.title,entry?'先尝试回忆并口述：'+point+'；不确定的地方对照讲解补齐。':ids.length?'重新作答指定旧题并订正通过，回忆“'+n.title+'”的条件与易错点。':'合上讲解重新说明：'+point+'；复述评分至少 8 分且无核心错误。',entry?'learn':ids.length?'practice':'recall',ids,minutes);
  }
  function push(tasks,recap=false){
   const index=plans.length,id=chapter.id+(legacy?':p1:':':p2:')+(index+1),focus=tasks.filter(t=>t.kind!=='review'),names=[...new Set((focus.length?focus:tasks).map(t=>byId.get(t.nodeId).title))];
   const title=(recap?'综合复习 · ':'')+names.join('、');
   function questionRange(group,nodeId){
    const qs=bank.get(nodeId),numbers=group.flatMap(t=>t.questionIds).map(id=>qs.findIndex(q=>q.id===id)+1).sort((a,b)=>a-b),ranges=[];
    for(let i=0;i<numbers.length;i++){const start=numbers[i];while(i+1<numbers.length&&numbers[i+1]===numbers[i]+1)i++;ranges.push(start===numbers[i]?String(start):start+'–'+numbers[i]);}
    return ranges.join('、');
   }
   const goals=[...new Set(focus.map(t=>t.nodeId))].map(nodeId=>{
    const group=focus.filter(t=>t.nodeId===nodeId),name='“'+byId.get(nodeId).title+'”',numbers=questionRange(group,nodeId),explain=group.some(t=>t.kind==='learn'||t.kind==='recall');
    return (explain?'说明'+name+'的条件与方法':'运用'+name)+(numbers?'，完成第 '+numbers+' 题并订正':'');
   });
   const goal=focus.length?'先复习，再'+goals.join('；')+'。'+(recap?'最后回顾本单元重点。':''):'回顾“'+names[0]+'”'+(names.length>1?'等 '+names.length+' 个知识点':'')+'，完成 '+tasks.reduce((sum,t)=>sum+t.questionIds.length,0)+' 道复习题并订正。';
   plans.push({id,title,goal,minutes:tasks.reduce((sum,t)=>sum+t.minutes,0),recap,tasks:tasks.map((t,i)=>({...t,id:id+':task:'+(i+1)}))});
  }
  while(work.length){
   // Alternate the immediately preceding content with an earlier topic for spaced recall.
   const previous=taught.length?(plans.length%2?taught.at(-1):taught[Math.floor(plans.length/2)%taught.length]):nodes[0];
   const reviewMinutes=legacy?4:2,tasks=[review(previous,reviewMinutes,!taught.length)];let budget=25-reviewMinutes;
   while(work.length){
    const next=work[0];
    if(next.minutes<=budget){tasks.push(work.shift());budget-=next.minutes;continue;}
    if(!legacy&&next.kind==='practice'&&next.questionIds.length>1){
     const n=byId.get(next.nodeId),qs=bank.get(n.id),group=next.questionIds.map(id=>qs.find(q=>q.id===id));let count=0,used=0;
     while(count<group.length&&used+questionMinutes(group[count])<=budget)used+=questionMinutes(group[count++]);
     if(count){tasks.push(practice(n,qs,group.slice(0,count)));work[0]=practice(n,qs,group.slice(count));}
    }
    break;
   }
   push(tasks);
   for(const t of tasks){if(t.kind==='learn'&&!taught.some(n=>n.id===t.nodeId))taught.push(byId.get(t.nodeId));if(t.kind==='practice')t.questionIds.forEach(id=>assigned.add(id));}
  }
  // Reuse spare time in the last round before adding a full-unit recap round.
  if(legacy){for(let i=0;i<nodes.length;i+=5)push(nodes.slice(i,i+5).map(n=>review(n,4)),true);}
  else{
   const recap=nodes.map(n=>review(n,2)),last=plans.pop();
   let tasks=last.tasks.map(({id,...task})=>task),minutes=last.minutes;
   while(recap.length){
    if(minutes+recap[0].minutes>25){push(tasks,tasks.some(t=>t.recap));tasks=[];minutes=0;}
    const next={...recap.shift(),recap:true};tasks.push(next);minutes+=next.minutes;
   }
   if(tasks.length)push(tasks,true);
  }
  return plans;
 }
 function sourcePlans(chapter,questionsForNode){
  const nodes=order(chapter),work=[],plans=[];
  for(const n of nodes){
   const qs=questionsForNode(n);if(!chapter.variableCount&&qs.length!==10||qs.some(q=>!Number.isFinite(q.minutes)||q.minutes<=0||q.minutes>20))throw Error('原资料题量或预计用时不完整');
   work.push({nodeId:n.id,kind:'learn',tab:'learn',title:'理解 · '+n.title,goal:'阅读讲解，说明条件与方法。',questionIds:[],minutes:8});
   work.push({nodeId:n.id,kind:'recall',tab:'recall',title:'复述 · '+n.title,goal:'独立复述并用例子说明，有效评分至少 8 分。',questionIds:[],minutes:3});
   qs.forEach((q,i)=>work.push({nodeId:n.id,kind:'practice',tab:'practice',title:n.title+' · 第 '+(i+1)+' 题',goal:'完成本题，保留步骤并检查答案。未做完保存后顺延。',questionIds:[q.id],minutes:q.minutes}));
  }
  function push(tasks,title,recap=false){const id=chapter.id+':source1:'+(plans.length+1);plans.push({id,title,goal:recap?'20 分钟复习已学知识点，预留 5 分钟订正。':'约 5 分钟复习，再按预计用时推进学习与练习。',minutes:25,recap,tasks:tasks.map((t,i)=>({...t,id:id+':task:'+(i+1),planId:id}))});}
  const review=(nodeId,minutes)=>({nodeId,kind:'review',tab:'practice',title:'错题优先复习',goal:'独立作答本轮固定题组。未做完保留答案，不记为错题。',questionIds:[],minutes});
  while(work.length){const first=work[0],tasks=[review(first.nodeId,5)];let used=5;while(work.length&&used+work[0].minutes<=25){const t=work.shift();tasks.push(t);used+=t.minutes;}if(tasks.length===1)throw Error('单题预计用时超出本轮预算');push(tasks,nodes.find(n=>n.id===first.nodeId).title);}
  // Dedicated 20-minute review rounds prevent longer mistakes from being starved
  // by five-minute reviews; the final five minutes are reserved for corrections.
  for(const n of nodes)push([review(n.id,20),{nodeId:n.id,kind:'review',tab:'learn',title:'核对与订正',goal:'核对本轮错误，记录需要重新独立完成的题目。',questionIds:[],minutes:5,correction:true}],'专项复习 · '+n.title,true);
  return plans;
 }
 // One recommendation at a time. The controller persists this plan when a round starts.
 function recommend(chapter,bank,{review={questions:{}},scopes={},recallPassed={},nodeId,sequence=1,now=Date.now()}={}){
  const nodes=order(chapter),size=10;
  function needs(n){
   const qs=bank.questions.filter(q=>q.application&&q.topic===n.id),drafts=scopes['application:'+n.id]?.drafts||{};
   const fresh=[],retry=[];
   for(const q of qs){
    const row=review.questions[q.id],last=row?.attempts.at(-1),result=drafts[q.id]?.result;
    if((result?.needsReview||result?.type==='solution'&&result.score===null&&!result.unanswered)&&last?.mode!=='review'){fresh.push(q);continue;}
    if(!last){fresh.push(q);continue;}
    if(last.verdict==='incorrect'||last.assisted||row.wrongCount>0&&row.independentRounds.length<2&&row.nextReviewAt<=now)retry.push(q);
   }
   return {n,qs,fresh,retry,recall:!recallPassed[n.id]};
  }
  const all=nodes.map(needs),focus=all.find(x=>x.n.id===nodeId)||all.find(x=>x.recall||x.fresh.length||x.retry.length);
  if(!focus)return null;
  const {n,fresh,retry}=focus,id=chapter.id+':adaptive1:'+sequence,tasks=[];
  const add=(kind,title,questionIds=[],goal='')=>tasks.push({id:id+':task:'+(tasks.length+1),planId:id,nodeId:n.id,kind,tab:kind==='recall'?'recall':'practice',title,goal,questionIds});
  if(focus.recall)add('recall','费曼复述 · '+n.title,[],'用自己的话讲清概念并举例；有效评分至少 8 分且无核心错误。');
  const revisions=retry.slice(0,fresh.length?Math.min(2,size):size),practice=fresh.slice(0,size-revisions.length);
  if(revisions.length)add('review','独立重做 · '+revisions.length+' 题',revisions.map(q=>q.id),'针对实际错题或曾借助答案的题目，重新独立作答。');
  if(practice.length)add('practice','应用练习 · '+practice.length+' 题',practice.map(q=>q.id),'继续尚未完成的题目；待批改结果不视为答错。');
  if(!tasks.length&&focus.qs.length)add('review','巩固练习 · '+Math.min(size,focus.qs.length)+' 题',focus.qs.slice(0,size).map(q=>q.id),'独立检验已学知识。');
  if(!tasks.length)return null;
  const questionCount=tasks.reduce((sum,t)=>sum+t.questionIds.length,0);
  const goal=focus.recall?'讲清“'+n.title+'”'+(questionCount?'，并用 '+questionCount+' 道练习检验。':'，补充尚未讲清的概念。'):'继续运用“'+n.title+'”，完成 '+questionCount+' 道练习与必要订正。';
  return {id,adaptive:true,title:n.title,goal,minutes:25,tasks};
 }
 function outcomes(plan,round){
  const items=round?.items||[],summary=[];
  const tasks=plan.tasks.map(t=>{
   if(t.kind==='recall'){
    const item=items.find(i=>i.id==='recall:'+t.nodeId&&i.status==='graded'),done=!!item,passed=done&&item.score>=8&&item.passed===true;
    const outcome=done?'已复述 '+item.score+'/10 · '+(passed?'达标':'需补充'):'待复述';
    if(done)summary.push(outcome);
    return {...t,done,passed,outcome};
   }
   const results=t.questionIds.map(id=>items.find(i=>i.questionId===id)),answered=results.filter(Boolean).length,pending=results.filter(i=>i&&['submitted','pending'].includes(i.status)).length,correct=results.filter(i=>i&&['correct','corrected'].includes(i.status)&&!i.assisted).length;
   const done=answered===t.questionIds.length&&!pending,passed=correct===t.questionIds.length;
   const outcome='已作答 '+answered+'/'+t.questionIds.length+' · 独立答对 '+(answered?correct+'/'+answered:'0 题')+(pending?' · 待批改 '+pending:'');
   if(answered)summary.push(t.title+'：'+outcome);
   return {...t,done,passed,outcome};
  });
  const done=tasks.filter(t=>t.done).length;
  return {...plan,tasks,done,total:tasks.length,status:done===tasks.length?'completed':round?'learning':'pending',canStart:!round,attempts:round?1:0,summary,continuation:false};
 }
 return {build,recommend,outcomes};
});
