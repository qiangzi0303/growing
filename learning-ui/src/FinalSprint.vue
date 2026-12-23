<script setup>
import {computed,ref,onMounted,onUnmounted} from 'vue';
import {dates,label,subjects,stages,tasks,agenda,readSprint,writeSprint,nextDay,rest,matchesPattern} from './final-sprint.js';
const props=defineProps({date:String,storage:Object,papers:Function});
const today=dates.indexOf(props.date);
const selected=ref(Math.max(0,today));
const calendar=ref(false),records=ref({}),error=ref(''),current=ref(null),answers=ref([]),marked=ref(false);
const minutes=ref(90),now=ref(Date.now());
let timer;
onMounted(()=>{timer=setInterval(()=>now.value=Date.now(),1000)});
onUnmounted(()=>clearInterval(timer));
function timeLeft(t){
 const seconds=Math.max(0,Math.ceil((records.value[t.id].end-now.value)/1000));
 return seconds?'剩余 '+Math.floor(seconds/60)+' 分 '+seconds%60+' 秒':'时间到，请交卷。';
}
function start(t){
 if(!Number.isInteger(minutes.value)||minutes.value<1||minutes.value>240)return;
 save(t,{...records.value[t.id],end:Date.now()+minutes.value*60000});
 current.value=t.id;
}
function refresh(){
 try{records.value=readSprint(props.storage);error.value=''}
 catch{error.value='暂时无法读取学习记录，请重新打开本页。'}
}
refresh();
onMounted(()=>window.addEventListener('pageshow',refresh));
onUnmounted(()=>window.removeEventListener('pageshow',refresh));
const rows=computed(()=>agenda(records.value,today));
const total=computed(()=>tasks.filter(t=>records.value[t.id]?.done).length);
const days=computed(()=>dates.map((_,i)=>{
 const items=rows.value.filter(t=>t.day===i);
 const count=items.filter(t=>t.done).length;
 return {items,count,state:!items.length?'休整':count===items.length?'已完成':count?'进行中':'待完成'};
}));
const day=computed(()=>days.value[selected.value]);
const pending=computed(()=>rows.value.filter(t=>t.retry));
const past=computed(()=>rows.value.find(t=>t.day<today&&!t.done));
const names=['math','physics','english'];
function choose(i){selected.value=i;calendar.value=false;current.value=null}
function save(t,value){
 try{records.value=writeSprint(props.storage,t.id,value);current.value=null;error.value=''}
 catch{error.value='进度未能记下，请保留本页并再次操作。'}
}
function finish(t,weak=false){
 const r=records.value[t.id]||{};
 const repeat=weak||!!t.items&&!t.help&&!t.retry;
 save(t,{...r,notes:t.exam?r.draft:undefined,end:undefined,draft:undefined,done:true,weak:repeat,pass:t.retry&&!weak,errors:(r.errors||0)+Number(weak),
  due:repeat?nextDay(today):null,at:props.date});
}
function detail(t){
 current.value=current.value===t.id?null:t.id;
 answers.value=[...(records.value[t.id]?.draft||[])];marked.value=false;
}
function draft(t){
 try{records.value=writeSprint(props.storage,t.id,{...records.value[t.id],draft:[...answers.value]});error.value=''}
 catch{error.value='答案未能保留，请先不要离开。'}
}
function correct(item,i){
 if(/^SV(?:O[OC]?|P)?$/.test(item[1]))return matchesPattern(answers.value[i]||'',item[1]);
 const answer=answers.value[i]?.trim().toLowerCase().replace('−','-');
 return answer===item[1].toLowerCase()||!!answer&&Number(answer)===Number(item[1]);
}
async function open(t){
 try{await props.papers(names[t.subject],{match:t.match,number:t.number})}
 catch{error.value='试卷暂时无法打开，可以先按题号用纸质卷练习。'}
}
const weakTopics=s=>tasks.filter(t=>t.subject===s&&records.value[t.id]?.errors)
 .sort((a,b)=>records.value[b.id].errors-records.value[a.id].errors);
