/* Account-scoped attempts for source exercises. Review drafts never overwrite application scores. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./math-source-review.js'),require('../../../../../../platform-web/trial-question-reset.js'));else root.GrowingMathSourceSession=factory(root.GrowingMathSourceReview,root.GrowingTrialQuestionReset);})(globalThis,(R,Reset)=>{
 'use strict';
 const KEY='growing-math-lessons-v1';
 function create({storage,unit,bank,tools,reviewQuestions=[],now=()=>Date.now(),active=()=>true}){
  const allQuestions=bank.questions.concat(reviewQuestions);
  R.validateBank({...bank,questions:allQuestions});
  const KEY=bank.subject==='english'?'growing-english-source-lessons-v1':bank.subject==='physics'?'growing-physics-lessons-v1':'growing-math-lessons-v1';
  const ids=new Set(allQuestions.map(q=>q.id));
  function read(){
   if(active()===false)throw Error('学习账号已变更，请重新进入课堂');
   const data=JSON.parse(storage.getItem(KEY)||'null')||{version:1,topics:{}};
   if(data.version!==1||!data.topics||Array.isArray(data.topics))throw Error('原学习存档无法读取，未执行替换');
   if(Object.values(data.topics).some(r=>r!==null&&(typeof r!=='object'||Array.isArray(r)||typeof r.draft!=='string'||!Array.isArray(r.self)||!Array.isArray(r.attempts))))throw Error('知识点存档无法读取，未执行替换');
   return data;
  }
  function write(data){if(active()===false)throw Error('学习账号已变更');storage.setItem(KEY,JSON.stringify(data));}
  // The version is a permanent tombstone for the replaced curriculum. Cleanup is
  // enabled only after all ten questions per topic pass bank validation.
  let data=read();
  if(data.sourcePractice?.[unit]?.revision!==bank.revision){
   if(bank.preserveHistory){
    // Additive packs keep legacy evidence and other units intact.
   }else if(bank.variableCount){
    if(!Reset||bank.revision!==Reset.VERSION||!Reset.UNITS.includes(unit))throw Error('试点清理规则尚未加载');
    data=JSON.parse(Reset.sanitize(KEY,JSON.stringify(data)).value);
   }else{
    for(const id of bank.nodes)delete data.topics[id];
    if(data.tools)data.tools=tools.reset(tools.restore(data.tools),bank.nodes);
    if(data.pomodoro)delete data.pomodoro[unit];
   }
   const legacy=bank.preserveHistory?{legacyTopics:Object.fromEntries(bank.nodes.filter(id=>data.topics[id]).map(id=>[id,JSON.parse(JSON.stringify(data.topics[id]))])),...(data.sourcePractice?.[unit]?{previousSourcePractice:data.sourcePractice[unit]}:{})}:{};
   data.sourcePractice={...data.sourcePractice,[unit]:{revision:bank.revision,review:R.empty(),scopes:{},...legacy}};
   write(data);
  }
  function state(){const data=read(),value=data.sourcePractice?.[unit];if(value?.revision!==bank.revision)throw Error('题库版本已变更，请刷新课堂');return {data,value};}
  function change(fn){const {data,value}=state();const result=fn(value,data);write(data);return result;}
  function scope(key,questions){
   if(!key||!questions.every(q=>ids.has(q.id)))throw Error('练习题目不属于当前单元');
   const {value}=state(),old=value.scopes[key];
   if(old){if(JSON.stringify(old.ids)!==JSON.stringify(questions.map(q=>q.id)))throw Error('本轮题目已固定，请继续当前题组');return old;}
   return change(s=>s.scopes[key]={ids:questions.map(q=>q.id),drafts:{},createdAt:now()});
  }
  function patch(key,id,values){return change(s=>{const t=s.scopes[key];if(!t?.ids.includes(id))throw Error('题目不在当前轮');const old=t.drafts[id]||{};t.drafts[id]={...old,...values,editedAt:now(),result:null};});}
  function draft(key,id,choice){return patch(key,id,{choice});}
  function help(key,id){
   const {value}=state(),t=value.scopes[key];if(!t?.ids.includes(id))throw Error('题目不在当前轮');
   const r=t.drafts[id]?.result,history=value.review.questions[id],incorrect=r&&!r.unanswered&&!r.needsReview&&!(r.type==='solution'&&r.score===null)?!r.passed:history?.lastVerdict==='incorrect';
   const questionInteraction=['math','physics'].includes(bank.subject||'math'),threshold=questionInteraction&&/^(application|review):/.test(key)?2:questionInteraction&&key.startsWith('bank:')?3:0;
   if((bank.subject||'math')==='math'&&key.startsWith('bank:')?!R.answerUnlocked(history):threshold?(history?.wrongCount||0)<threshold:incorrect&&(history?.wrongCount||0)<3)return;
   return change(s=>{const t=s.scopes[key];t.drafts[id]={...t.drafts[id],assisted:true};});
  }
  function submit(key,questions,items,{mode='application',roundId=null,partial=false}={}){
   if(!questions.length)throw Error('题组至少需要一道有效题目');
   if(items.length!==questions.length||items.some((item,i)=>item.id!==questions[i].id))throw Error('评分题目与当前轮不一致');
   return change((s,data)=>{
    const t=s.scopes[key],questionIds=questions.map(q=>q.id);
    const validPartial=partial&&['math','physics'].includes(bank.subject||'math')&&mode==='bank'&&key.startsWith('bank:')&&questionIds.length===1&&t?.ids.includes(questionIds[0]);
    if(!t||(partial?!validPartial:JSON.stringify(t.ids)!==JSON.stringify(questionIds)))throw Error('评分题组已变更');
    const before=R.wrongIds(s.review,bank.questions).length,at=now();let changed=false;
    for(const item of items){
     const d=t.drafts[item.id]||{},verdict=item.unanswered?'unanswered':item.needsReview||item.type==='solution'&&item.score===null?'pending':item.passed?'correct':'incorrect';
     const signature=JSON.stringify([item.choice??null,item.text??null,item.key??null,item.revision??null,item.at??null,verdict]);
     // Older signatures included assistance. Viewing a hint/solution is not a new answer.
     const sameSubmission=[signature,signature.slice(0,-1)+',true]',signature.slice(0,-1)+',false]'].includes(d.submittedSignature);
     if(!sameSubmission){
      changed=true;
      s.sequence=(s.sequence||0)+1;
      const eventId=item.type==='solution'&&item.key&&item.at?'original:'+item.key+':'+item.revision+(bank.subject==='english'?':'+item.at:''):key+':'+item.id+':'+s.sequence;
      s.review=R.applyAttempt(s.review,item.id,{id:eventId,at,verdict,mode,roundId,assisted:d.assisted});
      t.drafts[item.id]={...d,result:{...item,assisted:!!d.assisted},submittedSignature:signature};
     }else if(!d.result||!!d.result.assisted!==!!d.assisted){
      changed=true;t.drafts[item.id]={...d,result:{...item,assisted:!!d.assisted},submittedSignature:signature};
     }
    }
    if(mode==='application'&&changed){
     if((!bank.variableCount&&questions.length!==10)||new Set(questions.map(q=>q.topic)).size!==1)throw Error('应用练习必须对应一个知识点的完整题组');
     const expected=bank.questions.filter(q=>q.topic===questions[0].topic&&q.application);
     if(JSON.stringify(expected.map(q=>q.id))!==JSON.stringify(questions.map(q=>q.id)))throw Error('应用练习题组不完整');
     const topic=questions[0].topic,record=data.topics[topic]||{draft:'',seen:false,self:[],attempts:[]};
     const round={version:2,bankRevision:bank.revision,topic,total:questions.length,at:new Date(at).toISOString(),items:items.map(item=>({...item,assisted:!!t.drafts[item.id]?.assisted}))};
     const previous=record.practiceBestRound;
     data.topics[topic]={...record,sourceRevision:bank.revision,practiceMode:'round',practiceRound:round,practiceBestRound:previous?.bankRevision===bank.revision&&previous.items.filter(i=>i.passed).length>items.filter(i=>i.passed).length?previous:round};
     if(changed&&tools){const learning=tools.restore(data.tools);tools.log(learning,topic,{kind:'practice',correct:items.filter(i=>i.passed).length,total:questions.length},at);data.tools=learning;}
    }
    return {added:R.wrongIds(s.review,bank.questions).length>before,items:items.map(i=>({...i,assisted:!!t.drafts[i.id]?.assisted}))};
   });
  }
  function snapshot(key){
   const {value}=state(),t=value.scopes[key],wrongIds=R.wrongIds(value.review,bank.questions);
   // The shared paper assigns practice, never a fabricated attempt or grade.
   for(const q of reviewQuestions){
    const last=value.review.questions[q.id]?.attempts?.at(-1);
    if(last?.verdict!=='correct'||last.assisted)wrongIds.push(q.id);
   }
   return {review:value.review,scope:t,wrongIds};
  }
  function group(name,questions){
   const list=questions.map(q=>q.id);if(!list.every(id=>ids.has(id)))throw Error('题库筛选范围不符');
   const existing=state().value.groups?.[name];if(existing&&JSON.stringify(existing.ids)===JSON.stringify(list))return existing.key;
   // Keep the original scope and its handwritten document keys as paper items enter or leave.
   if(existing&&name.startsWith('wrong:')&&reviewQuestions.length){
    const regular=ids=>ids.filter(id=>!reviewQuestions.some(q=>q.id===id));
    if(JSON.stringify(regular(existing.ids))===JSON.stringify(regular(list)))return change(s=>{
     s.groups[name].ids=list;
     if(s.scopes[existing.key])s.scopes[existing.key].ids=list;
     return existing.key;
    });
   }
   return change(s=>{s.sequence=(s.sequence||0)+1;const key='bank:'+unit+':'+s.sequence;s.groups={...s.groups,[name]:{key,ids:list}};return key;});
  }
  function select(options){return R.selectReview(bank.questions,state().value.review,options);}
  function reset(){return change((s,data)=>{for(const id of bank.nodes)delete data.topics[id];if(data.tools)data.tools=tools.reset(tools.restore(data.tools),bank.nodes);if(data.pomodoro)delete data.pomodoro[unit];s.review=R.empty();s.scopes={};s.groups={};});}
  return {scope,draft,patch,help,submit,snapshot,group,select,read,reset,reviewQuestions,answerUnlocked:(id,review=state().value.review)=>R.answerUnlocked(review.questions[id])};
 }
 return {KEY,create};
});
