<script setup>
import { Cell,CellGroup } from 'vant';
import 'vant/es/cell/style';
import 'vant/es/cell-group/style';
import DailyQuote from './DailyQuote.vue';
import StudyMethods from './StudyMethods.vue';
import MathMonthlyPlan from './MathMonthlyPlan.vue';
import {subjectTask} from './today-tasks.js';
import {computed,ref,onMounted,onUnmounted} from 'vue';
import FinalSprint from './FinalSprint.vue';
import {active,dates} from './final-sprint.js';
import {localDay} from './math-monthly-plan.js';
const props=defineProps({model:{type:Object,required:true}});
const date=ref(localDay());
// The existing monthly and sprint plans refer to specific eighth-grade books.
const tasks=computed(()=>props.model.taskSubjects??['math','english','physics']);
const sprint=computed(()=>tasks.value.length===3&&active(date.value));
let timer;
function refresh(){
 date.value=localDay();
 if(props.model.todayTasks)document.title=(sprint.value?'期末冲刺':'今日任务')+' · 逆流';
}
onMounted(()=>{refresh();timer=setInterval(refresh,30000);window.addEventListener('pageshow',refresh)});
onUnmounted(()=>{clearInterval(timer);window.removeEventListener('pageshow',refresh)});
const daily=computed(()=>['english','physics'].filter(id=>tasks.value.includes(id)).map(id=>({
 name:id==='english'?'英语':'物理',
 ...subjectTask(id,props.model.dailyQuoteStorage,props.model.monthlyMath?.physicsNeedsReview)
})));
</script>
<template>
 <StudyMethods v-if="model.studyMethods" />
 <FinalSprint v-else-if="model.todayTasks&&sprint" :key="date" :date="date" :storage="model.dailyQuoteStorage" :papers="model.openPapers"/>
 <section v-else-if="model.todayTasks" class="today-tasks" aria-labelledby="today-title">
  <a href="index.html" class="home-link">← 返回首页</a>
  <h1 id="today-title">今日任务</h1>
  <p v-if="!tasks.length">当前教材暂无今日任务，请返回首页选择课程。</p>
  <MathMonthlyPlan v-if="model.monthlyMath" :context="model.monthlyMath" compact/>
  <MathMonthlyPlan v-if="model.monthlyPhysics" :context="model.monthlyPhysics" subject="physics" compact/>
  <MathMonthlyPlan v-if="model.monthlyEnglish" :context="model.monthlyEnglish" subject="english" compact/>
  <a v-for="item in daily" :key="item.name" class="daily-link" :href="item.href">
   <span><small>{{item.name}} · {{item.detail}}</small><strong>{{item.title}}</strong></span>
   <span>{{item.action}} →</span>
  </a>
 </section>
 <section v-else class="student-home" aria-label="选择学习内容">
  <CellGroup id="student-subjects" tabindex="-1" class="subjects student-subjects" :border="false">
   <Cell v-for="subject in model.subjects" :key="subject.id" tag="a" :href="`units.html?subject=${subject.id}`" class="subject-card student-subject" :class="subject.id" :data-subject="subject.id" :aria-labelledby="subject.id+'-title '+subject.id+'-topic'">
    <template #default>
     <span v-if="subject.id==='english'" class="subject-icon letters" aria-hidden="true">Aa</span>
     <span v-else class="subject-icon" aria-hidden="true"><svg v-if="subject.id==='math'" viewBox="0 0 64 64" fill="none"><rect x="11" y="9" width="42" height="46" rx="10" stroke="currentColor" stroke-width="2"/><path d="M22 22h20M25 33v12m-6-6h12m6-4 8 8m0-8-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><svg v-else viewBox="0 0 48 48" fill="none"><ellipse cx="24" cy="24" rx="20" ry="8" transform="rotate(-45 24 24)" stroke="currentColor" stroke-width="1.7"/><ellipse cx="24" cy="24" rx="20" ry="8" transform="rotate(45 24 24)" stroke="currentColor" stroke-width="1.7"/><circle cx="24" cy="24" r="3" fill="currentColor"/></svg></span>
     <div class="subject-copy"><h3 :id="subject.id+'-title'">{{subject.name}}</h3><p :id="subject.id+'-topic'">{{subject.description}}</p></div>
    </template>
   </Cell>
   <Cell v-if="tasks.length" tag="a" href="index.html?view=today" class="subject-card student-subject" aria-labelledby="tasks-title tasks-topic">
    <span class="subject-icon" aria-hidden="true">
     <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="6" y="8" width="36" height="34" rx="7"/><path d="M15 5v7m18-7v7M6 18h36M16 29l5 5 11-11"/>
     </svg>
    </span>
    <div class="subject-copy"><h3 id="tasks-title">{{sprint?'期末冲刺':'今日任务'}}</h3><p id="tasks-topic">{{sprint?dates.length+' 天 · 三科冲刺计划':tasks.length===3?'三科学习安排':'学习安排'}}</p></div>
   </Cell>
   <Cell tag="a" href="index.html?view=study-methods" class="subject-card student-subject study-methods" aria-labelledby="methods-title methods-topic">
    <span class="subject-icon" aria-hidden="true">
     <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M24 39C18 35 11 34 4 35V10Q15 8 24 14Q33 8 44 10V35Q33 34 24 39V14"/>
      <path d="M10 17l8 2m-8 5 8 2m12-7 8-2m-8 9 8-2"/>
     </svg>
    </span>
    <div class="subject-copy"><h3 id="methods-title">学习方法</h3><p id="methods-topic">记忆与复习技巧</p></div>
   </Cell>
  </CellGroup>
  <DailyQuote :storage="model.dailyQuoteStorage" />
 </section>
