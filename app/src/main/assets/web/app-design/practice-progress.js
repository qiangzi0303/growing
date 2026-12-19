/* Keep old three-question evidence separate from the expanded application round. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.GrowingPracticeProgress=factory();})(globalThis,()=>{
  'use strict';
  const valid=p=>p&&p.version===1&&p.total===10&&Number.isInteger(p.best)&&p.best>=0&&p.best<=10;
  // December physics review. Unit membership comes from the curriculum.
  const physicsReview=new Set([
    'phy-spectrum','phy-mirror','phy-reflection', // 17, 21, 24
    'phy-refraction','phy-focus','phy-imaging','phy-applications', // 8, 17, 24, 29
    'phy-temperature','phy-cooling','phy-evaporation','phy-boiling','phy-melting', // 25–28
    'phy-length','phy-time','phy-speed','phy-uniform','phy-average' // 12, 13, 15, 22, 23, 29
  ]);
  const validPhysicsGrade=g=>g&&Number.isInteger(g.score)&&g.score>=0&&g.score<=10&&Array.isArray(g.criticalErrors)&&g.criticalErrors.every(x=>typeof x==='string')&&typeof g.feedback==='string';
  // December math review. Only curriculum IDs, no student answers or scores.
  const mathReview=new Set([
    'perp-bisector','isosceles', // 4, 15, 24
    'square-root','pyth-apply','line-model', // 9, 16/25, 23
    'factor-concept','factor', // 3, 6
    'radical-multiply','radical-add' // 17
  ]);
  const physicsNeedsReview=(id,record)=>physicsReview.has(id)&&reviewPending(id,record,validPhysicsGrade);
  const mathNeedsReview=(id,record)=>mathReview.has(id)&&reviewPending(id,record,
    (typeof module==='object'&&module.exports?require('./math-feedback.js'):globalThis.GrowingMathFeedback)?.validGrade);
  function reviewPending(id,record,validGrade){
    const attempts=Array.isArray(record?.attempts)?record.attempts:[];
    if(!validGrade||!attempts.filter(validGrade).slice(-20).some(g=>g.score>=8&&!g.criticalErrors.length))return true;
    const round=record.practiceRound;
    if(round&&(round.version===2?round.topic!==id:round.items?.[0]?.id!==id+'-application-1'))return true;
    return !result(record).passed;
  }
  function result(record){
    if(record?.sourceRevision==='jnh-thermal-20261201-v1'&&record.practiceRound?.bankRevision===record.sourceRevision)return result({...record,sourceRevision:null,practiceSet:undefined});
    if(record?.practiceSet!==undefined){
      const set=record.practiceSet,items=record.practiceRound?.items;
      if(!Array.isArray(set)||set.length!==10||set.some(s=>typeof s!=='string')||items&&set.some((s,i)=>s!==(items[i]?.sourceKey||''))||!items&&set.some(Boolean))return {score:0,total:10,passed:false,legacy:false};
    }
    if(record?.practiceRound!==undefined){const p=record.practiceRound,items=round(p)?p.items:[],score=items.filter(q=>q.passed).length,total=p?.version===2&&Number.isInteger(p.total)&&p.total>0?p.total:10;return {score,total,passed:items.length===total&&score===total,legacy:false};}
    if(record?.sourceRevision==='jiangnanhui-trial-20261130-v1')return {score:0,total:0,passed:false,legacy:false};
    if(record?.practicePhoto!==undefined){
      const p=record.practicePhoto,items=photo(p)?p.items:[],score=items.length?items.reduce((n,q)=>n+(q.score??0),0)/items.length:0;
      return {score,total:100,passed:items.length>0&&items.every(q=>q.score!==null&&q.score>=80&&q.passed!==false),legacy:false};
    }
    if(record?.practice10!==undefined){const score=valid(record.practice10)?record.practice10.best:0;return {score,total:10,passed:score===10,legacy:false};}
    if(Array.isArray(record?.exams)){const exams=record.exams.filter(e=>e?.real===false&&Number.isInteger(e.total)&&e.total>0&&Number.isInteger(e.correct)&&e.correct>=0&&e.correct<=e.total),score=Math.max(0,...exams.map(e=>e.correct/e.total*100));return {score,total:100,passed:score===100,legacy:true};}
    const score=Number.isInteger(record?.bestQuiz)&&record.bestQuiz>=0&&record.bestQuiz<=3?record.bestQuiz:0;
    return {score,total:3,passed:score===3,legacy:true};
  }
  function choices(value){return Object.fromEntries(Object.entries(value&&typeof value==='object'&&!Array.isArray(value)?value:{}).filter(([id,v])=>id.length<=120&&Number.isInteger(v)&&v>=0&&v<4).slice(0,10));}
  function round(p){
    if(p?.version===2){
      const B=typeof module==='object'&&module.exports?require('./trial-source-bank.js'):globalThis.GrowingTrialSourceBank,N=typeof module==='object'&&module.exports?require('./math-source-bank.js'):globalThis.GrowingMathSourceBank,bank=B?.forNode(p.topic),source=bank?.revision===p.bankRevision;
      let qs=(source?bank.questions.filter(q=>q.topic===p.topic&&q.application):N?.questions(p.topic))||[];
      // An additive pack keeps the complete installed round valid. Arbitrary
      // subsets of either the installed or expanded round are still rejected.
      const previous=source?(bank.diagnosticQuestions||[]).filter(q=>q.topic===p.topic&&q.application):[];
      if(previous.length&&Array.isArray(p.items)&&p.items.length===previous.length&&p.items.every((item,i)=>item?.id===previous[i].id))qs=previous;
      if(p.bankRevision!==(source?bank.revision:N?.revision)||!qs.length||p.total!==qs.length||!source&&qs.length!==10||!Array.isArray(p.items)||p.items.length!==qs.length||!Number.isFinite(Date.parse(p.at)))return false;
      return p.items.every((item,i)=>{
        const q=qs[i];if(!item||item.id!==q.id||item.type!==q.type||typeof item.passed!=='boolean'||item.assisted!==undefined&&typeof item.assisted!=='boolean')return false;
        if(item.unanswered)return item.passed===false;
        if(item.needsReview&&item.passed)return false;
        if(q.type==='choice')return Number.isInteger(item.choice)&&item.choice>=0&&item.choice<q.options.length&&item.passed===(item.choice===q.answer);
        if(q.type==='multiple'){const values=item.choice;return Array.isArray(values)&&values.length>0&&new Set(values).size===values.length&&values.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length)&&item.passed===(values.length===q.answer.length&&values.every(i=>q.answer.includes(i)));}
        if(q.type==='fill'){const A=typeof module==='object'&&module.exports?require('./math-source-answer.js'):globalThis.GrowingMathSourceAnswer;if(typeof item.text!=='string'||!item.text||item.text.length>300||!A)return false;const graded=A.check(q,item.text);return item.passed===graded.passed&&(graded.verdict!=='pending'||item.needsReview===true);}
        return photo({version:2,total:1,items:[{...item,id:'round-application-1'}]})&&(!item.passed||item.score>=80);
      });
    }
    if(p?.version!==1||p.total!==10||typeof p.at!=='string'||!Number.isFinite(Date.parse(p.at))||!Array.isArray(p.items)||p.items.length!==10||typeof p.items[0]?.id!=='string'||!p.items[0].id.endsWith('-application-1'))return false;
    const topic=p.items[0].id.replace(/-application-1$/,'');
    return p.items.every((q,i)=>q&&q.id===topic+'-application-'+(i+1)&&typeof q.passed==='boolean'&&(q.unanswered===true
      ?q.type===(i<8?'choice':'solution')&&q.passed===false&&q.choice==null&&q.score==null&&q.key===undefined
      :i<8
      ?q.type==='choice'&&Number.isInteger(q.choice)&&q.choice>=0&&q.choice<4
      :q.type==='solution'&&photo({version:2,total:1,items:[{...q,id:'round-application-1'}]})&&/^growing-handwriting-v1:[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(q.key)&&Number.isInteger(q.revision)&&q.revision>=0&&typeof q.at==='string'&&Number.isFinite(Date.parse(q.at))&&(!q.passed||q.score!==null&&q.score>=80)));
  }
  function photo(p){const total=p?.version===1?10:p?.version===2&&Number.isInteger(p.total)&&p.total>0&&p.total<=100?p.total:0;return total>0&&Array.isArray(p.items)&&p.items.length===total&&new Set(p.items.map(q=>q?.id)).size===total&&p.items.every((q,i)=>q&&typeof q.id==='string'&&q.id.endsWith('-application-'+(i+1))&&(q.passed===undefined||typeof q.passed==='boolean')&&(q.score===null||Number.isInteger(q.score)&&q.score>=0&&q.score<=100&&/^growing-handwriting-v1:[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(q.key)&&Number.isInteger(q.revision)&&q.revision>=0&&typeof q.at==='string'&&Number.isFinite(Date.parse(q.at))));}
  function mastery(record){
    const attempts=(Array.isArray(record?.attempts)?record.attempts:[]).filter(a=>a&&typeof a.score==='number'&&Number.isFinite(a.score)&&a.score>=0&&a.score<=10&&typeof a.feedback==='string'&&Array.isArray(a.criticalErrors)&&a.criticalErrors.every(v=>typeof v==='string'));
    const latest=attempts.at(-1),feynman=latest&&!latest.criticalErrors.length?latest.score*10:0,q=result(record),application=q.total?q.score/q.total*100:0;
    return {feynman,application,score:Math.round((feynman*.3+application*.7)*10)/10};
  }
  function fraction(record,historical=false){const attempts=(Array.isArray(record?.attempts)?record.attempts:[]).filter(a=>a?.valid===true).map(a=>({...a,feedback:a.feedback??a.comment??'',criticalErrors:a.criticalErrors||[]})),r=mastery({...record,attempts});if(!attempts.length&&historical){r.feynman=100;r.score=Math.round((30+r.application*.7)*10)/10;}return r;}
  const mistakeKey=item=>JSON.stringify([item.id,item.sourceKey||'']);
  const scored=item=>item&&!item.unanswered&&!item.needsReview&&typeof item.passed==='boolean'&&!(item.type==='solution'&&item.score===null);
  function mistakes(record,items){
    const next={...record?.practiceMistakes};
    for(const item of [...(round(record?.practiceRound)?record.practiceRound.items.filter(item=>!Object.hasOwn(next,mistakeKey(item))):[]),...(items||[])]){
      if(!scored(item))continue;
      const key=mistakeKey(item),old=next[key],signature=JSON.stringify(item.type==='choice'?[item.choice,item.gradeId||null]:[item.key,item.revision,item.at]);
      if(old?.signature===signature)continue;
      next[key]={count:(Number.isInteger(old?.count)?old.count:0)+(item.passed?0:1),signature};
    }
    return next;
  }
  function wrongCount(record,q){
    const count=record?.practiceMistakes?.[mistakeKey(q)]?.count;
    if(Number.isInteger(count)&&count>=0)return count;
    const item=(round(record?.practiceRound)?record.practiceRound.items.find(item=>item.id===q.id):null)||record?.practiceFeedback?.[q.id];
    return scored(item)&&item.passed===false&&(item.sourceKey||'')===(q.sourceKey||'')?1:0;
  }
  return {valid,result,choices,photo,round,mastery,fraction,mistakes,wrongCount,validPhysicsGrade,physicsNeedsReview,mathNeedsReview};
});
