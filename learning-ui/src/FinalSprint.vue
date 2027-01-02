<script setup>
import {computed,ref,onMounted,onUnmounted} from 'vue';
import SprintMotionGraph from './SprintMotionGraph.vue';
import SprintHistory from './SprintHistory.vue';
import {dates,label,subjects,stages,tasks,readSprint,writeSprint,nextDay,matchesAnswer,sprintAttempt,canWorkOnTask} from './final-sprint.js';
import SprintPractice from './SprintPractice.vue';
import {budgets,firstDay,sprintPlan} from './sprint-plan.js';
const props=defineProps({date:String,storage:Object,papers:Function});
const figures=import.meta.glob('./sprint-figures/*.svg',{eager:true,query:'?inline',import:'default'});
const today=dates.indexOf(props.date);
const requested=dates.indexOf(new URLSearchParams(location.search).get('sprintDate'));
const selected=ref(requested<0?Math.max(0,today):requested);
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
const rows=computed(()=>sprintPlan(records.value,today));
const required=computed(()=>rows.value.filter(t=>!t.optional));
const total=computed(()=>required.value.filter(t=>t.done).length);
const days=computed(()=>dates.map((_,i)=>{
 const items=rows.value.filter(t=>t.day===i);
 const must=items.filter(t=>!t.optional),count=must.filter(t=>t.done).length;
 return {items,count,size:must.length,state:!must.length?'已顺延':count===must.length?'已完成':count?'进行中':'待完成'};
}));
const day=computed(()=>days.value[selected.value]);
const groups=computed(()=>subjects.map((name,s)=>{
 const all=day.value.items.filter(t=>t.subject===s),must=all.filter(t=>!t.optional);
 const items=all.filter(t=>!t.focus),practice=all.filter(t=>t.focus);
 const count=must.filter(t=>t.done).length;
 const questions=items.reduce((n,t)=>n+(t.items?.length||0),0);
 const blocks=[
  ['错题复测',practice.filter(t=>t.retry)],
  ['今日必练',practice.filter(t=>!t.retry&&!t.optional)],
  ['自主加练',practice.filter(t=>t.optional)]
 ].filter(([,list])=>list.length);
 return {name,s,items,count,size:must.length,questions,blocks,theme:practice.find(t=>!t.retry)?.theme,finished:count===must.length};
}).filter(g=>g.size||g.items.length||g.blocks.length).sort((a,b)=>Number(a.finished)-Number(b.finished)));
const opened=ref({});
const expanded=g=>opened.value[g.s]??!g.finished;
const pending=computed(()=>rows.value.filter(t=>t.retry&&!t.done));
const past=computed(()=>required.value.find(t=>t.day<today&&!t.done));
const names=['math','physics','english'];
const canWork=t=>canWorkOnTask(t,today);
function choose(i){
 if(!dates[i])return;
 selected.value=i;calendar.value=false;current.value=null;opened.value={};
 // 平台返回时按离开前的网址重建页面。切换日期不增加返回层级。
 const url=new URL(location.href);
 url.searchParams.set('sprintDate',dates[i]);
 history.replaceState(history.state,'',url);
}
function commit(t,previous,value){
 try{
  const latest=readSprint(props.storage)[t.id]||{};
  if(JSON.stringify(latest)!==JSON.stringify(previous))throw Error();
  records.value=writeSprint(props.storage,t.id,value);
  opened.value[t.subject]=true;error.value='';return true;
 }catch{error.value='记录已变化或空间不足，请保留本页并检查作答。';return false;}
}
function save(t,value){
 try{records.value=writeSprint(props.storage,t.id,value);current.value=null;error.value=''}
 catch{error.value='进度未能记下，请保留本页并再次操作。'}
}
function finish(t,weak=false,selfCheck){
 const r=records.value[t.id]||{};
 const repeat=weak||!!t.items&&!t.help&&!t.reading&&!t.retry&&!t.warmup&&!t.match&&!t.practiceSet;
 const attempt=r.checked||sprintAttempt(t,answers.value,props.date);
 const history=[...(r.history||[]),{...attempt,weak,selfCheck,notes:t.exam?r.draft:undefined}];
 save(t,{...r,history,checked:undefined,notes:t.exam?r.draft:undefined,end:undefined,draft:undefined,done:true,weak:repeat,pass:t.retry&&!weak,errors:(r.errors||0)+Number(weak),
  due:repeat?nextDay(Math.max(today,t.day)):null,at:props.date});
}
function detail(t){
 current.value=current.value===t.id?null:t.id;
 const record=records.value[t.id];
 answers.value=t.done?[]:[...(record?.draft||[])];
 marked.value=!t.done&&!!record?.checked;
}
function draft(t){
 const checked=marked.value?sprintAttempt(t,answers.value,props.date):undefined;
 try{records.value=writeSprint(props.storage,t.id,{...records.value[t.id],checked,draft:[...answers.value]});error.value=''}
 catch{error.value='答案未能保留，请先不要离开。'}
}
function correct(item,i){
 return matchesAnswer(answers.value[i]||'',item[1]);
}
function judgment(task,i){
 if(task.selfCheckFrom!=null&&i>=task.selfCheckFrom)return;
 return correct(task.items[i],i)?'correct':'incorrect';
}
async function open(t,number=t.number){
 try{await props.papers(names[t.subject],{match:t.match,number})}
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
 <nav>
  <a href="index.html"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>首页</a>
  <h1 id="sprint-title">期末冲刺</h1>
  <button :aria-expanded="calendar" @click="calendar=!calendar"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="4"/><path d="M7 3v4m10-4v4M3 10h18M8 15h2m4 0h2"/></svg>{{calendar?'收起':'日历'}}</button>
 </nav>
 <div class="overview">
  <svg class="ridge" viewBox="0 0 340 160" aria-hidden="true">
   <circle cx="243" cy="63" r="36" fill="#ffce79"/>
   <path fill="#ffffff" d="M50 68q0-8 13-8c3-16 31-18 36 0q17-2 18 8zM268 38q0-6 10-6c3-12 22-12 26 0q12-1 13 6z"/>
   <path fill="#bccffa" d="m0 160 104-73 33 18 56-45 46 39 52-32 49 21v72z"/>
   <path fill="#819fed" d="m50 160 112-68 21 5 44-38q6-5 12 0l101 85v16z"/>
   <path fill="#fff" d="m202 81 25-22q6-5 12 0l24 20-21-6-8 8-8-9z"/>
   <path stroke="#304d98" stroke-width="3" d="M233 57V14"/>
   <path fill="#fa674b" d="M234 15q10-5 20 0t20 0l-7 9 7 9q-10 5-20 0t-20 0z"/>
   <path fill="#506fd1" d="M0 160q112-83 206-33l35-18q60-31 99-14v65z"/>
   <path fill="#304fab" d="M102 160q60-48 140-24t98-5v29z"/>
   <path fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="5 6" d="M52 160q42-47 111-41t61-31"/>
  </svg>
  <div class="overview-copy">
   <div class="stage">第 {{selected+1}} 天 <span>/ {{dates.length}}</span></div>
   <h2>{{selected>=firstDay?(day.items.some(t=>t.exam)?'限时模拟与专项练习':'今日专项突破'):stages[Math.floor(selected/7)]}}</h2>
   <div class="overall">总进度 <b>{{total}} / {{required.length}}</b></div>
   <progress aria-label="冲刺计划完成进度" :value="total" :max="required.length"/>
  </div>
 </div>
 <section v-if="calendar" class="calendar" :aria-label="dates.length+' 天冲刺日历'">
  <strong>{{label(0)}} — {{label(dates.length-1)}}</strong>
  <span v-for="d in '一二三四五六日'" :key="d">{{d}}</span>
  <button v-for="(d,i) in days" :key="i" :aria-label="label(i)+d.state" :aria-pressed="selected===i"
    :class="{complete:d.state==='已完成'}" @click="choose(i)">
   {{i===8?'1/1':+dates[i].slice(-2)}}<small>{{d.state==='已完成'?'✓':d.state==='进行中'?'部分':i===today?'今天':'·'}}</small>
  </button>
 </section>
 <div class="line date">
  <div><h2>{{label(selected)}} 周{{'四五六日一二三'[selected%7]}}</h2>
   <span v-if="day.size" role="status">已完成 {{day.count}} / {{day.size}} · {{day.count===day.size?'全部完成':'剩余 '+(day.size-day.count)+' 项'}}</span>
   <span v-if="selected>=firstDay">{{day.items.some(t=>t.exam)?'模拟科目按卷面计时':'三科约 '+budgets(selected).reduce((a,b)=>a+b,0)+' 分钟，含复测'}} · 加练自选</span>
  </div>
  <div class="pager">
   <button v-if="today>=0&&selected!==today" @click="choose(today)">今天</button>
   <button aria-label="前一天" :disabled="!selected" @click="choose(selected-1)">‹</button>
   <button aria-label="后一天" :disabled="selected===dates.length-1" @click="choose(selected+1)">›</button>
  </div>
 </div>
 <p v-if="today<0">明天开始，今天可以提前做本页的练习。</p>
 <button v-if="past&&selected===today" @click="choose(past.day)">{{label(past.day)}} 还有任务未完成 →</button>
 <p v-if="error" role="alert">{{error}}</p>

 <p v-if="!day.items.length">当天任务已顺延。</p>
 <template v-for="g in groups" :key="g.s">
  <article :class="[names[g.s],{finished:g.finished}]">
   <h3><button :aria-expanded="expanded(g)" @click="opened[g.s]=!expanded(g)">
    <span class="symbol" aria-hidden="true">
     <svg v-if="g.s===0" viewBox="0 0 24 24"><path d="M3 7h7M6.5 3.5v7M14 7h7M4 14l5 5m-5 0 5-5m5 1h7m-7 4h7"/></svg>
     <svg v-else-if="g.s===1" viewBox="0 0 24 24"><ellipse v-for="angle in [0,60,120]" :key="angle" cx="12" cy="12" rx="11" ry="4.4" :transform="'rotate('+angle+' 12 12)'"/></svg>
     <template v-else>Aa</template>
    </span>
    {{g.name}} <span class="count">{{g.theme?budgets(selected)[g.s]+' 分钟 · ':g.questions?g.questions+' 题 · ':''}}{{g.finished?'✓ 已完成':g.count+' / '+g.size+' 项'}}</span>
    <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
   </button></h3>
   <div v-if="g.theme" v-show="expanded(g)">
    <h4>{{g.theme}}</h4>
    <SprintPractice v-for="[title,list] in g.blocks" :key="selected+'-'+title" :title="title" :items="list" :today="today" :records="records" :commit="commit" :schedule="pending"/>
   </div>
   <small v-if="expanded(g)&&g.items.some(t=>t.archive)">原计划作答记录 · 不计入必练</small>
   <div v-show="expanded(g)" v-for="t in g.items" :key="t.id" class="row" :class="{done:t.done}">
    <div class="line">
     <div v-if="t.question&&t.href" class="motion-title">
      <a :href="t.href">{{t.title.split(' · 第')[0]}}</a>
      <span aria-hidden="true"> · </span>
      <button :aria-expanded="current===t.id" :aria-label="'展开题目 · '+t.title" @click="detail(t)">第{{t.number}}题</button>
     </div>
     <button v-else-if="t.items" :aria-expanded="current===t.id" @click="detail(t)">{{t.title}}</button>
     <a v-else-if="t.href" :href="t.href">{{t.title}}</a>
     <button v-else :aria-expanded="current===t.id" @click="detail(t)">{{t.title}}</button>
     <button v-if="t.match&&t.question" class="paper" :aria-label="'查看原卷 · '+t.title" @click="open(t)">原卷</button>
     <button class="record" :aria-label="t.title+'，'+(t.done?'已完成':t.items?'作答':'记录结果')" :aria-expanded="current===t.id" :disabled="!canWork(t)" @click="detail(t)">{{current===t.id?'收起':t.done?'✓ 已完成':!canWork(t)?'待学习':t.items?'作答':'记录'}}</button>
    </div>
    <strong v-if="records[t.id]?.end">{{timeLeft(t)}}</strong>
    <p v-if="records[t.id]?.notes?.[0]">待加强 · {{records[t.id].notes[0]}}</p>
    <small v-if="t.done&&records[t.id]?.weak">{{pending.some(x=>x.id===t.id)?label(pending.find(x=>x.id===t.id).day)+' 独立复测':'考前回顾'}}</small>
    <small v-if="t.done&&records[t.id]?.pass">已独立通过复测</small>
    <div v-if="current===t.id" class="result">
     <div v-if="t.originalNumbers">按原卷错题改编
      <button v-for="number in t.originalNumbers" :key="number" class="paper" @click="open(t,number)">原卷第{{number}}题</button>
     </div>
     <template v-if="t.question">
      <p class="stem">{{t.question.stem}}</p>
      <img v-if="t.question.figure" class="paper-figure" :src="figures['./sprint-figures/'+t.question.figure+'.svg']" :alt="t.title+'示意图'">
      <div v-if="t.question.graphs" class="motion-graphs">
       <SprintMotionGraph v-for="graph in t.question.graphs" :key="graph.axis" :graph="graph"/>
      </div>
      <ol v-if="t.question.parts"><li v-for="part in t.question.parts" :key="part">{{part}}</li></ol>
      <div v-if="t.question.options" role="group" :aria-label="t.title">
       <button v-for="(option,i) in t.question.options" :key="i" class="choice"
        :aria-pressed="(t.done?records[t.id].history?.at(-1)?.rows[0]?.answer:answers[0])==='ABCD'[i]" :disabled="marked||t.done||!canWork(t)"
        @click="answers[0]='ABCD'[i];draft(t)">{{'ABCD'[i]}}. {{option}}</button>
       <strong v-if="marked" :data-judgment="judgment(t,0)">{{correct(t.items[0],0)?'回答正确':'请订正 · 正确选项 '+t.question.answer}}</strong>
      </div>
      <p v-if="marked">{{t.question.reason}}</p>
     </template>
     <p v-if="t.patternGroup" class="stem">第 112 页 · 第二大题<br>写出各句的基本句型，可选 SV、SVO、SVP、SVOO、SVOC。</p>
     <template v-if="t.reading">
      <template v-for="(item,i) in t.items" :key="i">
       <section v-if="t.reading[i]">
        <strong>{{t.reading[i].heading}}</strong>
        <p v-for="line in t.reading[i].paragraphs" :key="line" class="stem" lang="en">{{line}}</p>
       </section>
       <label v-if="!t.done">{{item[0]}}
        <textarea v-if="i>=t.selfCheckFrom" v-model="answers[i]" rows="2" @input="draft(t)" :readonly="marked||!canWork(t)" spellcheck="false"></textarea>
        <input v-else v-model="answers[i]" @input="draft(t)" :readonly="marked||!canWork(t)" autocomplete="off" autocapitalize="off" spellcheck="false">
        <strong v-if="marked" :data-judgment="judgment(t,i)">{{i>=t.selfCheckFrom?'参考答案 · '+item[1]:correct(item,i)?'✓ 正确':'请订正 · '+item[1]}}</strong>
        <small v-if="marked">{{item[2]}}</small>
       </label>
      </template>
     </template>
     <template v-if="t.done">
      <SprintHistory :task="t" :record="records[t.id]"/>
      <button class="undo" @click="save(t,{defer:records[t.id].defer,history:records[t.id].history})">撤销完成记录</button>
     </template>
     <template v-else>
      <template v-if="t.exam">
       <button @click="open(t)">选择{{g.name}}试卷</button>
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
       <template v-for="(item,i) in t.question?.options||t.reading?[]:t.items" :key="i">
        <fieldset v-if="item[3]">
         <legend>{{i+1}}. {{item[0]}}</legend>
         <button v-for="(option,j) in item[3]" :key="j" class="choice"
          :aria-pressed="answers[i]==='ABCD'[j]" :disabled="marked||!canWork(t)"
          @click="answers[i]='ABCD'[j];draft(t)">{{'ABCD'[j]}}. {{option}}</button>
         <template v-if="marked">
          <strong :data-judgment="judgment(t,i)">{{correct(item,i)?'✓ 正确':'请订正 · 正确选项 '+item[1]}}</strong>
          <p>{{item[2]}}</p>
         </template>
        </fieldset>
        <label v-else>{{t.practiceSet?(i+1)+'. ':''}}{{item[0]}}
        <SprintMotionGraph v-if="t.itemGraphs" :graph="t.itemGraphs[i]"/>
        <textarea v-if="t.selfCheckFrom===0" v-model="answers[i]" rows="2" @input="draft(t)" :readonly="marked||!canWork(t)"></textarea>
        <input v-else v-model="answers[i]" @input="draft(t)" :readonly="marked||!canWork(t)" autocomplete="off" autocapitalize="off" spellcheck="false">
        <strong v-if="marked" :data-judgment="judgment(t,i)">{{t.selfCheckFrom===0?'参考答案 · '+item[1]:correct(item,i)?'✓ 正确':'请订正 · '+item[1]}}</strong>
        <small v-if="marked&&item[2]"> {{item[2]}}</small>
        </label>
       </template>
       <button v-if="!marked" :disabled="!canWork(t)||!t.items.every((_,i)=>answers[i]?.trim())" @click="marked=true;draft(t)">核对答案</button>
       <a v-if="t.help&&!t.question" :href="t.help">回顾知识点</a>
      </template>
      <div v-if="canWork(t)" class="actions">
       <template v-if="marked&&t.selfCheckFrom!=null">
        <button @click="finish(t,!t.items.slice(0,t.selfCheckFrom).every(correct),true)">{{t.reading?'简答均正确':'核对正确'}}</button>
        <button @click="finish(t,true,false)">{{t.reading?'简答需复测':'需要复测'}}</button>
       </template>
       <button v-else-if="!t.items||marked" @click="finish(t,!!t.items&&!t.items.every(correct))">{{t.items?'记下结果':t.retry?'独立答对':'已完成'}}</button>
       <button v-if="!t.items&&!t.exam" @click="finish(t,true)">{{t.retry?'仍需练习':'已订正，需复测'}}</button>
     <button v-if="selected<=today&&!t.retry&&!t.exam&&!t.archive&&!records[t.id]?.end&&nextDay(today)!=null&&g.items.some(other=>!other.retry&&other.id!==t.id)" @click="save(t,{...records[t.id],defer:nextDay(today)})">移至{{label(nextDay(today))}}</button>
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
.sprint{--ink:#19273f;--blue:#274fb9;--muted:#56657c;--green:#167153;--rule:#e7ebf2;width:min(100%,780px);margin:auto;text-align:left;color:var(--ink);font:1rem/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;padding-bottom:48px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.sprint *{box-sizing:border-box}
nav,.line,.pager,.actions,h3 button,.overall{display:flex;align-items:center;gap:10px;justify-content:space-between}
.sprint h1,.sprint h2,.sprint h3,.sprint p{margin:0;letter-spacing:0}
.sprint button,.sprint a{font:inherit;display:inline-flex;align-items:center;min-height:44px;min-width:44px;text-align:left;color:var(--blue);border:0;background:none;padding:4px 0;text-decoration:none;cursor:pointer;gap:5px}
.sprint button:disabled{color:var(--muted);cursor:default}
.sprint :is(button,a):active{opacity:.7}
.sprint :focus-visible{outline:3px solid #315fd7;outline-offset:2px}
nav{margin-bottom:14px}
.sprint nav :is(button,a){font-weight:550;font-size:.94rem}
.sprint h1{font-size:1.35rem;font-weight:720}
nav svg,h3 svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.overview{background:linear-gradient(108deg,#e3ebff,#edf3ff 60%,#dae8ff);border-radius:22px;position:relative;overflow:hidden;isolation:isolate}
.ridge{position:absolute;bottom:0;right:0;height:100%;max-width:55%;z-index:-1}
.overview-copy{width:52%;padding:20px 0 22px 25px}
.stage{font-weight:650;color:#324f9c;font-size:.94rem}
.stage span{font-weight:450;color:#50618a}
.sprint h2{font-size:1.28rem;line-height:1.35}
.sprint .overview h2{font-size:1.55rem;color:#182f62;margin:4px 0 15px}
.overall{font-size:.875rem;color:#394e7c}
progress{appearance:none;border:none;width:100%;height:6px;accent-color:#4469cf;display:block;margin-top:6px}
progress::-webkit-progress-bar{background:#cad7f6;border-radius:6px}
progress::-webkit-progress-value{background:#4469cf;border-radius:6px}
.date{margin:24px 2px 14px;flex-wrap:wrap}
.date span,.sprint small,.sprint p{color:var(--muted);font-size:.9rem}
.date span{display:block;margin-top:3px}
.pager{gap:6px}
.sprint .pager button{background:white;border-radius:12px;justify-content:center;box-shadow:0 1px 3px #142f5610;font-weight:550}
.sprint .pager button[aria-label]{font-size:1.55rem;color:var(--ink);line-height:1}
.sprint .pager button:disabled{color:#96a2b5}
.sprint article,.calendar{background:white;box-shadow:0 2px 8px #162c5108,0 0 0 1px #223b5c08;padding:0 20px;border-radius:18px;margin:12px 0}
.sprint h3{font-size:1.08rem}
.sprint h4{font-size:1rem;margin:0 0 12px;line-height:1.5}
.sprint h3 button{width:100%;min-height:62px;gap:10px;color:var(--ink);font-weight:650}
.symbol{width:34px;height:34px;display:grid;place-items:center;border-radius:10px;background:#e8efff;color:#355ac9}
.physics .symbol{background:#f1ebff;color:#7249c6}
.physics svg{stroke-width:1.4}
.english .symbol{background:#fff0da;color:#a54a0a;font:600 1.05rem Georgia,serif}
.count{margin-left:auto;font-size:.875rem;color:var(--muted);font-weight:500}
.finished .count,.sprint .done .record{color:var(--green)}
.chevron{color:#63718a;width:18px}
[aria-expanded=true] .chevron{transform:rotate(180deg)}
.row{border-top:1px solid var(--rule);padding:6px 0}
.sprint .row>.line>:first-child,.sprint .motion-title a{color:var(--ink);font-weight:500}
.sprint .done>.line>:first-child,.sprint .done .motion-title a{color:var(--muted)}
.sprint .record,.sprint .actions button,.sprint .result>button{flex:none;justify-content:center;padding:6px 14px;background:#edf2ff;border-radius:12px;font-size:.9rem;font-weight:550}
.sprint .record:disabled{background:#f4f5f8}
.sprint .done .record{background:transparent;padding:0 4px}
.sprint .paper{margin-left:auto;flex:none;justify-content:center;font-size:.875rem}
.motion-title{display:flex;align-items:center;flex-wrap:wrap;gap:0 4px}
.sprint .motion-title button{font-weight:650;justify-content:center}
.result{padding:6px 0 12px}
.paper-figure{display:block;margin:10px auto;width:min(100%,340px);max-height:300px;object-fit:contain}
.motion-graphs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:10px}
.sprint p{margin:10px 0}
.sprint .stem{font-size:1rem;color:inherit}
.result button+a{margin-inline-start:18px}
.result label strong+small{display:block;margin-top:4px}
.result fieldset{min-width:0;margin:0 0 16px;padding:0;border:0}
.result legend{padding:0;max-width:100%;overflow-wrap:anywhere}
.sprint .result fieldset .choice{overflow-wrap:anywhere}
.sprint .choice{display:flex;width:100%;margin:7px 0;padding:9px 14px;border:1px solid #ced7e6;border-radius:12px;color:inherit}
.sprint .choice:disabled{opacity:1;color:var(--ink)}
.sprint .choice[aria-pressed=true]{box-shadow:inset 0 0 0 1px var(--blue);border-color:var(--blue);background:#edf3ff;color:#203d98;font-weight:600}
.actions{flex-wrap:wrap;justify-content:flex-start;margin-top:10px}
.calendar{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));text-align:center;padding:14px}
.calendar strong{grid-column:1/-1;padding-bottom:12px}
.calendar span{font-size:.875rem;color:var(--muted)}
.sprint .calendar button{flex-direction:column;border-radius:10px;min-width:0;gap:0}
.calendar button:first-of-type{grid-column:4}
.sprint .calendar small{color:inherit;font-size:.8rem}
.sprint .complete{background:#e5f5ee;color:var(--green)}
.sprint .actions button:first-child,.sprint .calendar [aria-pressed=true],.sprint .result>button:enabled:not(.undo){background:var(--blue);color:white}
label,input,textarea{display:block;margin:.5rem 0}
input,textarea{font:inherit;min-height:44px;border:1px solid #8a99b0;border-radius:10px;padding:8px 12px;width:100%}
.sprint [role=alert]{color:#a12a1f}
@media(hover:hover){.sprint .row a:hover,.sprint .line>button:first-child:hover,.motion-title button:hover{text-decoration:underline;text-underline-offset:4px}}
@media(max-width:650px){
 .sprint article{padding-inline:14px}
 .sprint .line{gap:6px}
 .overview-copy{width:62%;padding:16px 0 18px 16px}
 .sprint .overview h2{font-size:1.14rem;margin:5px 0 13px}
 .ridge{max-width:51%;height:auto;right:-6%}
 .overall{max-width:90%;font-size:.81rem}
 progress{width:90%}
 .sprint .record{padding-inline:10px}
 .calendar{padding-inline:0;margin-inline:-8px}
 .date{margin-top:18px}
 .sprint h3 button{min-height:56px}
}
@media(max-width:370px){.ridge{max-width:43%}.overview-copy{width:69%}.sprint article{padding-inline:10px}.sprint .row>.line{font-size:.94rem}.pager{gap:2px}}
</style>
