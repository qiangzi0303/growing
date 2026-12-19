(() => {
  'use strict';
  const renderLegacy=()=>{
  const data=window.GrowingCurriculum;
  const params=new URLSearchParams(location.search);
  const subject=params.get('subject')||'math';
  const term=params.get('term')||'upper';
  const hasGraph=subject==='math'||subject==='physics',graphFile=subject==='physics'?'physics-knowledge.html':'knowledge.html';
  const course=Object.hasOwn(data,subject)?data[subject]:null;
  const book=course && Object.hasOwn(course.terms,term)?course.terms[term]:null;
  const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const viewVersion='flat-classroom-2';
  const catalogLink=(value=term)=>'units.html?'+new URLSearchParams({subject,term:value,v:viewVersion});
  const studyLink=unit=>'study.html?'+new URLSearchParams({subject,term,unit:unit.id,v:viewVersion});
  const label=unit=>hasGraph?`第 ${unit.number} 章`:`Unit ${unit.number}`;
  const state=unit=>!book.verified?'目录待核对':unit.entry?'可学习':'内容筹备中';
  const target=document.getElementById(document.body.dataset.page==='catalog'?'catalog':'study');
  const fail=()=>{document.title='页面未找到 · 逆流';target.innerHTML='<main class="route-error"><h1>没有找到这个学习目录</h1><p>请从学科入口重新选择。</p><a class="primary-link" href="index.html">返回选科</a></main>';};
  if(!book){fail();return;}
  document.body.classList.add(subject);
  if(document.body.dataset.page==='catalog'){
    document.title=`${course.name}单元目录 · 逆流`;
    const available=book.units.filter(u=>u.entry).length;
    const englishCatalog=()=>{
      const cloud=window.GrowingCloudHost?.cloud||window.GrowingCloud||window.top.GrowingCloud;
      const storage=cloud?.storage?cloud.storage(window):localStorage;
      return window.GrowingStudentCatalog.create({params,read:key=>JSON.parse(storage.getItem(key)||'null')});
    };
    const reviews=subject==='english'?englishCatalog().units:[];
    const tagline={math:'宇宙的语言。',english:'通往世界的钥匙。',physics:'现象是观察，发现规律才是智慧。'}[subject];
    target.innerHTML=`
      <header class="catalog-heading">
        <div><p class="eyebrow">八年级 · ${book.edition||course.edition}</p><h1>${course.name}</h1></div>
        <div class="subject-stamp" aria-hidden="true">${subject==='physics'?'v = s/t':hasGraph?'x²':'Aa'}</div>
      </header>
      <div class="catalog-actions">
        <nav class="term-switch" aria-label="选择学期">${Object.entries(course.terms).map(([key,value])=>`<a href="${catalogLink(key)}" ${key===term?'aria-current="page"':''}>${value.name}<span>${key==='upper'?'上学期':'下学期'}</span></a>`).join('')}</nav>
        ${subject==='math'?`<a class="resources-link" href="math-resources.html?term=${term}">试卷和推导 <span aria-hidden="true">→</span></a>`:`<a class="resources-link" href="${subject}-resources.html?term=${term}">试卷 <span aria-hidden="true">→</span></a>`}
      </div>
      ${subject==='english'?`<nav class="catalog-tools" aria-label="英语学习工具">
        <a class="english-animation-button" href="english-visual-lab.html?term=${term}">动画记单词 →</a>
        <button type="button" class="english-animation-button" aria-expanded="false" aria-controls="grammar-lessons">语法闯关 ⌄</button>
        <div id="grammar-lessons" hidden style="flex-basis:100%">
          <a class="english-animation-button" href="english-course.html?unit=english-8a-06&videos=1&video=u6-tenses">八大时态　<span>—</span>　6:09 →</a>
          <a class="english-animation-button" href="english-course.html?unit=english-8a-06&videos=1&video=u6-linking">系动词大作战　<span>—</span>　12:01 →</a>
          <a class="english-animation-button" href="english-lesson-videos/missing-ten/index.html?video=missing-ten&term=${term}">消失的十分钟　<span>—</span>　11:41 →</a>
          <a class="english-animation-button" href="english-course.html?unit=english-8a-07&videos=1&video=u7-cake">五种基本句型　<span>—</span>　6:42 →</a>
          <a class="english-animation-button" href="english-course.html?unit=english-8a-07&videos=1&video=u7-sentences">五种基本句型　<span>—</span>　11:40 →</a>
        </div>
      </nav>`:''}
      ${!book.verified?`<p class="verification-note"><span aria-hidden="true">ⓘ</span> ${subject==='physics'?'下册暂不开放，当前先学习上册。上册已按2025年第4版核对。':'下册教材目录待核对，目前预留 8 个单元位置，名称与数量以教材为准。'}</p>`:''}
      <section class="unit-section" aria-labelledby="unit-list-title">
        <div class="list-heading"><h2 id="unit-list-title">${book.name}<span> / ${course.label}目录</span></h2><p>${book.units.length?book.units.length+' '+(book.verified?(hasGraph?'章':'个单元'):'个预留单元'):'目录待补充'}${available?`<span class="available-count"> · ${available} ${hasGraph?'章':'个'}可学习</span>`:''}</p></div>
        <ol class="unit-list">${book.units.map(unit=>`<li><div class="unit-row ${unit.entry?'is-ready':''}" data-unit="${unit.id}">
          <span class="unit-number" aria-hidden="true">${String(unit.number).padStart(2,'0')}</span>
          <div class="unit-copy"><span class="unit-label">${label(unit)}</span><div class="unit-title"><h3><a class="unit-course-link" href="${studyLink(unit)}">${escape(unit.title)}</a></h3></div>${book.verified&&unit.entry?`<div class="unit-actions"><a class="unit-reward-trigger" href="unit-summary.html?subject=${subject}&unit=${unit.id}">单元总结</a></div>${window.UnitRewards.placeholder(unit.id)}`:''}</div>
          ${!book.verified||!unit.entry?`<span class="unit-state">${state(unit)}</span>`:''}
        </div></li>`).join('')}</ol>
      </section>
      <p class="catalog-footnote">${hasGraph?(book.verified?'各章均可进入学习，并查看本章图谱与薄弱点诊断。':(subject==='physics'?'下册暂不开放，当前先学习上册。':'下册内容待提供教材核对后开放。')):book.verified?'上册8个单元均可学习：单词、闭卷默写、阅读与语法练习、独立奖励进度。':'下册内容待教材核对后开放。'}</p>`;
    const grammar=target.querySelector('[aria-controls="grammar-lessons"]');
    function refreshScores(){
      if(!grammar||target.querySelector('#grammar-lessons').hidden)return;
      const rounds=englishCatalog().grammarRounds;
      target.querySelectorAll('#grammar-lessons a').forEach(link=>{
        const id=new URL(link.href).searchParams.get('video');
        const score=window.GrowingVantHome?.grammarScore?.(id,rounds?.[id]);
        const label=link.querySelector('span');
        label.textContent=score?score.points+' 分 '+score.face:'—';
        label.style.color=score&&score.points<80?'#bd2424':'';
      });
    }
    if(grammar){
      window.addEventListener('pageshow',refreshScores);
      window.addEventListener('storage',refreshScores);
    }
    grammar?.addEventListener('click',()=>{
      const list=target.querySelector('#grammar-lessons');
      list.hidden=!list.hidden;
      grammar.setAttribute('aria-expanded',String(!list.hidden));
      grammar.textContent=list.hidden?'语法闯关 ⌄':'语法闯关 ⌃';
      if(list.hidden)return;
      if(window.GrowingVantHome?.grammarScore)return refreshScores();
      const script=document.createElement('script');
      script.src='vendor/learning-ui/learning-ui.js?grammar=20261216-1';
      script.onload=refreshScores;
      document.head.append(script);
    });
    for(const u of book.units){
      const review=reviews.find(item=>item.id===u.id),title=target.querySelector('[data-unit="'+u.id+'"] .unit-title');
      if(review?.reviewDueCount>0&&title){const dot=document.createElement('span');dot.className='review-dot';dot.setAttribute('role','img');dot.setAttribute('aria-label',review.reviewDueCount+'个单词待复习');dot.title=review.reviewDueCount+'个单词待复习';title.prepend(dot);}
      if(review?.reviewError&&title){const error=document.createElement('p');error.setAttribute('role','status');error.textContent=review.reviewError;title.parentElement.append(error);}
      // Catalogs display the latest saved course counts; they do not infer mastery from browsing.
      window.UnitRewards.register(u.id,{title:u.title,readOnly:true,mastery:()=>{
        if(subject==='english'&&u.entry){const raw=JSON.parse(localStorage.getItem('growing-english-course-v1:'+u.id)||'null'),sentences=window.SentenceDemo.units[u.id].topics.flatMap(t=>t.sentences);return window.GrowingEnglishScore.summary(window.GrowingEnglishVocabulary[u.number],raw?.words,sentences,JSON.parse(localStorage.getItem('growing-english-sentences-v1:'+u.id)||'null'),false,{state:raw||{},lessons:window.GrowingEnglishLessons[u.number]}).score;}
        const ids=Object.keys(window.GrowingHandwriting.knowledgeUnits[u.id]||{});if(!hasGraph||!ids.length)return null;
        const raw=localStorage.getItem('growing-'+subject+'-lessons-v1'),saved=raw?JSON.parse(raw):null;
        if(saved&&(saved.version!==1||!saved.topics||typeof saved.topics!=='object'))throw Error('课程记录不可用');
        return Math.round(ids.reduce((sum,id)=>sum+window.GrowingPracticeProgress.mastery(saved?.topics[id]).score,0)/ids.length*10)/10;
      },entry:studyLink(u),rule:u.entry?'此处展示最近保存的掌握记录；进入课堂学习后同步。':'课程内容筹备中，有正式达标记录后开始累计。'});
    }
    window.addEventListener('storage',e=>{if(subject==='english'&&(e.key===null||e.key?.startsWith('growing-english-')))for(const u of book.units)window.UnitRewards.update(u.id);});
    return;
  }
  const unit=book.units.find(item=>item.id===params.get('unit'));
  if(!unit){fail();return;}
  document.title=`${unit.title} · ${course.name} · 逆流`;
  const knowledgeLink=graphFile+'?'+new URLSearchParams({chapter:unit.id});
  const toolbar=`<header class="study-toolbar"><a class="back-link" href="${catalogLink()}">← ${course.name}目录</a><div class="study-location"><span>${book.name} · ${label(unit)}</span><strong>${escape(unit.title)}</strong></div>${unit.entry?`<a class="knowledge-link" href="unit-summary.html?subject=${subject}&unit=${unit.id}">单元总结</a>`:''}${hasGraph?`<a class="knowledge-link" href="${knowledgeLink}">图谱 · 诊断</a>`:''}<a class="home-link" href="index.html?v=${viewVersion}">选择课程</a></header>`;
  if(unit.entry){
    const route=new URLSearchParams(unit.entry.split('?')[1]||'');
    if(params.get('node'))route.set('node',params.get('node'));
    route.set('v',viewVersion);
    const frameEntry=unit.entry.split('?')[0]+'?'+route;
    const destination=new URL(frameEntry,location.href).href;
    if(window.top.GrowingCloud?.navigate)window.top.GrowingCloud.navigate(destination,true);
    else location.replace(destination);
    return;
  }
  target.innerHTML=`${toolbar}<main class="pending-shell">
    <div class="pending-emblem" aria-hidden="true">${hasGraph?'∠':'Aa'}</div>
    <p class="eyebrow">${book.name} · ${label(unit)}</p><div class="unit-title"><h1>${escape(unit.title)}</h1></div>
    <p class="pending-state">${state(unit)}</p>
    <p class="pending-description">${book.verified?'这一课还在准备中，完整学习内容将陆续开放。':'本单元暂为目录占位，待核对下册教材后补充准确名称与内容。'}</p>
    ${unit.outline.length?`<section class="outline"><h2>本${course.label}内容</h2><ol>${unit.outline.map((topic,i)=>`<li><span>${hasGraph?unit.number+'.'+(i+1):String(i+1).padStart(2,'0')}</span>${escape(topic)}</li>`).join('')}</ol></section>`:''}
    <a class="primary-link" href="${catalogLink()}">返回${course.name}目录 <span aria-hidden="true">→</span></a>
  </main>`;
  window.UnitRewards.register(unit.id,{title:unit.title,rule:'当前仅可约定奖励总额，课程开放并有正式达标记录后开始累计。',progress:()=>({done:0,total:0})});
  };
  if(!window.GrowingStudentPages?.registerLegacy(renderLegacy))renderLegacy();
})();