function focus(t){
 const start=t.target==='1–2'?0:2;
 const notes=tasks.filter(x=>x.subject===t.subject&&x.exam&&x.day<t.day)
  .flatMap(x=>(records.value[x.id]?.notes?.[0]||'').split(/[、,，]/)).map(x=>x.trim()).filter(Boolean);
 const topics=[...new Set([...notes,...weakTopics(t.subject).map(x=>x.title)])];
 return topics.slice(start,start+2).join('、')||'从模拟卷中选出仍不熟悉的题目，独立重做并说出错因。';
}
</script>
<template>
<section class="sprint" aria-labelledby="sprint-title">
 <nav><a href="index.html">← 返回首页</a><button :aria-expanded="calendar" @click="calendar=!calendar">冲刺日历 {{calendar?'−':'＋'}}</button></nav>
 <h1 id="sprint-title">期末冲刺</h1>
 <div class="line"><span>12 月 24 日 — 1 月 23 日</span><b>总进度 {{total}} / {{tasks.length}}</b></div>
 <progress aria-label="冲刺计划完成进度" :value="total" :max="tasks.length"/>
 <section v-if="calendar" class="calendar" aria-label="31 天冲刺日历">
  <span v-for="d in '一二三四五六日'" :key="d">{{d}}</span>
  <button v-for="(d,i) in days" :key="i" :aria-label="label(i)+d.state" :aria-pressed="selected===i"
    :class="{complete:d.state==='已完成'}" @click="choose(i)">
   {{i===8?'1/1':+dates[i].slice(-2)}}<small>{{d.state==='已完成'?'✓':d.state==='进行中'?'部分':d.state==='休整'?'休':i===today?'今天':'·'}}</small>
  </button>
 </section>
 <div class="line date">
  <button aria-label="前一天" :disabled="!selected" @click="choose(selected-1)">‹</button>
  <h2>{{label(selected)}} · 周{{'四五六日一二三'[selected%7]}}</h2>
  <button aria-label="后一天" :disabled="selected===30" @click="choose(selected+1)">›</button>
 </div>
 <div class="line"><strong>{{stages[Math.floor(selected/7)]}}</strong><span v-if="day.items.length" role="status">已完成 {{day.count}} / {{day.items.length}}</span></div>
 <p v-if="today<0">明天开始，今天可以先看看计划。</p>
 <button v-else-if="selected!==today" @click="choose(today)">回到今天</button>
 <button v-if="past&&selected===today" @click="choose(past.day)">{{label(past.day)}} 还有任务未完成 →</button>
 <p v-if="error" role="alert">{{error}}</p>
 <p v-if="rest.includes(selected)">{{day.items.length?'今天轻松回顾，留出时间休息。':'今天休整，放松一下，早点睡。'}}</p>
 <p v-else-if="!day.items.length">当天任务已顺延。</p>
 <template v-for="(name,s) in subjects" :key="s">
  <article v-if="day.items.some(t=>t.subject===s)">
   <h3>{{name}}</h3>
   <div v-for="t in day.items.filter(t=>t.subject===s)" :key="t.id" class="row">
    <div class="line">
     <div v-if="t.question" class="motion-title">
      <a :href="t.href">{{t.title.split(' · 第')[0]}}</a>
      <span aria-hidden="true"> · </span>
      <button :aria-expanded="current===t.id" :aria-label="'展开题目 · '+t.title" @click="detail(t)">第{{t.number}}题</button>
     </div>
     <a v-else-if="t.href" :href="t.href">{{t.title}}</a>
     <button v-else-if="'match' in t" @click="open(t)">{{t.title}}</button>
     <button v-else :aria-expanded="current===t.id" @click="detail(t)">{{t.title}} {{current===t.id?'−':'＋'}}</button>
     <button v-if="t.href&&t.match" class="paper" :aria-label="'查看原卷 · '+t.title" @click="open(t)">原卷</button>
     <button class="record" :aria-label="t.title+'，'+(t.done?'已完成':'记录结果')" :disabled="selected>today" @click="detail(t)">{{t.done?'✓ 已完成':selected>today?'待学习':'记录'}}</button>
    </div>
    <strong v-if="records[t.id]?.end">{{timeLeft(t)}}</strong>
    <p v-if="records[t.id]?.notes?.[0]">待加强 · {{records[t.id].notes[0]}}</p>
    <small v-if="t.done&&records[t.id]?.weak">{{records[t.id].due==null?'考前回顾':label(records[t.id].due)+' 独立复测'}}</small>
    <small v-if="t.done&&records[t.id]?.pass">已独立通过复测</small>
    <div v-if="current===t.id" class="result">
     <template v-if="t.question">
      <p class="stem">{{t.question.stem}}</p>
      <ol v-if="t.question.parts"><li v-for="part in t.question.parts" :key="part">{{part}}</li></ol>
      <div v-if="t.question.options" role="group" :aria-label="t.title">
       <button v-for="(option,i) in t.question.options" :key="i" class="choice"
        :aria-pressed="answers[0]==='ABCD'[i]" :disabled="marked||t.done||selected>today"
        @click="answers[0]='ABCD'[i];draft(t)">{{'ABCD'[i]}}. {{option}}</button>
       <strong v-if="marked">{{correct(t.items[0],0)?'回答正确':'请订正 · 正确选项 '+t.question.answer}}</strong>
      </div>
      <p v-if="marked">{{t.question.reason}}</p>
     </template>
     <p v-if="t.patternGroup" class="stem">第 112 页 · 第二大题<br>写出各句的基本句型，可选 SV、SVO、SVP、SVOO、SVOC。</p>
     <template v-if="t.done">
      <template v-if="t.patternGroup"><p v-for="item in t.items" :key="item[0]" class="stem">{{item[0]}}</p></template>
      <button @click="save(t,records[t.id].defer!=null?{defer:t.day}:null)">撤销完成记录</button>
     </template>
     <template v-else>
      <template v-if="t.exam">
       <button @click="open(t)">选择{{name}}试卷</button>
       <template v-if="selected<=today">
        <template v-if="!records[t.id]?.end">
         <label>按卷面设置时长（分钟）<input type="number" v-model.number="minutes" min="1" max="240"></label>
         <button :disabled="!Number.isInteger(minutes)||minutes<1||minutes>240" @click="start(t)">开始计时</button>
        </template>
        <label>交卷后记下薄弱点，用顿号分隔<input v-model="answers[0]" maxlength="160" @input="draft(t)"></label>
       </template>
      </template>
      <p v-else-if="t.target">{{focus(t)}}</p>
      <p v-else-if="!t.items">{{t.retry?'不看提示，独立完成后记录结果。':'完成后，按实际情况记录。'}}</p>
      <template v-if="t.items">
       <label v-for="(item,i) in t.question?.options?[]:t.items" :key="i">{{item[0]}}
        <input v-model="answers[i]" @input="draft(t)" :readonly="marked||selected>today" autocomplete="off" autocapitalize="off" spellcheck="false">
        <strong v-if="marked">{{correct(item,i)?'✓ 正确':'请订正 · '+item[1]}}</strong>
        <small v-if="marked&&t.patternGroup"> {{item[2]}}</small>
       </label>
       <button v-if="!marked" :disabled="selected>today||!t.items.every((_,i)=>answers[i]?.trim())" @click="marked=true">核对答案</button>
       <a v-if="t.help&&!t.question" :href="t.help">回顾知识点</a>
      </template>
      <div v-if="selected<=today" class="actions">
       <button v-if="!t.items||marked" @click="finish(t,!!t.items&&!t.items.every(correct))">{{t.items?'记下结果':t.retry?'独立答对':'已完成'}}</button>
       <button v-if="!t.items&&!t.exam" @click="finish(t,true)">{{t.retry?'仍需练习':'已订正，需复测'}}</button>
       <button v-if="!t.retry&&!records[t.id]?.end&&nextDay(today)!=null&&today<27" @click="save(t,{...records[t.id],defer:nextDay(today)})">移至{{label(nextDay(today))}}</button>
      </div>
     </template>
    </div>
   </div>
  </article>
 </template>
 <button v-if="pending.length" @click="choose(pending[0].day)">待复测 {{pending.length}} 项 · 查看安排 →</button>
