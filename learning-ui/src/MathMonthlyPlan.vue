<script setup>
import {computed,ref,shallowRef,watch,nextTick,onMounted,onBeforeUnmount} from 'vue';
import {durations,localDay,readPlan,savePlan,schedule,startCheck,grade,questionsFor} from './math-monthly-plan.js';

const props=defineProps({context:{type:Object,required:true},compact:Boolean,subject:{type:String,default:'math'}});
const physics=props.subject==='physics',english=props.subject==='english',name=physics?'物理':english?'英语':'数学';
const figures={24:'水面倒影、镜中烛焰和凸透镜的作图底图',28:'水温随时间变化的空白作图网格'};
const duckIcon='companion-duck/icon.svg';
const state=shallowRef(null),today=ref(localDay()),screen=ref('today'),error=ref(''),heading=ref(null);
const answers=ref([]),resultNo=ref(null),lessonNo=ref(null);
const plan=computed(()=>state.value?.plan);
const agenda=computed(()=>state.value&&schedule(state.value,today.value,props.context.needsReview));
const task=computed(()=>{
 if(!agenda.value)return null;
 const no=screen.value==='result'?resultNo.value:screen.value==='lesson'?lessonNo.value:screen.value==='check'?plan.value.draft?.no:null;
 return no?agenda.value.rows.find(r=>r.no===no):agenda.value.lead||agenda.value.followup;
});
const questions=computed(()=>questionsFor(props.subject,task.value.no,screen.value==='result'?task.value.record.round-1:plan.value.draft.round));
const summary=computed(()=>agenda.value.days===null?'':agenda.value.days<0?'考试日期已过':agenda.value.days===0?'今天考试':'距考试 '+agenda.value.days+' 天');
const course=(id,wrong=false)=>english?props.subject+'-course.html?'+new URLSearchParams({
 unit:state.value.evidence[id]?.unit||task.value.unit,...(wrong?{practice:1,sourceView:'wrong',sourceTopic:id}:{})}):props.subject+'-course.html?'+new URLSearchParams({
 chapter:state.value.evidence[id]?.unit||task.value.unit,node:id,...(wrong?{practice:1,sourceView:'wrong',sourceTopic:id}:{})});
