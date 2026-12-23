/* Read-only summaries. Browsing, rewards and unfinished answers never certify mastery. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.GrowingUnitSummary=factory();})(globalThis,()=>{
  'use strict';
  const wordRules=typeof module==='object'&&module.exports?require('./word-mastery-rules.js'):{passed:(w,r)=>globalThis.WordMasteryRules?.passed(w,r)};
  const practice=typeof module==='object'&&module.exports?require('./practice-progress.js'):globalThis.GrowingPracticeProgress;
  const labels={weak:'薄弱',shaky:'不稳',untested:'未测',pending:'待复测',passed:'已通过',unknown:'记录不可用'};
  const result=(status='untested',detail='暂无已保存的检测记录')=>({status,detail});
  const scoring=()=>typeof module==='object'&&module.exports?require('./english-score.js'):globalThis.GrowingEnglishScore;
  const unitScoring=()=>typeof module==='object'&&module.exports?require('./english-unit-score.js'):globalThis.GrowingEnglishUnitScore;
  const grade=a=>a&&Number.isInteger(a.score)&&a.score>=0&&a.score<=10&&Array.isArray(a.criticalErrors)&&a.criticalErrors.every(x=>typeof x==='string')&&typeof a.feedback==='string';
  function concept(r,legacy=false){
    const attempts=(Array.isArray(r?.attempts)?r.attempts:[]).filter(legacy?a=>a?.valid===true&&Number.isFinite(a.score)&&a.score>=0&&a.score<=10&&Array.isArray(a.criticalErrors):grade);
    return {attempts,passed:attempts.some(a=>a.score>=8&&!a.criticalErrors.length)};
  }
  function course(r){
    const c=concept(r),quiz=practice.result(r);
    if(c.passed&&quiz.passed)return result('passed',`课程达标 · AI解释与${quiz.total===100?'照片作答':quiz.legacy?'旧版3题':quiz.total+'题'}应用均通过`);
    if(quiz.total===0)return result(c.passed?'shaky':'untested',c.passed?'AI解释通过 · 暂无适配练习题':'暂无适配练习题');
    if(c.passed||quiz.score>0)return result('shaky',`尚需巩固 · ${c.passed?'AI解释通过':'AI解释未通过'}，${quiz.legacy?'旧版':''}应用${quiz.score}/${quiz.total}`);
    if(c.attempts.length)return result('weak','AI解释尚未达标，需回看讲解');
    return result();
  }
  function withHandwriting(summary,evidence=[]){
    const rows=summary.rows.map(row=>{
      const k=evidence.find(k=>k.nodeId===row.id);if(!k||k.score===null)return row;
      const detail='实卷手写评测 · '+k.score+'/100 · '+k.feedback;
      return k.score<80?{...row,...result(k.score<60?'weak':'shaky',detail)}:{...row,detail:row.detail+'；'+detail+'（仅本题通过）'};
    });
    return {...summary,rows};
  }
  function math({subject,chapter,data,read,diagnosis,handwriting=[]}){
    const warnings=[],get=key=>{try{return read(key);}catch{warnings.push('部分记录无法读取，原记录未改动。');return undefined;}};
    const raw=get(subject==='physics'?'growing-physics-lessons-v1':'growing-math-lessons-v1');
    const valid=raw===null||raw&&raw.topics&&typeof raw.topics==='object'&&!Array.isArray(raw.topics)&&raw.version===1;
    const rows=chapter.nodes.map(n=>{
      let evidence=valid?course(raw?.topics?.[n.id]):result('unknown','课程记录暂时无法读取');
      return {id:n.id,title:n.title,section:n.section,...evidence};
    });
    if(!valid)warnings.push('课程记录格式无法识别，未将其当作未测或已通过。');
    const g=diagnosis.graph(data),states={};
    const archived=get('growing-diagnosis-v1:'+chapter.id);
    if(archived!==null){
      if(archived?.version===1&&archived.records&&typeof archived.records==='object'){
        const cache=new Map();
        for(const n of chapter.nodes){const s=archived.records[n.id];if(!s)continue;try{if(!cache.has(s))cache.set(s,diagnosis.assessmentCredit(g,s));if(cache.get(s)?.[n.id]!==undefined)states[n.id]={state:diagnosis.inspect(g,s).states[n.id],historical:true};}catch{warnings.push('有历史诊断记录无法核验。');}}
      }else warnings.push('历史诊断记录暂不可用。');
    }
    const saved=get((subject==='physics'?'growing-diagnosis-physics-v1:':'growing-diagnosis-year8-v1:')+chapter.id);
    if(saved){try{const s=diagnosis.inspect(g,saved);for(const [id,state] of Object.entries(s.states))states[id]={state,historical:false};if(s.canContinue)warnings.push('最近一轮诊断尚未完成；仅展示已作答证据，单题结果列为待复测。');}catch{warnings.push('最近一轮诊断记录暂不可用，未据此判定掌握。');}}
    for(const row of rows){const s=states[row.id];if(!s)continue;const mapped={weak:'weak',shaky:'shaky',pending:'pending',screened:'passed'}[s.state];if(mapped)Object.assign(row,result(mapped,(s.historical?'历史诊断 · ':'最近诊断 · ')+({weak:'两题均未通过',shaky:'两题通过一题',pending:'证据未齐，请完成复测',screened:'初筛通过，不等于课程达标'}[s.state])),{screened:s.state==='screened'});}
    return withHandwriting({rows,warnings:[...new Set(warnings)]},handwriting);
  }
  function english({words,lessons,raw,engine,items=[],saved=null}){
    let state;try{state=engine.restore(raw);}catch{return {rows:[...words.filter(w=>!w.optional).map(w=>({id:'word:'+w.id,title:w.word,section:'词汇 · '+w.meaning})),...lessons.map(l=>({id:'lesson:'+l.id,title:l.title,section:'阅读与语法'}))].map(n=>({...n,...result('unknown','学习记录无法读取')})),warnings:['学习记录格式无法识别，原记录未改动。']};}
    const rows=words.filter(w=>!w.optional).map(w=>{const r=state.words[w.id];return {id:'word:'+w.id,title:w.word,section:'词汇 · '+w.meaning,...(engine.wordPassed(w,r)?result('passed',r.protocol==='word-mastery-v2'?'词汇达标 · 七次默写、适用的复数与词义词类AI验证通过':'历史词汇达标 · 7次闭卷默写正确'):r?.practice?result('pending','默写或词义词类验证尚未完成'):result())};});
    for(const l of lessons){const c=concept(state.feynman[l.id]);const mastered=unitScoring().lessonResult(l,state,false).mastered;rows.push({id:'lesson:'+l.id,title:l.title,section:'阅读与语法',...(mastered?result('passed','费曼与检测均达标'):c.passed?result('shaky','概念复述通过，尚需完成应用检测'):c.attempts.length?result('weak','概念复述尚未达标'):result())});}
    const score=scoring().summary(words,state.words,items,saved,false,{state,lessons});
    return {rows,warnings:[],score,scoreDescription:unitScoring().describe(score),note:'词汇按七次默写、适用的复数与词义词类AI验证汇总；历史七次默写记录保留。阅读语法须费曼≥8分且无核心错误、检测3/3，标星选学词不计入。'};
  }
  return {labels,math,english,withHandwriting};
});
