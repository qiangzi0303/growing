(()=>{
  'use strict';
  const subjects={math:'数学',english:'英语',physics:'物理'};
  const itemStatuses={read:'已阅读',graded:'已评分',submitted:'已提交',pending:'待批改',correct:'首次答对',incorrect:'需订正',corrected:'订正通过',answered:'已答疑'};
  const states={learning:'计时中',paused:'已暂停',resting:'计时完成 · 休息中',completed:'计时完成',stopped:'提前结束',timeout:'超时结束',unconfirmed:'状态待确认'};
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const duration=value=>{const s=Math.floor(Math.max(0,Number(value)||0)/1000);return `${Math.floor(s/60)}分${s%60}秒`;};
  const time=value=>value==null?'尚未结束':new Date(value).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
  const today=()=>new Date(Date.now()+8*3600000).toISOString().slice(0,10);
  window.GrowingPomodoroReport={mount(root,{api,active=()=>true,studentId,isAdmin=false}){
    let disposed=false,sequence=0,requestController;
    const listeners=new AbortController();
    const current=()=>!disposed&&root.isConnected&&active();
    root.classList.add('panel','pomo-report');
    root.innerHTML=`<header><h2>番茄日报</h2><p class="muted">每天一份汇总，按北京时间开始日期归档。离线记录联网补传后更新。</p></header><div class="pomo-report-filters"><label>日期<input type="date" data-pomo-day value="${today()}" max="${today()}" required></label><label>学科<select data-pomo-subject><option value="all">全部学科</option><option value="math">数学</option><option value="english">英语</option><option value="physics">物理</option></select></label><button type="button" data-pomo-refresh>刷新日报</button></div><div data-pomo-content aria-live="polite"></div>`;
    const content=root.querySelector('[data-pomo-content]');
    function record(r){
      const targets=Array.isArray(r.targets)?r.targets:[],items=Array.isArray(r.items)?r.items:[];
      return `<details class="pomo-report-round"><summary><span>${escape(subjects[r.subject]||r.subject)} · ${escape(r.title||'学习记录')}</span><span>${escape(states[r.status]||'状态待确认')} · ${duration(r.elapsedMs)}</span></summary><dl><div><dt>开始</dt><dd>${escape(time(r.startedAt))}</dd></div><div><dt>结束</dt><dd>${escape(time(r.endedAt))}</dd></div><div><dt>学习计时</dt><dd>${duration(r.elapsedMs)}</dd></div><div><dt>暂停</dt><dd>${r.pausedMs==null?'暂停时长未记录':duration(r.pausedMs)}</dd></div></dl>${targets.length?`<h3>目标进度 ${targets.filter(t=>t.done).length}/${targets.length}</h3><ul>${targets.map(t=>`<li>${t.done?'已完成':'未完成'} · ${escape(t.title)}</li>`).join('')}</ul>`:'<p class="muted">本轮未设置目标清单。</p>'}${items.length?`<h3>学习明细</h3><ul>${items.map(i=>`<li><strong>${escape(i.title)}</strong>${i.status?` · ${escape(itemStatuses[i.status]||'已记录')}`:''}${i.score!=null?` · 得分 ${escape(i.score)}`:''}${i.detail?`<p>${escape(i.detail)}</p>`:''}</li>`).join('')}</ul>`:'<p class="muted">本轮暂无学习明细。</p>'}</details>`;
    }
    async function load(){
      if(!current())return;
      requestController?.abort();const seq=++sequence;
      const day=root.querySelector('[data-pomo-day]').value,subject=root.querySelector('[data-pomo-subject]').value;
      if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day>today()){content.innerHTML='<p class="warning" role="alert">请选择今天或之前的日期。</p>';return;}
      requestController=new AbortController();
      content.innerHTML='<p role="status">正在读取番茄日报…</p>';
      try{
        const prefix=isAdmin?'/admin/students/':'/parent/children/';
        const data=await api(prefix+encodeURIComponent(studentId)+'/pomodoros?'+new URLSearchParams({day,subject}),{signal:requestController.signal});
        if(!current()||seq!==sequence)return;
        const s=data.summary;
        content.innerHTML=`<div class="pomo-report-stats">${[['总轮数',s.total],['计时完成',s.completed],['提前结束 / 超时',s.stopped],['学习计时',duration(s.learningMs)]].map(([label,value])=>`<div><span>${label}</span><strong>${escape(value)}</strong></div>`).join('')}</div><p class="muted">最近同步：${data.lastSyncedAt?escape(time(data.lastSyncedAt)):'暂无同步记录'}</p><p class="muted">计时完成不代表目标全部完成，也不等于有效专注；番茄计时不与原有课程学习时间相加。</p>${(data.warnings||[]).map(w=>`<p class="warning">${escape(w)}</p>`).join('')}<div class="pomo-report-rounds">${data.records.length?data.records.map(record).join(''):'<p class="pomo-report-empty">所选日期与学科暂无番茄记录。</p>'}</div>`;
      }catch(error){if(current()&&seq===sequence)content.innerHTML='<p class="warning" role="alert">日报读取失败，请检查网络后重试。</p><button type="button" data-pomo-retry>重试</button>';}
    }
    root.addEventListener('change',e=>{if(e.target.matches('[data-pomo-day],[data-pomo-subject]'))load();},{signal:listeners.signal});
    root.addEventListener('click',e=>{if(e.target.closest('[data-pomo-refresh],[data-pomo-retry]'))load();},{signal:listeners.signal});
    load();
    return ()=>{disposed=true;sequence++;requestController?.abort();listeners.abort();};
  }};
})();