function refresh(){
 today.value=localDay();
 try{
  const next=readPlan(props.context.storage,props.context.validGrade,props.subject);
  const changed=JSON.stringify(plan.value)!==JSON.stringify(next.plan);
  state.value=next;
  if(changed||(!task.value||task.value.cleared)&&screen.value==='lesson'){
   screen.value='today';
   answers.value=next.plan.draft?.answers.slice()||[];
   error.value='';
  }
 }catch{state.value=null;error.value='暂时无法读取'+name+'计划，请重新打开'+name+'目录。';}
}
watch(()=>props.context,refresh,{immediate:true});
let timer;
onMounted(()=>{timer=setInterval(()=>{if(today.value!==localDay())refresh();},30000);});
onBeforeUnmount(()=>clearInterval(timer));
function show(name){
 screen.value=name;error.value='';
 nextTick(()=>{heading.value?.focus({preventScroll:true});heading.value?.scrollIntoView({block:'nearest'});});
}
function commit(next){
 try{
  savePlan(props.context.storage,plan.value,next,props.subject);
  state.value={...state.value,plan:next};
  error.value='';return true;
 }catch{error.value='这次记录未能保留，请检查是否在其他页面作答。先别离开本页。';return false;}
}
function lesson(row){
 lessonNo.value=row.no;
 show('lesson');
}
function begin(){
 if(plan.value.draft&&plan.value.draft.no!==task.value.no)return;
 if(!plan.value.draft){
  const next=startCheck(plan.value,task.value);
  if(!commit(next))return;
  answers.value=next.draft.answers.slice();
 }
 show('check');
}
function answer(i,value){
 answers.value[i]=value;
 commit({...plan.value,draft:{...plan.value.draft,answers:answers.value.slice()}});
}
function submit(){
 if(!plan.value.draft||screen.value!=='check')return;
 try{
  const next=grade({...plan.value,draft:{...plan.value.draft,answers:answers.value.slice()}},new Date(),props.subject);
  resultNo.value=task.value.no;
  if(commit(next))show('result');
 }catch(e){error.value=e.message;}
}
function setExam(event){
 if(!event.target.validity.valid)return;
 commit({...plan.value,exam:event.target.value});
}
const source=row=>row.source||'第 '+(row.no===25?'25（2）':row.no===23?'23（2）':row.no)+' 题';
</script>
<template>
 <a v-if="compact&&agenda" class="duck-today" :href="'units.html?subject='+subject+'#'+subject+'-today'">
  <img :src="duckIcon" alt="" width="42" height="42">
  <span><small>{{name}} · {{physics?'月考与错题补弱':english?'期末冲刺·语法补弱':'12 月月考补弱'}}</small><strong>{{agenda.title}}</strong></span>
  <span class="go">{{plan.draft?'继续':agenda.lead?plan.minutes+' 分钟':'看计划'}} →</span>
 </a>
 <section v-else-if="!compact&&agenda" :aria-label="'小鸭'+name+'计划'" class="duck-plan">
  <header><img :src="duckIcon" width="36" height="36" alt=""><strong>小鸭推荐 · {{physics?'物理月考与错题':english?'期末冲刺语法补弱':'12 月数学月考'}}</strong>
   <button v-if="screen!=='today'" @click="show('today')">{{screen==='check'?'稍后继续':'回到计划'}}</button>
   <span v-else>剩余 {{agenda.weak.length}} / {{agenda.rows.length}}</span>
  </header>
  <h2 tabindex="-1" ref="heading">{{screen==='check'?(plan.draft.repeat?'隔日独立复测':'独立检验')+' · 两道新题':task?.title||agenda.title}}</h2>
  <template v-if="screen==='today'">
   <p v-if="task">{{source(task)}} · {{task.active?'检验还未提交，接着上次的进度做。':task.done?'复测已通过，继续完成未达标的复述或每日一练。':task.reason}}</p>
   <p v-else-if="agenda.next">明天先{{agenda.next.due?'复测':'练'}}「{{agenda.next.title}}」。{{agenda.next.failed?'先回顾方法，再换题检验。':''}}</p>
   <p v-else>本次月考的费曼复述和每日一练都已达标。</p>
   <div class="actions">
    <button v-if="task" class="main" @click="task.active||task.due?begin():lesson(task)">{{task.active?'继续检验':task.due?'开始隔日复测':task.failed?'再练关键一步':'开始补弱'}}</button>
    <button v-if="task?.learned&&!task.active&&!task.due&&!task.failed&&!task.done" @click="begin">直接检验</button>
    <span>{{plan.minutes}} 分钟 · 今日 {{agenda.used}} / {{Math.max(agenda.used,agenda.limit)}} 组</span>
   </div>
   <details>
    <summary>调整时间与考试日期 <span>{{summary||'未设考试'}}</span></summary>
    <div class="times" role="group" aria-label="每天可用时间">
     <button v-for="m in durations" :key="m" :aria-pressed="plan.minutes===m" @click="commit({...plan,minutes:m})">{{m}} 分钟</button>
    </div>
    <label>下次{{name}}考试 <input type="date" :min="today" :value="plan.exam" @change="setExam"></label>
    <button v-if="plan.exam" @click="commit({...plan,exam:''})">清除日期</button>
    <p>{{agenda.urgent?'临近考试，优先复测和综合题。':'先补反复出错的步骤，隔天换题复测。'}}</p>
    <p v-if="agenda.capacity!==null&&agenda.remaining">考前最多可安排 {{agenda.capacity}} 组次，含复测至少还需 {{agenda.remaining}} 组次。{{agenda.capacity<agenda.remaining?'先做排在前面的任务。':''}}</p>
   </details>
   <details v-if="agenda.weak.length">
    <summary>查看全部安排 <span>{{agenda.units}} 个单元 · {{agenda.points}} 个知识点</span></summary>
    <ol><li v-for="r in agenda.weak" :key="r.no">
     <span>{{source(r)}} · {{r.title}}</span>
     <button class="row-start" :aria-label="'开始补弱，'+source(r)" @click="lesson(r)">开始补弱</button>
     <strong>{{agenda.queue.includes(r)?'今天 · ':''}}{{r.status}}<small v-if="r.record"> · {{r.record.right.filter(Boolean).length}}/2</small></strong>
    </li></ol>
   </details>
   <p class="next" v-if="agenda.queue.length>1">接下来 · {{agenda.queue.slice(1).map(row=>row.title).join('、')}}</p>
  </template>
  <template v-else-if="screen==='lesson'">
   <p>{{source(task)}} · {{task.reason}}</p>
   <img v-if="physics&&figures[task.no]" class="drawing" :src="'physics-exam-figures/physics-monthly-202612-q'+task.no+'.svg'" :alt="figures[task.no]" :width="task.no===24?564:250">
   <p class="example">{{task.lesson}}</p>
   <p><b>自己讲一遍</b>　{{task.recall}}</p>
   <div v-for="point in task.points" :key="point.id" class="goal">
    <strong>{{point.title}}</strong>
    <div class="steps">
     <a :href="course(point.id)+'&recall=1'">闭卷复述{{point.recall?' · 已达标':' →'}}</a>
     <a v-if="!english" :href="course(point.id)+'&oral=1'">AI 口试</a>
     <a :href="course(point.id)+'&daily=1'">每日一练{{point.daily?' · 已达标':' →'}}</a>
    </div>
   </div>
   <p class="next">复述达到 8 分且无关键错误，每日一练四题全对后，移出补弱列表。</p>
   <div class="actions"><a :href="course(task.node)">回课堂学{{!physics&&task.extra?'乘除':''}}</a><a v-if="!physics&&task.extra" :href="course(task.extra)">回课堂学加减</a><a :href="course(task.node,true)">去错题库重练</a></div>
   <p v-if="plan.draft&&!task.active">{{source(agenda.lead)}}还有未提交的检验，回到计划可继续。</p>
   <button v-else-if="!task.done&&!task.waiting" class="main" @click="begin">{{task.active?'继续检验':'收起讲解，独立检验'}}</button>
   <p v-else>{{task.done?'独立复测已通过':'明天换题复测'}}</p>
  </template>
  <form v-else-if="screen==='check'" @submit.prevent="submit" autocomplete="off">
   <p>不看提示，独立完成。两题一起提交后看反馈。</p>
   <fieldset v-for="(q,i) in questions" :key="i">
    <legend>{{i+1}}. {{q.prompt}}</legend>
    <template v-if="q.options">
     <button type="button" v-for="(option,j) in q.options" :key="option" class="option" :aria-pressed="answers[i]===option" @click="answer(i,answers[i]===option?'':option)">{{'ABCD'[j]}}　{{option}}</button>
    </template>
    <input v-else type="text" :aria-label="'第 '+(i+1)+' 题答案'" inputmode="numeric" maxlength="8" placeholder="只填整数" :value="answers[i]" @input="answer(i,$event.target.value)">
   </fieldset>
   <button type="submit" class="main">提交独立检验</button>
  </form>
  <template v-else>
   <p class="outcome" role="status" :data-judgment="task.record.right.every(Boolean)?'correct':'incorrect'">{{task.record.right.filter(Boolean).length}} / 2 题正确 · {{task.done?'隔日复测通过':task.waiting?'今天独立答对，明天换题复测':'还要巩固，下次换题再试'}}</p>
   <div v-for="(q,i) in questions" :key="i" class="review" :class="{miss:!task.record.right[i]}">
    <strong :data-judgment="task.record.right[i]?'correct':'incorrect'">{{i+1}}. {{task.record.right[i]?'答对':'再想想'}} · 你的答案为 {{task.record.answers[i]}}</strong>
    <p>{{q.prompt}}</p><p>{{q.why}}</p>
   </div>
   <button class="main" @click="show('today')">{{agenda.lead||agenda.followup?'查看下一步':'完成今天的学习'}}</button>
  </template>
  <p v-if="error" role="alert">{{error}}</p>
 </section>
 <p v-else-if="error" role="alert">{{error}}</p>
