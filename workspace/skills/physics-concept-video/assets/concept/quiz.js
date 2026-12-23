// 片尾练习只记录当前标签页的练习进度，题目正文和解析均来自本地题库。
function mountExam({enter,replay}){
  const root=document.getElementById('exam'), stage=document.getElementById('stage');
  const entry=document.getElementById('examEntry');
  const letters='ABCD';
  const daily=endQuestions[0]?.type==='choice'?dailyExam(endQuestions):null;
  const questions=daily?.questions||endQuestions;
  const dx=daily&&typeof lessonDiagnosis==='function'&&typeof diagnosisMap!=='undefined'
    ?lessonDiagnosis(diagnosisMap,dailyRevision):null;
  let dxKey=null,dxState=dx?.restore(null,questions);
  const storageKey="__EXAM_STORAGE_KEY__"+(daily?.version||'');
  const blank=()=>questions.map(()=>[]);
  let attempts=blank(), index=0, report=false, review=false;
  const done=i=>daily?.written(i)?daily.done(i):attempts[i].length===3||attempts[i].includes(questions[i].key);
  const earned=i=>daily?.written(i)?daily.earned(i):attempts[i].includes(questions[i].key)
    ?Math.round(questions[i].points*[1,.7,.4][attempts[i].length-1]):0;
  const total=()=>questions.reduce((sum,q,i)=>sum+earned(i),0);
  const signals=i=>dx&&done(i)?dx.signals(questions[i],attempts[i],daily.drafts[i],earned(i)):[];
  const active=()=>!root.hidden;
  const find=selector=>root.querySelector(selector);
  function save(){
    try{sessionStorage.setItem(storageKey,JSON.stringify({attempts,index,report,review,open:active(),drafts:daily?.drafts,dxKey,dxState}));}
    catch{/* 禁用存储的嵌入页仅保留本次打开期间的进度。 */}
  }
  function restore(){
    labelEntry();entry.hidden=false;
    let state;
    try{state=JSON.parse(sessionStorage.getItem(storageKey));}catch{return;}
    const rows=state?.attempts;
    if(!Array.isArray(rows)||rows.length!==questions.length||!Number.isInteger(state.index)
       ||!questions[state.index]||!rows.every((a,i)=>Array.isArray(a)&&a.length<=3
          &&new Set(a).size===a.length&&a.every(n=>Number.isInteger(n)&&n>=0&&n<4)
          &&!a.slice(0,-1).includes(questions[i].key)))return;
    if(daily&&!daily.restore(state.drafts))return;
    attempts=rows;
    const first=questions.findIndex((_,i)=>!done(i));
    if(first>=0&&(state.index>first||state.index<first-1||state.report||state.review
       ||rows.slice(first+1).some(a=>a.length))){attempts=blank();daily?.reset();return;}
    index=state.index;report=!!state.report;review=!!state.review;
    dxState=dx?.restore(state.dxState,questions);
    if(!report&&dx&&state.dxState?.version===dxState.version&&signals(index).some(s=>s.key===state.dxKey))
      dxKey=state.dxKey;
    if(state.open)open();else labelEntry();
  }
  function labelEntry(){
    entry.setAttribute('aria-current',String(active()));
    entry.title=report?'片尾考核 · 成绩':attempts.some(a=>a.length)?`片尾考核 · ${index+1}/${questions.length}`:`片尾考核 · ${questions.length} 题`;
    entry.querySelector('span').textContent=entry.title;
    entry.setAttribute('aria-label',entry.title);
  }
  function open(){
    root.hidden=false;stage.classList.add('assessing');
    enter();
    render();
  }
  function close(){
    find('recall-voice')?.remove();
    root.hidden=true;stage.classList.remove('assessing');
    labelEntry();save();
  }
  entry.onclick=open;

  // 图题由本课 questions.js 提供图形，结算后才可标注解题辅助线。
  function chart(q,solved){
    return typeof renderQuestionChart==='function'?renderQuestionChart(q,solved):'';
  }
  function header(){
    return `<header><span>片尾考核${daily?' · 每日一练':''}</span><strong>${total()} / 100 分</strong></header>`;
  }
  function question(){
    const q=questions[index], row=attempts[index], solved=done(index);
    const hint=solved?'':row.length?q.hints[daily?row.length-1:row.at(-1)]+' 再答对可得 '+Math.round(q.points*(row.length===1?.7:.4))+' 分。':'';
    return `${header()}
      <div class="progress" aria-hidden="true">${questions.map((_,i)=>`<i class="${i===index?'here':done(i)?'past':''}"></i>`).join('')}</div>
      <div class="columns">
        <section class="prompt">
          <div class="meta">第 ${index+1} / ${questions.length} 题　·　本题 ${q.points} 分</div>
          <h1 tabindex="-1">${q.title}</h1>
          ${daily?daily.prompt(index):`<p>${q.ask}</p>${chart(q,solved)}`}
        </section>
        <section aria-label="作答">
          ${daily?.written(index)?daily.editor(index):`<div class="choices">${q.choices.map((s,n)=>{
            const right=solved&&q.key===n,wrong=!right&&row.includes(n);
            return `<button data-choice="${n}" ${solved||wrong?'disabled':''} class="${right?'right':wrong?'wrong':''}">
              <b>${letters[n]}</b><span>${s}</span>${right?'<em>正确</em>':wrong?'<em>有误</em>':''}</button>`;
          }).join('')}</div>`}
          <div id="response" tabindex="-1">${solved?`
            <strong>${daily?.written(index)?daily.verdict(index):earned(index)?'答对了':'正确选项是“'+letters[q.key]+'”'}　·　${earned(index)} / ${q.points} 分</strong>
            ${dx?.links(q,signals(index),dxState)||''}
            ${daily?daily.solution(index):`<div class="reason"><span>${q.from}</span><b>${q.process}</b><span>${q.to}</span></div><p>${q.why}</p>`}
            <div class="actions"><button id="replay">回看讲解</button>
            <button class="primary" id="next">${review?'返回成绩':index===questions.length-1?'查看成绩':'下一题'}</button></div>`
            :daily?.written(index)?daily.actions(index):hint?`<p class="hint">${hint}</p>`:'<p class="note">选择一项作答，最多尝试三次。</p>'}</div>
        </section>
      </div>`;
  }
  function results(){
    const first=attempts.filter(a=>a.length===1).length;
    const weak=questions.filter((q,i)=>earned(i)<q.points).map(q=>q.topic);
    const notes=questions.map((q,i)=>dx?.summary(q,signals(i),dxState));
    const message=notes.some(Boolean)?'点开原题，查看追问和针对练习。':
      weak.length?'建议复习　'+weak.join('、'):daily?'四道题均获满分。':'全部题目均首次答对。';
    return `${header()}<section class="summary"><h1 tabindex="-1">片尾考核完成</h1>
      <p class="score">${total()} 分 <span>${daily?'含自评分':'首次答对 '+first+' / '+questions.length+' 题'}</span></p>
      <p>${message}</p>
      <div class="scores">${questions.map((q,i)=>{
        const note=notes[i];
        return `<button data-review="${i}">
          <span>${i+1}. ${q.topic}${note?`<small>${note}</small>`:''}</span><span>${earned(i)} / ${q.points} 分　回看 ›</span></button>`;
      }).join('')}</div>
      <div class="actions"><button id="again" class="primary">重新练习</button></div></section>`;
  }
  function render(answered=false){
    save();labelEntry();
    document.getElementById('line').textContent=report?'片尾考核完成':`片尾考核 · 第 ${index+1} 题，共 ${questions.length} 题`;
    root.innerHTML=dxKey?header()+dx.panel({...questions[index],number:index+1},signals(index),dxState,dxKey)
      :report?results():question();
    if(!dxKey&&!report&&daily?.written(index))daily.bind(root,index,save,()=>render(true));
    const focus=dxKey?(answered&&find('.dx-feedback')||find('h1')):find(answered?'#response':'h1');
    focus.focus({preventScroll:true});
    if(!answered||focus.matches('h1')){root.scrollTop=0;return;}
    if(dxKey){root.scrollTop=root.scrollHeight;return;}
    const view=root.getBoundingClientRect(),box=focus.getBoundingClientRect();
    if(box.top<view.top||box.bottom>view.bottom-12)root.scrollTop+=Math.min(box.top-view.top,box.bottom-view.bottom+12);
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button||button.disabled||!root.contains(button))return;
    if(button.dataset.dx&&!report&&signals(index).some(s=>s.key===button.dataset.dx)){
      dxKey=button.dataset.dx;
      return render();
    }
    if(dxKey){
      if(button.id==='dxBack'||button.id==='dxDone'){
        dxKey=null;
        return render(true);
      }
      const q=questions[index],step=dx.inspect(q,signals(index),dxState,dxKey);
      if(button.id==='dxClip')return replay(step.clip);
      if(button.dataset.check!==undefined){
        dx.answer(q,dxState,step,Number(button.dataset.check));
        render(true);
      }
      return;
    }
    if(button.id==='replay')return replay(TL.scenes[questions[index].scene]);
    if(button.dataset.choice!==undefined){
      const n=Number(button.dataset.choice);
      if(done(index)||attempts[index].includes(n))return;
      attempts[index].push(n);
      render(true);
    }else if(button.id==='next'&&done(index)){
      if(review||index===questions.length-1){report=true;review=false;}
      else index++;
      render();
    }else if(button.dataset.review!==undefined&&report){
      index=Number(button.dataset.review);
      report=false;review=true;render();
    }else if(button.id==='again'&&report){
      dxKey=null;dxState=dx?.restore(null,questions);
      attempts=blank();daily?.reset();report=false;review=false;index=0;render();
    }
  });
  return {active,open,close,restore};
}
