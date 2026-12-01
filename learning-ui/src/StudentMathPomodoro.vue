<script setup>
import {computed,ref,nextTick,onBeforeUnmount,watch} from 'vue';
import PomodoroStartButton from './PomodoroStartButton.vue';
import CompletionMark from './CompletionMark.vue';
import PomodoroSyncState from './PomodoroSyncState.vue';
const props=defineProps({model:{type:Object,required:true},actions:{type:Object,required:true},chapter:{type:Object,required:true},taskId:{type:String,default:''}});
const dialog=ref(null),selectedId=ref(null),planView=ref(false),localError=ref(''),confirmFinish=ref(false),working=ref(false);
let opener=null,oldOverflow=null;
const rounds=computed(()=>props.model.rounds||[]);
const plans=computed(()=>props.model.plans||[]);
const selectedPlan=computed(()=>props.model.selectedPlan||plans.value.find(p=>p.id===props.model.selectedPlanId));
const selected=computed(()=>rounds.value.find(r=>r.id===selectedId.value));
const current=computed(()=>rounds.value.find(r=>!['finished','stopped'].includes(r.phase)));
const planRound=computed(()=>current.value?.planId===selectedPlan.value?.id?current.value:selectedPlan.value?.adaptive||selectedPlan.value?.status==='completed'?rounds.value.filter(r=>r.planId===selectedPlan.value.id).at(-1):null);
const planEditable=computed(()=>planRound.value&&planRound.value.id===current.value?.id);
const editable=computed(()=>selected.value&&selected.value.id===current.value?.id);
const error=computed(()=>props.model.error||localError.value);
const reportItems=computed(()=>props.model.adaptive?(selected.value?.items||[]).filter(i=>['recall','question'].includes(i.kind)):selected.value?.items||[]);
const questions=computed(()=>selected.value?.items.filter(i=>i.kind==='question')||[]);
const pending=computed(()=>questions.value.filter(i=>['submitted','pending'].includes(i.status)).length);
const time=ms=>{const sec=Math.floor(Math.max(0,ms||0)/1000);return `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;};
const clock=r=>time(r.phase==='learning'?1500000-r.elapsedMs:r.phase==='break'?r.restMs:['finished','stopped'].includes(r.phase)?r.elapsedMs:0);
const phase=r=>r.phase==='learning'?(r.pausedAt!=null?'已暂停':'计时中'):({ready:'本轮计时完成',break:'休息中',finished:props.model.adaptive?'计时结束':'已完成',stopped:'提前结束'}[r.phase]||'');
const status=i=>({read:'已阅读',graded:'已评分',submitted:'已提交',correct:'首次答对',incorrect:'需订正',corrected:'订正通过',pending:'待批改',answered:'已答疑'}[i.status]||'已记录');
const planStatus=p=>p.adaptive?(p.canStart?'下一轮':p.status==='completed'?'已提交':`${p.done}/${p.total} 已提交`):(p.status==='completed'?'完成':p.done?`${p.done}/${p.total}`:'待学习');
const ringProgress=r=>r?Math.max(0,Math.min(100,r.phase==='break'?r.restMs/Math.max(1,r.restTotalMs)*100:(1500000-r.elapsedMs)/1500000*100)):100;
const progress=computed(()=>ringProgress(selected.value));
async function act(name,value){if(working.value)return false;localError.value='';working.value=true;try{await props.actions[name](value);confirmFinish.value=false;await nextTick();return !error.value;}catch(e){localError.value=e?.message||'操作失败，请重试。';return false;}finally{working.value=false;}}
function show(){if(!dialog.value||dialog.value.open)return;oldOverflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.value.showModal();}
async function open(round,event){if(!dialog.value?.open)opener=event.currentTarget;planView.value=false;selectedId.value=round.id;confirmFinish.value=false;await nextTick();if(selected.value)show();}
async function openPlan(plan,event){const button=event.currentTarget;if(!await act('pomodoroSelectPlan',plan.id))return;opener=button;planView.value=true;await nextTick();if(selectedPlan.value)show();}
async function enterClassroom(name,value){if(!await act(name,value))return;if(name==='pomodoroStart'&&(!current.value||props.model.activePlanId!==props.model.selectedPlanId))return;close();}
function restore(){if(oldOverflow!==null){document.body.style.overflow=oldOverflow;oldOverflow=null;}if(opener?.isConnected)opener.focus({preventScroll:true});}
function close(){dialog.value?.close();confirmFinish.value=false;restore();}
function backdrop(event){if(event.target!==dialog.value)return;const r=dialog.value.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();}
watch(selected,r=>{if(!r&&!planView.value&&dialog.value?.open)close();if(r?.phase!=='learning')confirmFinish.value=false;});
onBeforeUnmount(close);
</script>

<style scoped>
.math-pomo .mp-track{gap:6px;min-height:44px}
.math-pomo .mp-track .mp-plan-token{flex-basis:115px;min-width:0;height:44px;min-height:44px;padding:3px 7px;gap:6px;border-radius:8px}
.math-pomo .mp-track .mp-plan-token svg{width:15px;height:17px}
.math-pomo .mp-track .mp-plan-token small{font-size:12px;line-height:1.4;white-space:nowrap}
.math-pomo .mp-track .mp-plan-token strong{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;line-height:1.4}
.math-pomo .mp-track .mp-token{flex-basis:96px;min-width:0;min-height:44px;height:44px;padding:3px 7px;gap:6px;box-sizing:border-box}
.math-pomo .mp-track .mp-token svg{width:13.5px;height:15px}
.math-pomo .mp-track .mp-token span,.math-pomo .mp-track .mp-token small{font-size:12px;line-height:1.4}
.math-pomo .mp-track .mp-token.running{font-size:20px;letter-spacing:0}
@media(max-width:700px){.math-pomo .mp-track .mp-plan-token{flex-basis:102.5px}}
</style>

<template>
 <section class="math-pomo" aria-label="本单元番茄列表">
  <template v-if="plans.length">
   <div class="mp-plan-heading"><span v-if="model.adaptive">按学习成果安排下一轮</span><span v-else>基础计划 {{plans.length}} 个<template v-if="model.extraRounds"> · 另加 {{model.extraRounds}} 轮巩固</template></span><button v-if="rounds.length" class="mp-history" data-action="history" @click="open(current||rounds.at(-1),$event)">{{current?clock(current)+' · '+phase(current):'查看计时记录'}}</button></div>
   <nav class="mp-track mp-plans" aria-label="选择番茄学习内容">
    <button v-for="(plan,i) in plans" :key="plan.id" :data-plan="plan.id" class="mp-plan-token" :class="{selected:plan.id===model.selectedPlanId,complete:plan.status==='completed'}" :title="plan.title" :aria-label="`第 ${i+1} 个番茄：${plan.title}，${plan.adaptive?planStatus(plan):plan.status==='completed'?'目标完成':`${plan.done}/${plan.total} 项完成`}`" :aria-current="plan.id===model.selectedPlanId?'step':undefined" :disabled="working" @click="openPlan(plan,$event)"><svg viewBox="0 0 32 36" fill="none" aria-hidden="true"><path d="M16 10C4 3 0 19 6 27c4 6 16 6 20 0 6-8 2-24-10-17Z" stroke="currentColor" stroke-width="1.5"/><path d="M16 10V4m0 6-6-3m6 3 6-3" stroke="#66816a" stroke-width="1.7"/></svg><span><small>{{i+1}} · {{planStatus(plan)}}</small><strong>{{plan.title}}</strong></span></button>
   </nav>

  </template>
  <div v-else class="mp-track">
   <button v-for="r in rounds" :key="r.id" :data-round="r.id" class="mp-token" :class="{running:!['finished','stopped'].includes(r.phase),paused:r.pausedAt!=null}" :aria-label="`第 ${r.index+1} 个番茄，${phase(r)}，${clock(r)}`" @click="open(r,$event)">
    <template v-if="!['finished','stopped'].includes(r.phase)">{{clock(r)}}</template>
    <template v-else><svg viewBox="0 0 32 36" fill="none" aria-hidden="true"><path d="M16 10C4 3 0 19 6 27c4 6 16 6 20 0 6-8 2-24-10-17Z" stroke="currentColor" stroke-width="1.5"/><path d="M16 10V4m0 6-6-3m6 3 6-3" stroke="#66816a" stroke-width="1.7"/></svg><span>第 {{r.index+1}} 个<small>{{r.phase==='stopped'?'未完成':'已完成'}}</small></span></template>
   </button>
   <PomodoroStartButton v-if="!current" :label="rounds.length?`第 ${rounds.length+1} 个番茄`:'开始番茄'" title="25 分钟学习" :disabled="working" @click="act('pomodoroStart')"/>
  </div>
  <div v-if="current?.phase==='ready'" class="mp-ready" role="status"><span>本轮计时完成，可以写完当前步骤再休息。</span><button data-action="start-break" :disabled="working" @click="act('pomodoroStartBreak')">开始休息 {{time(current.restTotalMs)}}</button><button data-action="skip-break" :disabled="working" @click="act('pomodoroSkipBreak')">结束本次</button></div>
  <p v-if="error" class="mp-error" role="alert">{{error}} <button data-action="retry" :disabled="working" @click="act('pomodoroRetry')">重试</button></p>
  <dialog ref="dialog" class="mp-dialog" :class="{'mp-plan-dialog':planView}" :aria-label="planView?'番茄学习计划':'番茄学习记录'" @cancel.prevent="close" @close="restore" @click="backdrop">
   <template v-if="planView && selectedPlan">
    <header class="mp-top"><div><h2>{{chapter.title}}</h2><p>{{selectedPlan.title}}</p></div><button class="mp-close" aria-label="关闭番茄计划" autofocus @click="close">×</button></header>
    <div class="mp-body"><div class="mp-workspace">
     <section class="mp-timer" aria-label="本轮计时">
      <div class="mp-timer-head"><h3>本轮学习</h3><span>{{planRound?phase(planRound):selectedPlan.status==='completed'?(selectedPlan.adaptive?'任务已提交':'目标完成'):'待开始'}}</span></div>
      <div class="mp-clock" :style="{'--progress':`${ringProgress(planRound)}%`}"><div><span>{{planRound?.phase==='break'?'休息剩余':planRound&&['finished','stopped'].includes(planRound.phase)?'本轮已计时':'本轮剩余'}}</span><strong>{{planRound?clock(planRound):'25:00'}}</strong><span>计划 25 分钟</span></div></div>
      <div class="mp-actions">
       <button v-if="model.legacyReady" class="mp-primary" data-action="use-new-plan" :disabled="working" @click="act('pomodoroSkipBreak')">结束旧轮，使用新安排</button>
       <button v-else-if="planEditable&&planRound.phase==='learning'&&planRound.pausedAt==null" class="mp-primary" data-action="pause" :disabled="working" @click="act('pomodoroPause')">暂停</button>
       <button v-else-if="planEditable&&planRound.phase==='learning'" class="mp-primary" data-action="resume" :disabled="working" @click="act('pomodoroResume')">继续计时</button>
       <button v-else-if="planEditable&&planRound.phase==='ready'" class="mp-primary" data-action="start-break" :disabled="working" @click="act('pomodoroStartBreak')">开始休息</button>
       <button v-else-if="planEditable&&planRound.phase==='break'" class="mp-primary" data-action="skip-break" :disabled="working" @click="act('pomodoroSkipBreak')">结束休息</button>
       <button v-else-if="!current&&(model.adaptive?selectedPlan.canStart:selectedPlan.status!=='completed')" class="mp-primary" data-action="start" :disabled="working" @click="enterClassroom('pomodoroStart')">{{selectedPlan.continuation&&!selectedPlan.adaptive?'继续本计划':'开始本轮'}}</button>
       <button data-action="collapse" @click="close">收起</button>
      </div>
     </section>
   <section class="mp-plan-goal mp-report" aria-label="当前番茄目标">
    <div class="mp-plan-summary"><div><p class="mp-plan-caption">本轮目标</p><h2>{{selectedPlan.goal}}</h2></div><span class="mp-plan-progress">{{selectedPlan.done}} / {{selectedPlan.total}} 项{{selectedPlan.adaptive?'已提交':'完成'}}</span></div>
    <p v-if="model.legacyReady" class="mp-carry" role="status">上一轮已到时，结束旧轮后可开始新安排。原学习记录保留。</p>
    <div v-if="selectedPlan.adaptive&&selectedPlan.canStart&&!current" class="mp-adaptive-config"><label>知识点<select :value="model.adaptiveNodeId" :disabled="working" @change="act('pomodoroConfigure',{nodeId:$event.target.value})"><option v-for="n in model.adaptiveNodes" :key="n.id" :value="n.id">{{n.title}}</option></select></label></div>
    <nav class="mp-tasks" aria-label="本轮课堂任务"><button v-for="(task,i) in selectedPlan.tasks" :key="task.id" :data-task="task.id" :aria-current="task.id===taskId?'step':undefined" :aria-label="task.title+(selectedPlan.adaptive?'，'+(task.outcome||'待完成'):task.done?'，已完成':'，待完成')" :class="{done:task.done}" :disabled="working||model.legacyReady" @click="enterClassroom('pomodoroGoTask',task.id)"><CompletionMark :done="task.done" :label="i+1"/><span>{{task.title}}<small v-if="task.priorMastery" class="mp-prior-mastery">已有掌握，略过讲解</small><small v-if="selectedPlan.adaptive" class="mp-task-outcome" :class="{'is-passed':task.passed}">{{task.outcome||'待完成'}}</small></span><small v-if="!selectedPlan.adaptive">{{task.minutes}} 分钟</small></button></nav>
    <div v-if="selectedPlan.adaptive&&selectedPlan.summary?.length" class="mp-outcome-summary" aria-label="本轮学习成果"><p v-for="(line,i) in selectedPlan.summary" :key="i">{{line}}</p></div>
    <div class="mp-plan-controls"><button v-if="planRound" class="mp-history" data-action="timer" @click="open(planRound,$event)">查看本轮学习记录</button><button v-if="current&&!model.legacyReady&&model.activePlanId&&model.activePlanId!==model.selectedPlanId" class="mp-history" :disabled="working" @click="act('pomodoroSelectPlan',model.activePlanId)">返回正在学习的番茄</button><button v-if="selectedPlan.adaptive&&planEditable&&planRound.phase==='learning'&&selectedPlan.status==='completed'" class="mp-begin mp-primary" data-action="finish-next" :disabled="working" @click="act('pomodoroFinish')">结束本轮，安排下一轮</button><span v-else-if="selectedPlan.status==='completed'" class="mp-plan-complete">{{selectedPlan.adaptive?'本轮任务已提交':'本轮目标已完成'}}</span><span v-if="selectedPlan.continuation&&!selectedPlan.adaptive" class="mp-carry">尚有任务待完成，继续本计划</span></div>
   </section>
    </div>
    <p v-if="error" class="mp-error" role="alert">{{error}} <button :disabled="working" @click="act('pomodoroRetry')">重试</button></p>
    </div>
   </template>
   <template v-else-if="selected">
    <header class="mp-top"><div><h2>{{chapter.title}}</h2><p>第 {{selected.index+1}} 轮计时 · {{selected.nodeTitle}}</p></div><button class="mp-close" aria-label="收起番茄详情" autofocus @click="close">×</button></header>
    <nav v-if="plans.length&&rounds.length>1" class="mp-history-rounds" aria-label="历次计时记录"><button v-for="r in rounds" :key="r.id" :data-round="r.id" :aria-current="r.id===selectedId?'true':undefined" @click="selectedId=r.id;confirmFinish=false">第 {{r.index+1}} 轮 · {{phase(r)}}</button></nav>
    <div class="mp-body"><div class="mp-workspace">
     <section class="mp-timer" aria-label="本轮计时">
      <div class="mp-timer-head"><h3>本轮学习</h3><span>{{phase(selected)}}</span></div>
      <div class="mp-clock" :style="{'--progress':`${progress}%`}"><div><span>{{selected.phase==='break'?'休息剩余':['finished','stopped'].includes(selected.phase)?'本轮已计时':'本轮剩余'}}</span><strong>{{clock(selected)}}</strong><span>计划 25 分钟</span></div></div>
      <div class="mp-actions">
       <button v-if="editable&&selected.phase==='learning'&&selected.pausedAt==null" class="mp-primary" data-action="pause" :disabled="working" @click="act('pomodoroPause')">暂停</button>
       <button v-else-if="editable&&selected.phase==='learning'" class="mp-primary" data-action="resume" :disabled="working" @click="act('pomodoroResume')">继续计时</button>
       <button v-else-if="editable&&selected.phase==='ready'" class="mp-primary" data-action="start-break" :disabled="working" @click="act('pomodoroStartBreak')">开始休息</button>
       <button v-else-if="editable&&selected.phase==='break'" class="mp-primary" data-action="skip-break" :disabled="working" @click="act('pomodoroSkipBreak')">结束休息</button>
       <button data-action="collapse" @click="close">收起</button>
      </div>
      <button v-if="editable&&selected.phase==='learning'&&!confirmFinish" class="mp-secondary" data-action="request-finish" @click="confirmFinish=true">提前结束本轮</button>
      <div v-if="editable&&selected.phase==='learning'&&confirmFinish" class="mp-confirm"><p>{{model.adaptive?'保留本轮成果，下一轮根据实际进度安排任务。':'提前结束会保留记录，本轮标为未完成。'}}</p><div class="mp-actions"><button data-action="cancel-finish" @click="confirmFinish=false">继续学习</button><button data-action="confirm-finish" :disabled="working" @click="act('pomodoroFinish')">确认结束</button></div></div>
      <button v-if="editable&&selected.phase==='ready'" class="mp-secondary" data-action="skip-break" :disabled="working" @click="act('pomodoroSkipBreak')">结束本次</button>
     </section>
     <section class="mp-report"><div class="mp-report-head"><h3>{{model.adaptive?'本轮学习成果':'本轮学习记录'}}</h3><span>{{reportItems.length}} 项记录</span></div>
      <div class="mp-metrics"><div><strong>{{time(selected.elapsedMs)}}</strong><span>番茄计时时长</span></div><div><strong data-metric="questions">{{questions.length}}</strong><span>已作答题目</span></div><div><strong data-metric="pending">{{pending}}</strong><span>待批改题目</span></div></div>
      <details v-for="item in reportItems" :key="item.id" class="mp-record"><summary><strong>{{item.title}}</strong><span>{{status(item)}}</span></summary><p>{{item.detail||'已保存学习记录'}}<template v-if="typeof item.score==='number'"> · {{item.score}} / 10</template></p></details>
      <button class="mp-return mp-primary" @click="close">返回课堂继续学习</button>
     </section>
    </div><p v-if="error" class="mp-error" role="alert">{{error}} <button :disabled="working" @click="act('pomodoroRetry')">重试</button></p></div>
   </template>
   <PomodoroSyncState/>
  </dialog>
 </section>
</template>

<style scoped>
.mp-plan-heading,.mp-plan-summary,.mp-plan-controls{display:flex;justify-content:space-between;align-items:center;gap:16px}.mp-plan-heading{margin-bottom:10px;color:#5c6d64;font-size:13px}.mp-history{background:transparent;border:0;color:#347679;padding:4px 0;text-decoration:underline;text-underline-offset:4px}.mp-plan-token{flex:0 0 230px;display:flex;align-items:center;gap:12px;padding:14px 16px;text-align:left;border:1px solid #dce5de;border-radius:12px;background:#fff;color:#5d6d62}.mp-plan-token.selected{border-color:#347679;background:#edf3ef;color:#253b3d}.mp-plan-token.complete svg{color:#38694f}.mp-plan-token svg{width:30px;height:34px;flex:none;color:#b26c56}.mp-plan-token span{min-width:0}.mp-plan-token small{display:block;font-size:12px;line-height:1.6;color:#64776a}.mp-plan-token strong{display:block;font-size:14px;font-weight:600;line-height:1.6;white-space:normal}.mp-plan-goal{margin-top:14px;padding:18px 20px;border-left:3px solid #347679;background:#f1f5f2;border-radius:0 12px 12px 0}.mp-plan-caption{margin:0 0 5px;font-size:12px;color:#5c6d64}.mp-plan-summary h2{font-size:17px;line-height:1.7;margin:0;font-weight:600;overflow-wrap:anywhere}.mp-plan-progress{font-size:12px;color:#5c6d64;white-space:nowrap}.mp-tasks{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.mp-tasks button{display:flex;align-items:center;gap:8px;padding:8px 12px;background:white;border:1px solid #dce5de;border-radius:8px;text-align:left;color:#334b40;font-size:13px}.mp-tasks button[aria-current=step]{border-color:#347679;box-shadow:inset 0 0 0 1px #347679}.mp-task-number{display:grid;place-items:center;background:#edf3ef;border-radius:50%;width:22px;height:22px;flex:none;font-size:12px}.mp-tasks .done .mp-task-number{background:#347679;color:white}.mp-tasks small{color:#64776a;white-space:nowrap;font-size:11px}.mp-plan-controls{justify-content:flex-start;flex-wrap:wrap;margin-top:14px}.mp-begin,.mp-clock-link{border:1px solid #347679;border-radius:8px;padding:8px 16px}.mp-clock-link{background:white;color:#347679;font-variant-numeric:tabular-nums}.mp-carry,.mp-plan-complete{font-size:13px;color:#53685b}.mp-history-rounds{display:flex;gap:8px;overflow-x:auto;padding:12px 26px 0}.mp-history-rounds button{flex:none;background:white;color:#53685b;border:1px solid #dce5de;border-radius:8px;padding:6px 12px;font-size:12px}.mp-history-rounds button[aria-current=true]{border-color:#347679;color:#347679}.mp-plan-token:focus-visible,.mp-tasks button:focus-visible,.mp-plan-controls button:focus-visible,.mp-history:focus-visible{outline:3px solid #347679;outline-offset:-3px}
@media(max-width:700px){.mp-plan-heading{gap:8px;font-size:12px}.mp-plan-token{flex-basis:205px;padding:10px 12px}.mp-plan-goal{padding:14px 12px}.mp-plan-summary{align-items:flex-start;flex-direction:column;gap:6px}.mp-plan-summary h2{font-size:15px}.mp-tasks{display:grid;grid-template-columns:1fr}.mp-tasks button{width:100%;min-width:0}.mp-tasks button>span:nth-child(2){flex:1;overflow-wrap:anywhere}.mp-plan-controls{gap:8px}.mp-begin{width:100%}.mp-history-rounds{padding:10px 16px 0}}
.math-pomo{margin:18px 0 0;min-width:0;color:#253b3d;font-family:'Segoe UI','Microsoft YaHei',sans-serif}.math-pomo button{font:inherit;cursor:pointer;min-height:44px}.math-pomo button:disabled{cursor:wait;opacity:.65}.mp-track{display:flex;gap:10px;overflow-x:auto;min-height:58px;overscroll-behavior-x:contain;scrollbar-width:thin}.mp-token{display:flex;align-items:center;justify-content:center;gap:10px;flex:0 0 126px;min-height:58px;border:1px solid #dce5de;background:#fff;border-radius:10px;padding:10px 14px;color:#5d6d62;white-space:nowrap}.mp-token span{font-size:14px;line-height:1.6;text-align:left}.mp-token small{display:block;font-size:12px;color:#69766e}.mp-token svg{width:27px;height:30px;color:#b26c56;flex-shrink:0}.mp-token.running{background:#edf3ef;border-color:#96b1a0;color:#38694f;font-size:29px;font-variant-numeric:tabular-nums;letter-spacing:1px}.mp-token.paused{border-style:dashed}.mp-token:focus-visible{outline:3px solid #38694f;outline-offset:-3px}.mp-ready{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:12px;font-size:14px;line-height:1.8}.mp-ready button,.mp-error button{border:1px solid #347679;border-radius:8px;padding:8px 14px;background:white;color:#347679}.mp-dialog{padding:0;border:1px solid #dce5e2;border-radius:22px;width:min(1050px,calc(100% - 40px));max-height:calc(100dvh - 48px);overflow:auto;background:#f5f3ef;color:#253b3d;box-sizing:border-box;box-shadow:0 24px 100px #162d3038}.mp-dialog *{box-sizing:border-box}.mp-dialog::backdrop{background:#182a2273;backdrop-filter:blur(3px)}.mp-top{display:flex;justify-content:space-between;align-items:center;gap:12px;position:sticky;top:0;z-index:1;padding:10px 24px;background:#f5f3ef;border-bottom:1px solid #dce5e2}.mp-top>div{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;min-width:0}.mp-top h2{font-size:18px;line-height:1.45;margin:0;overflow-wrap:anywhere}.mp-top p{margin:0;font-size:13px;color:#626e6c;line-height:1.5;overflow-wrap:anywhere}.mp-close{display:grid;place-items:center;background:transparent;border:0;border-radius:10px;width:44px;height:44px;padding:0;font-size:28px!important;line-height:1;color:#626e6c;flex:none}.mp-body{padding:16px 24px 24px}.mp-workspace{display:grid;grid-template-columns:290px minmax(0,1fr);gap:22px;align-items:start}.mp-timer,.mp-report{background:white;border:1px solid #dce5e2;border-radius:18px;padding:22px;min-width:0}.mp-timer{text-align:center}.mp-timer-head,.mp-report-head{display:flex;justify-content:space-between;align-items:center;gap:12px}.mp-timer-head span,.mp-report-head span{font-size:13px;color:#626e6c}.mp-dialog h3{font-size:16px;margin:0;line-height:1.6}.mp-clock{width:226px;height:226px;border-radius:50%;margin:16px auto;background:conic-gradient(#347679 var(--progress),#e7f0ed 0);padding:6px;box-sizing:border-box}.mp-clock>div{display:flex;align-items:center;justify-content:center;flex-direction:column;height:100%;border-radius:50%;background:white}.mp-clock strong{font-size:51px;font-weight:300;line-height:1.4;font-variant-numeric:tabular-nums;letter-spacing:-2px}.mp-clock span{font-size:12px;color:#626e6c}.mp-actions{display:flex;gap:8px;margin:15px 0}.mp-actions button{flex:1;border:1px solid #dce5e2;border-radius:10px;padding:10px 12px;background:white;color:#253b3d;font-size:14px}.math-pomo .mp-primary{background:#347679;color:white;border-color:#347679}.mp-confirm p{font-size:13px;line-height:1.8;margin:0 0 8px;color:#626e6c}.mp-secondary{border:0;background:transparent;color:#626e6c;font-size:13px!important;text-decoration:underline}.mp-confirm{margin-top:12px;text-align:left}.mp-report{padding:24px}.mp-metrics{margin-top:16px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;padding:6px 0 20px;margin-bottom:8px}.mp-metrics strong{display:block;font-size:27px;font-weight:500;font-variant-numeric:tabular-nums}.mp-metrics span{display:block;font-size:12px;color:#626e6c;margin-top:7px;line-height:1.8}.mp-record{border-bottom:1px solid #dce5e2}.mp-record summary{display:flex;justify-content:space-between;align-items:center;gap:14px;cursor:pointer;padding:14px 0;font-size:14px;min-height:48px;list-style:none}.mp-record summary strong{font-weight:600;overflow-wrap:anywhere}.mp-record summary span{color:#626e6c;font-size:12px;white-space:nowrap;flex-shrink:0}.mp-record p{font-size:14px;line-height:1.9;white-space:pre-wrap;overflow-wrap:anywhere;color:#626e6c;margin:0 0 18px}.mp-return{width:100%;border:1px solid #347679;border-radius:10px;padding:10px 15px;margin-top:20px;font-size:14px!important}.mp-error{color:#9a382c;font-size:14px;line-height:1.8;background:#fff3ed;padding:8px 12px;border-radius:8px}.mp-error button{margin-left:8px}.mp-dialog button:focus-visible,.mp-record summary:focus-visible,.mp-ready button:focus-visible,.mp-error button:focus-visible{outline:3px solid #347679;outline-offset:2px}
@media(max-width:700px){.math-pomo{margin-top:14px}.mp-token{min-height:52px;flex-basis:116px;padding:6px 12px}.mp-track{min-height:52px}.mp-dialog{width:calc(100% - 16px);max-height:calc(100dvh - 16px);border-radius:16px}.mp-top{padding:8px 16px}.mp-top h2{font-size:16px}.mp-body{padding:12px}.mp-workspace{grid-template-columns:1fr;gap:16px}.mp-timer{padding:12px;display:grid;grid-template-columns:128px minmax(0,1fr);gap:6px 14px;align-items:center}.mp-timer-head{grid-column:1/-1}.mp-clock{width:128px;height:128px;margin:3px 0}.mp-clock strong{font-size:34px}.mp-actions{flex-direction:column;margin:0}.mp-actions button{width:100%}.mp-secondary,.mp-confirm{grid-column:1/-1}.mp-confirm .mp-actions{flex-direction:row}.mp-report{padding:16px}.mp-metrics{gap:8px;padding-bottom:14px}.mp-metrics strong{font-size:22px}.mp-record summary{gap:8px}.mp-ready>span{width:100%}}
.math-pomo .mp-plans{align-items:flex-start}.math-pomo .mp-plan-token{height:76px;min-height:76px;padding:9px 14px;box-sizing:border-box}.math-pomo .mp-plan-token strong{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:13px;line-height:1.45}.math-pomo .mp-plan-token small{font-size:11px;line-height:1.4}.math-pomo .mp-prior-mastery{display:block;color:#52675a;font-size:11px;line-height:1.4}
@media(max-width:700px){.math-pomo .mp-plan-token{height:72px;min-height:72px;padding:8px 12px;flex-basis:205px}.math-pomo .mp-tasks{display:flex;flex-wrap:nowrap;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin;gap:7px;margin-top:12px;padding-bottom:3px}.math-pomo .mp-tasks button{flex:0 0 230px;min-height:52px;padding:6px 9px;font-size:12px}.math-pomo .mp-tasks button>span:nth-child(2){flex:1}.math-pomo .mp-plan-goal{margin-top:10px;padding:12px}.math-pomo .mp-plan-controls{margin-top:10px}.math-pomo .mp-plan-heading{margin-bottom:7px}}
</style>

<style scoped>
.mp-adaptive-config{display:flex;flex-wrap:wrap;gap:12px;margin-top:18px}.mp-adaptive-config label{display:flex;flex:1 1 180px;flex-direction:column;gap:6px;min-width:0;font-size:13px;color:#53685b}.mp-adaptive-config select{width:100%;min-width:0;min-height:44px;padding:8px 10px;border:1px solid #dce5de;border-radius:8px;background:white;color:#253b3d;font:inherit}.mp-adaptive-config select:focus-visible{outline:3px solid #347679;outline-offset:2px}.mp-tasks .mp-task-outcome{display:block;white-space:normal;margin-top:4px;font-size:12px;line-height:1.6}.mp-tasks .mp-task-outcome.is-passed{color:#22634b}.mp-outcome-summary{margin-top:18px;padding-top:12px;border-top:1px solid #dce5de}.mp-outcome-summary p{margin:6px 0;font-size:13px;line-height:1.8;color:#53685b;overflow-wrap:anywhere}
.mp-plan-dialog .mp-plan-goal{margin:0;border:1px solid #dce5e2;border-radius:18px;padding:24px;background:white}.mp-plan-dialog .mp-plan-summary{align-items:flex-start;flex-direction:column;gap:8px}.mp-plan-dialog .mp-tasks{display:grid;grid-template-columns:1fr;overflow:visible}.mp-plan-dialog .mp-tasks button{width:100%;min-width:0;white-space:normal}.mp-plan-dialog .mp-tasks button>span:nth-child(2){flex:1;overflow-wrap:anywhere}.mp-plan-dialog .mp-tasks button>small{flex:none}.mp-plan-dialog .mp-plan-controls{margin-top:22px}
@media(max-width:700px){.mp-plan-dialog .mp-plan-goal{padding:16px}.mp-plan-dialog .mp-tasks{padding:0}.mp-plan-dialog .mp-tasks button{min-height:52px;padding:10px}.mp-plan-dialog .mp-timer{display:block}.mp-plan-dialog .mp-clock{width:200px;height:200px;margin:16px auto}.mp-plan-dialog .mp-clock strong{font-size:46px}.mp-plan-dialog .mp-actions{flex-direction:row}}
</style>