</template>
<style scoped>
.duck-plan,.duck-today{--ink:#19372f;--accent:#19674f;--divider:#d9e4de;box-sizing:border-box;color:var(--ink);background:#fff;border:1px solid var(--divider);border-radius:20px;text-align:left;margin:0 0 20px;line-height:1.55;font-size:16px;overflow-wrap:anywhere}
.duck-today,.duck-plan header,.actions,.times,.duck-plan label,.duck-plan li{display:flex;align-items:center;gap:10px}
.duck-today{padding:14px 16px;background:#edf6ee;text-decoration:none}
.duck-today small,.duck-today strong{display:block}
.duck-today small,.duck-today .go,.duck-plan header,.duck-plan summary,.actions span,.duck-plan .next,.duck-plan li{font-size:14px}
.duck-today .go,.duck-plan header>:last-child,.duck-plan summary span{margin-left:auto;color:var(--accent);flex-shrink:0}
.duck-plan{padding:18px 22px;background:linear-gradient(145deg,#edf6ee,#fff 72%)}
.duck-plan h2{margin:14px 0 6px;font-size:22px;line-height:1.35;color:var(--ink);outline:none}
.duck-plan p{margin:8px 0 14px;line-height:1.65;color:#41594f}
.duck-plan button,.duck-plan a,.duck-plan input{font:inherit;color:var(--accent);min-height:44px;box-sizing:border-box;background:none;border:0;cursor:pointer;padding:7px 0;text-align:left}
.duck-plan a{display:inline-flex;align-items:center;text-decoration:underline;text-underline-offset:4px}
.duck-plan .main,.duck-plan .option,.times button,.duck-plan input{padding:10px 14px;border:1px solid #a8bdb4;border-radius:12px;background:white}
.duck-plan .main{background:var(--accent);border-color:var(--accent);color:white;font-weight:600;text-align:center}
.duck-plan button[aria-pressed=true]{color:#12503c;box-shadow:inset 0 0 0 1px var(--accent);border-color:var(--accent);background:#dcf0e4;font-weight:600}
.duck-plan :is(button,summary,input,a):focus-visible,.duck-today:focus-visible{outline:3px solid #2164ae;outline-offset:2px}
.actions,.times,.duck-plan label{flex-wrap:wrap;margin:12px 0}
.duck-plan .actions{gap:8px 16px;font-size:16px}
.duck-plan .actions a{font-size:15px}
.duck-plan .actions .main{font-size:16px}
.duck-plan details,.duck-plan li+li{border-top:1px solid var(--divider)}
.duck-plan summary{min-height:44px;line-height:1.6;padding:12px 0;box-sizing:border-box;cursor:pointer;font-weight:600}
.duck-plan summary span{float:right;font-weight:400}
.duck-plan summary:after{content:'';display:block;clear:both}
.duck-plan ol{margin:0;padding:0}
.duck-plan li{justify-content:space-between;padding:10px 0}
.duck-plan li strong{flex:none;min-width:9em;text-align:right;color:var(--accent)}
.duck-plan li{flex-wrap:wrap;gap:4px 12px}
.duck-plan li>span{flex:1 1 180px}
.duck-plan .row-start,.steps a{padding:8px 12px;background:#e5f1e9;border-radius:10px;font-weight:600;color:#13573f;text-decoration:none}
.goal{margin:12px 0}
.steps{display:flex;gap:8px;margin-top:6px;font-size:14px;flex-wrap:wrap}
@media(max-width:600px){.duck-plan li>span{flex-basis:100%}.steps a{padding:8px;justify-content:center;flex:1;white-space:nowrap}}
@media(max-width:360px){.duck-plan header img{display:none}.duck-plan li strong{min-width:auto}}
.duck-plan .example,.duck-plan .review{background:#fff;border-left:3px solid var(--accent);padding:12px 14px;margin:14px 0}
.drawing{display:block;max-width:100%;height:auto;background:white;margin:12px auto}
.duck-plan .review p,.duck-plan .next{margin:4px 0}
.duck-plan fieldset{min-width:0;margin:20px 0;padding:0;border:none}
.duck-plan legend{font-weight:600;margin:0 0 8px;padding:0}
.duck-plan .option,.duck-plan input{display:block;width:100%;max-width:100%;margin-top:6px}
.duck-plan input[type=date]{width:auto;min-width:0}
.duck-plan [role=alert],.duck-plan .miss{color:#922e25;border-color:#ae453b}
@media(max-width:600px){.duck-plan{padding:14px}.duck-plan header{gap:6px;font-size:13px}.duck-plan header img{width:30px;height:30px}.duck-plan h2{font-size:20px}.times{gap:6px}.times button{flex:1;padding:8px 2px;text-align:center;font-size:14px}.duck-today{padding:12px}.duck-today strong{font-size:15px}.duck-plan .main{width:100%}}
</style>
