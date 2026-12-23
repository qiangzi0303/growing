// Only completed answers produce hints. The host keeps the original exam score.
function lessonDiagnosis(map,revision){
  const {cards,rules}=diagnosisRules;
  if(map.revision!==revision||diagnosisRules.revision!==revision)return null;
  const norm=s=>s.normalize('NFKC').replace(/[。\s]/g,'');
  function signals(q,attempts,draft,score){
    const candidates=rules[q.sourceId];
    if(!candidates||score==null||score===q.points)return [];
    const items=[];
    const text=norm(draft.values[0]||'');
    const contains=s=>text.includes(norm(s));
    function add(rule){
      if(!items.some(item=>item.key===rule.key))items.push({key:rule.key,reason:rule.reason});
    }
    if(q.type==='choice'){
      for(const n of attempts)if(n!==q.key)
        candidates.filter(r=>r.option===n).forEach(add);
    }else for(const rule of candidates){
      if(rule.fallback)continue;
      if(q.type==='fill'){
        const value=norm(draft.values[rule.blank-1]||'');
        if(!rule.accept.some(s=>norm(s)===value))add(rule);
      }else if((!rule.any||rule.any.some(contains))&&
               !rule.missing?.some(contains)&&!rule.unless?.some(contains))add(rule);
    }
    const fallback=candidates.find(r=>r.fallback);
    if(!items.length&&fallback)add(fallback);
    return items;
  }

  // Follow a real prerequisite edge only when the first independent check failed.
  function pathFor(key,answers){
    const card=cards[key],atom=card.atom||key;
    const parent=card.parent;
    const eligible=card.extension||map.atoms[atom].requires.includes(cards[parent]?.atom||parent);
    const primary=answers[key];
    if(primary===undefined)return {probe:key};
    const missed=primary!==card.probe[2];
    if(missed&&parent&&eligible){
      if(answers[parent]===undefined)return {probe:parent,previous:key};
      if(answers[parent]!==cards[parent].probe[2])return {target:parent,missed,prerequisite:true};
    }
    return {target:key,missed};
  }
  const valid=n=>Number.isInteger(n)&&n>=0&&n<3;
  function restore(saved,source){
    const empty={version:map.version,answers:{},practice:{}};
    if(saved?.version!==map.version)return empty;
    for(const q of source){
      if(!map.daily[q.sourceId])continue;
      for(const field of ['answers','practice']){
        const entry=saved[field]?.[q.sourceId];
        if(!entry)continue;
        empty[field][q.sourceId]=Object.fromEntries(Object.keys(cards).filter(k=>valid(entry[k])).map(k=>[k,entry[k]]));
      }
    }
    return empty;
  }
  function inspect(q,items,state,key){
    const answers=state.answers[q.sourceId]||{}, practice=state.practice[q.sourceId]||{};
    const path=pathFor(key,answers);
    const topic=path.probe||path.target;
    const atom=cards[topic].atom||topic;
    const clip=map.atoms[atom].clips[0];
    const attempt=practice[topic];
    const status=path.probe?'待确认':attempt===undefined?(path.missed?'建议复习':'追问答对了'):
      attempt===cards[topic].practice[2]?'换题答对了':'再看一次';
    return {...path,key,topic,atom,clip,status,attempt,reason:items.find(s=>s.key===key).reason};
  }
  function answer(q,state,step,n){
    if(!valid(n))return;
    const dict=step.probe?state.answers:state.practice;
    const row=dict[q.sourceId]??={};
    if(row[step.topic]===undefined)row[step.topic]=n;
  }
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  function panel(q,items,state,key){
    const {probe,previous,target,topic,clip,missed,prerequisite,attempt,reason}=inspect(q,items,state,key);
    const card=cards[topic],task=probe?card.probe:card.practice;
    const complete=attempt!==undefined&&!probe;
    const correct=complete&&attempt===task[2];
    const other=items.filter(s=>s.key!==key);
    const choices=task[1].map((option,i)=>{
      const label=i===task[2]?'正确':i===attempt?'你的选择':'';
      return '<button type="button" data-check="'+i+'" '+(complete?'disabled class="'+(i===task[2]?'right':i===attempt?'wrong':'')+'"':'')+'><b>'+'ABC'[i]+'</b><span>'+option+'</span>'+(complete&&label?'<em>'+label+'</em>':'')+'</button>';
    }).join('');
    const chosen=id=>'你选了“'+cards[id].probe[1][state.answers[q.sourceId][id]]+'”。';
    const conclusion=prerequisite?'两次追问都遇到了困难，先练“'+card.title+'”，再回到“'+cards[key].title+'”。':
      missed?'这次追问没有答对，建议先理清这一步。':'追问答对了。原题也可能是读题或表达问题，换个情境再试。';
    const context=probe?previous?chosen(previous)+'先检查上一步，再判断问题出在哪里。':reason:chosen(topic)+conclusion;
    const bridge=prerequisite&&correct?'<p>回到“'+cards[key].title+'”想一想。'+cards[key].probe[3]+'</p>':'';
    const feedback=complete?'<div class="dx-feedback" tabindex="-1"><strong>'+(correct?'换题答对了':'再看一下这一步')+'</strong><p>'+task[3]+'</p>'+bridge+'</div>':'';
    return `<section class="diagnosis" aria-label="错因诊断">
      <div class="meta"><span>第 ${q.number} 题 · ${probe?'找找原因':'针对练习'} · 不计分</span><button id="dxBack">返回原题</button></div>
      <h1 tabindex="-1">${probe?previous?'再想一步':'换个情境想一想':card.title}</h1>
      <p class="note">${context}</p>
      ${target?`<div class="dx-guide"><p>${card.probe[3]}</p>
      <button id="dxClip">回看${card.clipLabel||'这段讲解'}　${clock(clip.start)}–${clock(clip.end)}</button></div>`:''}
      <h2>${task[0]}</h2>
      <div class="choices">${choices}</div>${feedback}
      ${complete?`<div class="actions">${other.map(s=>'<button data-dx="'+s.key+'">'+cards[s.key].title+'</button>').join('')}<button class="primary" id="dxDone">返回原题</button></div>`:''}
    </section>`;
  }
  function links(q,items,state){
    if(!items.length)return '';
    return '<div class="dx-links"><strong>找找原因</strong><span class="note">选一项追问，不影响得分</span>'+
      items.map(item=>{
        const step=inspect(q,items,state,item.key);
        const title=cards[item.key].title+(step.topic===item.key?'':' · '+cards[step.topic].title);
        return '<button data-dx="'+item.key+'"><span>'+title+'</span><span>'+step.status+' ›</span></button>';
      }).join('')+'</div>';
  }
  function summary(q,items,state){
    const steps=items.map(item=>inspect(q,items,state,item.key));
    const first=steps.find(s=>s.status==='再看一次'||s.status==='建议复习')||
      steps.find(s=>s.status!=='换题答对了')||steps[0];
    return first?first.status+' · '+cards[first.topic].title:'';
  }
  return {signals,inspect,answer,restore,panel,links,summary};
}