</section>
</template>
<style scoped>
.sprint{width:min(100%,680px);margin:auto;text-align:left;color:#203a32;font-size:1rem;line-height:1.55;padding-bottom:48px;overflow-wrap:anywhere}
nav,.line,h3,.actions{display:flex;align-items:center;justify-content:space-between;gap:10px}
h1,h2,h3,p{margin:0;letter-spacing:0}
h1{font-size:1.85rem;margin:10px 0}
h2{font-size:1.2rem}
h3{font-size:1.1rem;padding:14px 0 9px}
button,a{font:inherit;display:inline-flex;align-items:center;min-height:44px;min-width:44px;text-align:left;color:#12634c;border:0;background:none;padding:4px 0;text-decoration:none;cursor:pointer}
button:disabled{color:#67736d;cursor:default}
button:active,a:active{opacity:.65}
:focus-visible{outline:3px solid #1a65aa;outline-offset:2px}
progress{appearance:none;border:none;width:100%;height:8px;accent-color:#167457;display:block;margin:12px 0 16px}
progress::-webkit-progress-bar{background:#dce8e2;border-radius:6px}
progress::-webkit-progress-value{background:#167457;border-radius:6px}
.date{margin-bottom:8px}
.date button,.record,.actions button{background:#e7f2eb;border-radius:12px;justify-content:center}
.date button{font-size:1.5rem}
.record{flex:none;font-size:.875rem;padding:0 10px}
article{background:white;border:1px solid #dae5df;padding:0 16px 6px;border-radius:18px;margin-top:14px}
.row{border-top:1px solid #e5ece8;padding:7px 0}
.paper{margin-left:auto;flex:none;justify-content:center;font-size:.875rem}
.motion-title{display:flex;align-items:center;flex-wrap:wrap;gap:0 4px}
.motion-title button{font-weight:600;justify-content:center}
.stem{font-size:1rem;color:inherit}
.result button+a{margin-inline-start:20px}
.choice{display:flex;width:100%;margin:6px 0;padding:8px 12px;border:1px solid #d2dfd9;border-radius:10px;color:inherit}
.choice:disabled{color:inherit;opacity:1}
.choice[aria-pressed=true]{border:2px solid #15664e;background:#e7f2eb;font-weight:600}
small,p{color:#53675f;font-weight:400;font-size:.9rem}
p{margin:10px 0}
.actions{flex-wrap:wrap;justify-content:flex-start}
.actions button{padding:6px 12px}
.actions button:first-child,.calendar [aria-pressed=true]{background:#15664e;color:white}
.calendar{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));text-align:center;padding:10px 0}
.calendar button{flex-direction:column;border-radius:10px;min-width:0}
.calendar button:first-of-type{grid-column:4}
.calendar small{color:inherit;font-size:.8rem}
.complete{background:#e3f3ea}
label,input{display:block;margin:.4rem 0}
input{font:inherit;min-height:44px;border:1px solid #899d94;border-radius:8px;padding:6px;width:100%;box-sizing:border-box}
[role=alert]{color:#a12a1f}
@media(max-width:430px){article{padding-inline:12px}.sprint{font-size:.95rem}.line{gap:6px}.calendar{margin-inline:-10px}}
</style>