</template>
<style scoped>
@media(min-width:761px){#student-subjects.student-subjects{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:1024px){
 #student-subjects.student-subjects{grid-template-columns:repeat(auto-fit,minmax(min(100%,176px),1fr));gap:14px}
 #student-subjects.student-subjects .student-subject.van-cell{padding:26px 16px;min-width:0}
 #student-subjects .subject-copy p{font-size:14px}
}
.today-tasks{width:min(100%,760px);margin:auto;text-align:left;color:var(--ui-ink,#243a32)}
.today-tasks h1{font-size:26px;margin:12px 0 24px}
.today-tasks a{color:var(--ui-accent,#19674f);text-decoration:none}
.home-link{display:inline-flex;align-items:center;min-height:44px}
.daily-link{display:flex;align-items:center;justify-content:space-between;gap:12px;border-radius:18px;border:1px solid #d9e4de;background:#fff;margin:0 0 18px;padding:18px}
.daily-link strong,.daily-link small{display:block;line-height:1.6}
.daily-link small,.daily-link>span:last-child{font-size:14px;flex:none}
.daily-link strong{color:var(--ui-ink,#243a32);font-size:17px}
.today-tasks a:focus-visible{outline:3px solid #2164ae;outline-offset:2px}
.student-home{font:inherit;color:inherit}.student-home>.welcome{text-align:left;display:grid;grid-template-columns:64px 1fr;column-gap:18px;margin:0 0 40px;align-items:center}.student-home>.welcome h1{margin:0;padding:0;font-size:26px;letter-spacing:0}.student-home>.welcome p{margin:0;font-size:14px;letter-spacing:0;color:var(--ui-muted)}
.student-subjects{background:transparent}.student-subject.van-cell{display:flex;flex-direction:column;line-height:inherit;overflow:visible;min-height:244px;padding:28px;background:var(--ui-surface,#fff);border:1px solid var(--ui-line,#e0e6e1);border-radius:12px;color:var(--ui-ink,#25332c)}.student-subject.van-cell:after{display:none}.student-subject :deep(.van-cell__value){display:contents;color:inherit;text-align:inherit;overflow:visible}.student-subject :deep(.van-cell__value--alone){color:inherit}
@media(max-width:600px){.student-home>.welcome{grid-template-columns:52px 1fr;column-gap:14px;margin-bottom:28px}.student-home>.welcome h1{font-size:24px}.student-home>.welcome p{font-size:13px}.student-subject.van-cell{display:grid;min-height:148px;grid-template-columns:44px minmax(0,1fr);gap:14px 18px;padding:20px}}
</style>
