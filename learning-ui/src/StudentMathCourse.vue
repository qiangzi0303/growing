<script setup>
import WeakPointMarker from './WeakPointMarker.vue';
import UnitChat from './UnitChat.vue';
import RecallChat from './RecallChat.vue';
import OralAssessment from './OralAssessment.vue';
import {rubricHtml} from './recall-formula';
import StudyChoiceGroup from './StudyChoiceGroup.vue';
import QuestionHelp from './QuestionHelp.vue';
import MathSourcePractice from './MathSourcePractice.vue';
import MathDailyPractice from './MathDailyPractice.vue';
import DailyTomato from './DailyTomato.vue';
import PhysicsWrongBank from './PhysicsWrongBank.vue';
import './practice-feedback.css';
import './math-choice-layout.css';
import SearchablePicker from './SearchablePicker.vue';
import {usePopupFocus} from './popup-focus.js';
const popupFocus=usePopupFocus();
const mathBankHref=(id,wrong=false)=>(window.GrowingNative||!window.location.pathname.startsWith('/learn/')?'../cloud/index.html':'/')+'?'+new URLSearchParams({unit:id,subject:'math',...(wrong?{wrong:'1'}:{})})+'#question-bank';
const physicsBankHref=(id,wrong=false)=>(window.GrowingNative||!window.location.pathname.startsWith('/learn/')?'../cloud/index.html':'/')+'?'+new URLSearchParams({unit:id,subject:'physics',...(wrong?{wrong:'1'}:{})})+'#question-bank';
import { computed, onBeforeUnmount, onMounted, nextTick, ref, shallowRef, watch } from 'vue';
import { Button, Calendar, Cell, CellGroup, Checkbox, Collapse, CollapseItem, Dialog, Field, Popup, Radio, RadioGroup, Tab, Tabs, Uploader, showImagePreview } from 'vant';
import { courseMathHtml } from './course-math.js';
const mathHtml=value=>courseMathHtml(value,window.GrowingMathFormat);
import StudentUploadHistory from './StudentUploadHistory.vue';
import StudentGeometryGuidance from './StudentGeometryGuidance.vue';
import PhysicsChapterStory from './PhysicsChapterStory.vue';
import {chapterNodeIds} from './physics-chapter-stories.js';
import PhysicsInteractiveLesson from './PhysicsInteractiveLesson.vue';
import PhysicsThermalStory from './PhysicsThermalStory.vue';
import PhysicsConceptVideo from './PhysicsConceptVideo.vue';
import {hasPhysicsLesson} from './physics-media-client.js';
import MathProofStory from './MathProofStory.vue';
import MathStudyGuide from './MathStudyGuide.vue';
import MathInlineExperiment from './MathInlineExperiment.vue';
import MathLessonVideo from './MathLessonVideo.vue';
import DerivationFilms from './PythagorasModels.vue';
import {chapterLessons,proofFilms} from './pythagoras-chapter.js';
import {linearLessons,linearFilms} from './linear-chapter.js';
import ChapterVideos from './EnglishLessonVideos.vue';
import mathLessonVideos from './math-lesson-video-catalog.json';
import {mathStudyGuides,questionFocus} from './math-study-guides.js';
import {proofNodeIds} from './math-proof-model.js';
import PhysicsTextbookReading from './PhysicsTextbookReading.vue';
import {thermalNodeIds} from './thermal-story-model.js';
import StudentMathPomodoro from './StudentMathPomodoro.vue';
import ActionFeedbackButton from './ActionFeedbackButton.vue';
const requestCancelled=ref(false);
import StudentWeek13Exercises from './StudentWeek13Exercises.vue';
import PomodoroMarker from './EnglishPomodoroMarker.vue';
import 'vant/lib/index.css';
const props=defineProps({controller:{type:Object,required:true}}),m=shallowRef(props.controller.snapshot()),a=props.controller.actions;
const feedbackMarkup=computed(()=>rubricHtml(m.value.feedback));
const dailyHost=ref(),dailyMarkers=ref({}),visitedDaily=shallowRef([]);
const dailyContext=computed(()=>props.controller.dailyPractices?.[m.value.selected]||null);
const dailyAvailable=computed(()=>!!dailyContext.value);
const dailyMarker=computed(()=>dailyMarkers.value[m.value.selected]||null);
watch(dailyContext,context=>{if(context&&!visitedDaily.value.some(c=>c.nodeId===context.nodeId))visitedDaily.value=[...visitedDaily.value,context];},{immediate:true});
const unsubscribe=props.controller.subscribe(value=>m.value=value);
const physicsVideo=ref();
const motionVideos=[{
 id:'uniform-motion',title:'匀速直线运动 · 五题精讲',seconds:451,
 chapters:[[0,'第6题　水平线上的车'],[85.909,'第8题　路程图和速度图'],[169.414,'第9题　两车追及'],[257.723,'第11题　气泡的运动速度'],[362.918,'第12题　闯关与周期']]
}];
const hasMotionVideos=computed(()=>m.value.subject==='physics'&&m.value.chapter?.id==='physics-8a-05');
const localLesson=computed(()=>/^physics-(?:8b|9[ab])-/.test(m.value.chapter?.id)&&window.GrowingLocalPhysics?.[m.value.selected]);
const conceptVideo=computed(()=>m.value.subject==='physics'&&m.value.chapter?.conceptVideo);
const physicsVideoAvailable=computed(()=>m.value.subject==='physics'&&hasPhysicsLesson(m.value.chapter?.id,m.value.selected));
const mathVideoPlayer=ref();
const chapterModels=ref();
const videoChapters={
 'math-8a-03':{lessons:chapterLessons,films:proofFilms},
 'math-8a-05':{lessons:linearLessons,films:linearFilms}
};
const videoChapter=computed(()=>videoChapters[m.value.chapter?.id]??m.value.chapter?.videoChapter);
const chapterLesson=computed(()=>videoChapter.value?.lessons[m.value.selected]);
const mathVideo=computed(()=>m.value.subject==='math'?(mathLessonVideos.find(v=>v.unitId===m.value.chapter?.id&&v.id===m.value.selected)??chapterLesson.value?.video):null);
async function openInteractive(){
 if(mathVideo.value){a.open('home');a.tab('learn');await nextTick();mathVideoPlayer.value?.focus();return;}
 if(physicsVideoAvailable.value){a.open('home');a.tab('learn');await nextTick();await physicsVideo.value?.open();}else a.open('interactive');
}
const sourceView=ref(props.controller.sourcePractice?.snapshot().view);
const unsubscribeSource=props.controller.sourcePractice?.subscribe(value=>sourceView.value=value.view);
const showingSourceBank=computed(()=>m.value.sourceEnabled&&m.value.tab==='practice'&&['bank','wrong'].includes(sourceView.value));
onBeforeUnmount(()=>unsubscribeSource?.());
onMounted(async()=>{await nextTick();const id=location.hash.slice(1);if(m.value.questions?.some(q=>'question-'+q.id===id)){const card=document.getElementById(id);card?.scrollIntoView({block:'start'});card?.focus({preventScroll:true});}});
const graphHeading=ref();
onMounted(async()=>{
 await nextTick();
 graphHeading.value?.focus({preventScroll:true});
 graphHeading.value?.scrollIntoView({block:'start'});
});
onBeforeUnmount(()=>{unsubscribe();props.controller.destroy();});
const picker=ref(false),expanded=ref([]),reset=ref(false),confirmed=ref(false),uploadMessage=ref('');
const showAllPractice=ref(false);
const bankTitle=computed(()=>m.value.chapter?.bankTitle||'真题题库');
const mathExperience=computed(()=>['math','physics'].includes(m.value.subject));
const questionHelpPilot=computed(()=>mathExperience.value);
const submittedQuestion=q=>!m.value.practice.busy&&m.value.practice.result?.items.find(item=>item.id===q.id&&!item.unanswered&&!item.needsReview&&!(item.type==='solution'&&item.score===null));
const wrongQuestion=q=>m.value.practice.feedback?.[q.id]?.passed===false;
const wrongCount=q=>q.wrongCount??0;
const studyGuide=computed(()=>m.value.subject==='math'?(mathStudyGuides[m.value.selected]??chapterLesson.value?.guide):null);
const classroomTask=computed(()=>m.value.lessonTask?.nodeId===m.value.selected&&m.value.lessonTask?.tab===m.value.tab?m.value.lessonTask:null);
const taskQuestions=computed(()=>classroomTask.value?.questionIds||[]);
const canCheckReview=computed(()=>m.value.pomodoro?.activePlanId===m.value.pomodoro?.selectedPlanId&&m.value.pomodoro?.rounds?.some(r=>r.phase==='learning'&&r.pausedAt==null&&r.planId===m.value.pomodoro?.activePlanId));
const pomoRound=computed(()=>m.value.pomodoro?.rounds?.find(r=>r.phase==='learning'));
const pomoTargets=computed(()=>{
 const round=pomoRound.value;if(!round)return [];
 const nodes=new Set(m.value.chapter?.nodes.map(n=>n.id));
 return (m.value.pomodoro?.plans?.find(p=>p.id===round.planId)?.tasks||[]).filter(t=>!t.done&&nodes.has(t.nodeId));
});
const pomoPaused=computed(()=>m.value.pomodoro?.rounds?.find(r=>r.phase==='learning')?.pausedAt!=null);
const nodeTarget=(id,tab)=>pomoTargets.value.find(t=>t.nodeId===id&&(!tab||t.tab===tab));
watch(()=>m.value.lessonTask?.id,()=>{showAllPractice.value=false;});
const pickerSelection=ref([]);
watch(picker,open=>{if(open)pickerSelection.value=[m.value.selected];});
watch(()=>m.value.selected,()=>{uploadMessage.value='';});
const columns=computed(()=>m.value.chapter?.nodes.map((n,i)=>({text:n.title,value:n.id,needsReview:m.value.metrics?.[i]?.needsReview}))||[]);
const index=computed(()=>m.value.chapter?.nodes.findIndex(n=>n.id===m.value.selected)||0);
const sectionLabel=value=>String(value||'').replace(/\s*p\s*\d+\s*起/gi,'').trim();
const growthPath=computed(()=>{const c=m.value.calendar;if(!c)return '';const y=total=>155-total/Math.max(1,c.maximum)*120;return 'M40 '+y(c.baseline)+c.points.map((point,i)=>' H'+(40+(i+1)/(c.points.length+1)*620)+' V'+y(point.total)).join('')+' H660';});
let beforeDoubts='learn';
watch(()=>m.value.tab,(tab,previous)=>{if(tab==='doubts')beforeDoubts=previous;});
function select({selectedValues}){a.choose(selectedValues[0]);picker.value=false;}
function photo(q,file){uploadMessage.value='';a.uploadPhoto(q.id,file.file);}
function formatDay(day){const key=`${day.date.getFullYear()}-${String(day.date.getMonth()+1).padStart(2,'0')}-${String(day.date.getDate()).padStart(2,'0')}`;return {...day,bottomInfo:m.value.calendar.days.includes(key)?'已学习':''};}
function duration(ms){const s=Math.floor((ms||0)/1000);return s<60?s+'秒':s<3600?Math.floor(s/60)+'分'+s%60+'秒':Math.floor(s/3600)+'小时'+Math.floor(s%3600/60)+'分';}
function gradeText(g){return g.feedback||g.summary||g.comment||'';}
function resultState(item){return item.unanswered?'incorrect':item.passed?'correct':item.needsReview||item.type==='solution'&&item.score===null?'review':'incorrect';}
function resetProgress(){if(a.reset(confirmed.value)){reset.value=false;confirmed.value=false;}}
</script>
<style scoped>
.course-entry-counts{white-space:nowrap;font-variant-numeric:tabular-nums}.course-entry-counts .entry-correct{color:var(--judgment-correct)}.course-entry-counts .entry-incorrect{color:var(--judgment-incorrect)}
.math-inline-feedback :deep(.van-radio__label){display:flex;align-items:center;gap:12px;flex:1;min-width:0}.math-inline-feedback .choice-answer{flex:1;min-width:0}.math-inline-feedback .inline-feedback-mark{display:inline-flex;align-items:center;flex:none;gap:5px;margin:0;white-space:nowrap;font-size:14px;font-weight:700;line-height:1.5}.math-inline-feedback .inline-feedback-mark>span{font-size:22px}.math-inline-feedback[data-feedback=correct] .inline-feedback-mark{color:var(--judgment-correct)}.math-inline-feedback[data-feedback=incorrect] .inline-feedback-mark{color:var(--judgment-incorrect)}.math-inline-feedback :deep(.van-radio){align-items:center}.math-inline-feedback :deep(.van-radio__icon){margin-top:0}
.student-math-course .math-submit-summary{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:16px;font-size:14px;line-height:1.5}.student-math-course .math-submit-summary p{margin:0;white-space:nowrap}.student-math-course .math-submit-summary .round-score{color:inherit;font-size:14px;font-weight:600}.student-math-course .math-submit-summary .score-low{color:var(--judgment-incorrect)}.student-math-course .math-submit-summary .score-high{color:var(--judgment-correct)}
</style>
<template>
 <nav class="course-return-nav"><Button tag="a" :href="m.backHref" data-growing-back>← 返回上一级</Button></nav>
 <main class="student-math-course course-shell" :class="{'math-course-compact-heading':m.subject==='math'}">
  <template v-if="m.kind==='error'"><h1>{{m.title}}</h1><Button :url="m.backHref">返回目录</Button></template>
  <template v-else>
   <header class="course-heading"><div><h1>{{m.chapter.title}}课堂</h1></div><div class="progress-ring"><strong>{{m.read}}/{{m.chapter.nodes.length}}</strong></div></header>
   <nav v-if="m.readingOnly" class="course-tools-nav" aria-label="课堂工具"><Button tag="a" :href="'physics-knowledge.html?chapter='+m.chapter.id+'&node='+m.selected">知识图谱</Button></nav>
   <nav v-else class="course-tools-nav" aria-label="课堂工具">
    <Button v-if="m.chapter.requiresSourceBank&&!mathVideo" tag="a" :href="m.graphHref">知识图谱</Button>
    <template v-if="mathExperience">
     <Button :aria-label="m.sourceCounts?`${bankTitle}，已做对 ${m.sourceCounts.bank.correct} 题，做错 ${m.sourceCounts.bank.incorrect} 题，共 ${m.sourceCounts.bank.total} 题`:undefined" @click="a.openBank()">{{bankTitle}}<span v-if="m.sourceCounts" class="course-entry-counts">（<span class="entry-correct">{{m.sourceCounts.bank.correct}}</span>/<span class="entry-incorrect">{{m.sourceCounts.bank.incorrect}}</span>/{{m.sourceCounts.bank.total}}）</span></Button>
     <Button :aria-label="m.sourceCounts?`错题库，剩余 ${m.sourceCounts.wrong.remaining} 题，累计 ${m.sourceCounts.wrong.total} 题`:undefined" @click="a.openWrong()">错题库<span v-if="m.sourceCounts" class="course-entry-counts">（<span class="entry-incorrect">{{m.sourceCounts.wrong.remaining}}</span>/{{m.sourceCounts.wrong.total}}）</span></Button>
     <Button v-if="!m.chapter.requiresSourceBank||m.trainingResources?.length" :aria-label="m.sourceCounts?`专题训练，已做对 ${m.sourceCounts.training.correct} 题，做错 ${m.sourceCounts.training.incorrect} 题，共 ${m.sourceCounts.training.total} 题`:undefined" @click="a.open('training')">专题训练<span v-if="m.sourceCounts" class="course-entry-counts">（<span class="entry-correct">{{m.sourceCounts.training.correct}}</span>/<span class="entry-incorrect">{{m.sourceCounts.training.incorrect}}</span>/{{m.sourceCounts.training.total}}）</span></Button>
    </template>
    <template v-else-if="m.sourceEnabled"><Button @click="a.openSourceBank(false)">真题题库</Button><Button @click="a.openSourceBank(true)">错题库 · {{m.sourceWrongCount}}</Button></template><template v-else-if="m.subject==='physics'"><Button tag="a" :href="physicsBankHref(m.chapter.id)">真题题库</Button><Button @click="a.open('wrong')">错题库</Button></template><Button v-if="mathVideo||!m.chapter.requiresSourceBank||physicsVideoAvailable" @click="openInteractive">{{mathVideo?'视频讲解':physicsVideoAvailable?'视频讲练':'交互'}}</Button>
    <Button v-if="hasMotionVideos" :aria-current="m.view==='videos'?'page':undefined" @click="a.open('videos')">视频讲解</Button>
   </nav>
   <StudentMathPomodoro v-if="m.pomodoro" :key="m.chapter.id" :model="m.pomodoro" :actions="a" :chapter="m.chapter" :task-id="m.lessonTask?.id"/>
   <p v-if="m.message && !(m.view==='home' && m.tab==='recall')" role="status">{{m.message}}</p><p v-if="m.storageError" role="alert">{{m.storageError}}</p>
   <section v-if="hasMotionVideos && m.view==='videos'" class="course-panel">
    <Button @click="a.open('home')">返回课堂</Button>
    <ChapterVideos :videos="motionVideos" media-dir="physics-lesson-videos"/>
   </section>
   <div v-else-if="m.view==='home'" class="course-layout">
    <div class="mobile-lesson-select">
     <Field readonly is-link @click="picker=true">
      <template v-if="nodeTarget(m.selected)" #left-icon><PomodoroMarker :target="nodeTarget(m.selected)" :paused="pomoPaused"/></template>
      <template #input><span role="group" aria-label="切换本章知识点">{{sectionLabel(m.node.section)}} · {{m.node.title}}<WeakPointMarker v-if="m.metrics?.[index]?.needsReview"/> · {{m.metrics?.[index]?.label}}</span></template>
     </Field>
     <div class="lesson-study-meta"><small>累计学习 {{m.metrics?.[index]?.time}}</small><small>{{m.metrics?.[index]?.label}}</small></div></div>
    <nav class="lesson-list" aria-label="本章微课"><h2>按知识点学习</h2><Button v-for="(topic,i) in m.chapter.nodes" :key="topic.id" :data-node="topic.id" :aria-current="topic.id===m.selected?'page':undefined" @click="a.choose(topic.id)"><span class="lesson-name"><span class="section-label">{{sectionLabel(topic.section)}}</span>{{topic.title}}<WeakPointMarker v-if="m.metrics?.[i]?.needsReview"/><PomodoroMarker :target="nodeTarget(topic.id)" :paused="pomoPaused"/></span><span class="lesson-study-meta"><small>累计学习 {{m.metrics?.[i]?.time}}</small><small>{{m.metrics?.[i]?.label}}</small></span></Button></nav>
    <section class="lesson-panel"><template v-if="!showingSourceBank"><p class="eyebrow">{{sectionLabel(m.node.section)}}</p><h2>{{m.node.title}}<WeakPointMarker v-if="m.metrics?.[index]?.needsReview"/><PomodoroMarker :target="nodeTarget(m.selected)" :paused="pomoPaused"/></h2><StudyChoiceGroup v-if="!(m.sourceEnabled&&m.tab==='practice'&&sourceView==='wrong')" class="lesson-tabs" aria-label="学习步骤">
     <Button v-for="item in [{id:'learn',title:'知识点讲解'},{id:'recall',title:'闭卷复述'},{id:'oral',title:'AI 口试'}]" :key="item.id" :data-step="item.id" :aria-current="m.tab===item.id?'page':undefined" @click="a.tab(item.id)">{{item.title}}<PomodoroMarker :target="nodeTarget(m.selected,item.id)" :paused="pomoPaused"/></Button>
     <Button v-if="dailyAvailable" data-step="daily" :aria-current="m.tab==='daily'?'page':undefined" @click="a.tab('daily')">每日一练<DailyTomato :kind="dailyMarker"/></Button>
     <Button v-if="!m.readingOnly&&m.hasPractice!==false" data-step="practice" :aria-current="m.tab==='practice'?'page':undefined" @click="a.tab('practice')">应用练习<PomodoroMarker :target="nodeTarget(m.selected,'practice')" :paused="pomoPaused"/></Button>
     <Button data-step="doubts" :aria-current="m.tab==='doubts'?'page':undefined" @click="a.tab('doubts')">我有疑问</Button></StudyChoiceGroup></template>
    <div ref="dailyHost" v-show="dailyAvailable&&m.tab==='daily'"/>
    <Button v-if="showingSourceBank&&m.sourceResource" @click="a.open('training')">返回专题训练</Button>
    <section v-if="classroomTask" class="classroom-task" aria-label="当前课堂任务"><div><strong>{{classroomTask.title}}</strong><span>{{classroomTask.priorMastery?'已有掌握，略过讲解':classroomTask.done?'已完成':'待完成'}}</span></div><p>{{classroomTask.goal}}</p><template v-if="classroomTask.kind==='review'&&classroomTask.tab==='learn'&&!taskQuestions.length"><Button data-action="review-check" :disabled="!canCheckReview||classroomTask.done" @click="a.pomodoroReviewDone">{{classroomTask.done?'已完成回忆自查':'我已回忆并对照检查'}}</Button><p v-if="!canCheckReview&&!classroomTask.done" class="task-start-hint">开始本轮计时后记录复习自查。</p></template></section>
    <section v-if="m.tab==='learn'" class="course-panel"><template v-if="mathVideo || chapterLesson">
     <MathStudyGuide v-if="studyGuide" :node="m.node" :guide="studyGuide" :chapter-lesson="chapterLesson"/>
     <DerivationFilms v-if="chapterLesson?.models?.length" ref="chapterModels" :key="m.chapter.id+':'+m.selected" :unit-id="m.chapter.id" :films="videoChapter.films" :lesson="chapterLesson" @open="mathVideoPlayer?.pause()"/>
     <MathLessonVideo v-if="mathVideo" ref="mathVideoPlayer" :key="mathVideo.unitId+':'+mathVideo.id+':'+mathVideo.version" :lesson="mathVideo" :exam-storage="dailyContext?.storage" :opening="chapterLesson" @playing="chapterModels?.close()"/>
     <div class="course-actions"><Button type="primary" @click="a.markRead('video')">开始复述</Button></div>
    </template>
    <template v-else-if="physicsVideoAvailable || conceptVideo">
     <PhysicsTextbookReading v-if="m.node.textbook" :reading="m.node.textbook" :video="!!(physicsVideoAvailable || localLesson?.concept)"/>
     <PhysicsConceptVideo v-if="physicsVideoAvailable || localLesson?.concept" ref="physicsVideo" :key="m.chapter.id+':'+m.selected" :unit-id="m.chapter.id" :node-id="m.selected"
       :title="m.node.title" :local-src="conceptVideo ? localLesson?.concept : undefined"/>
     <div class="course-actions"><Button type="primary" @click="a.markRead('video')">开始复述</Button></div>
    </template>
    <template v-else><MathStudyGuide v-if="studyGuide" :node="m.node" :guide="studyGuide"/><MathInlineExperiment v-if="studyGuide?.lab" :key="m.selected" :node-id="m.selected" :guide="studyGuide"/><MathProofStory v-if="m.subject==='math' && proofNodeIds.includes(m.selected)" :key="m.selected" :node-id="m.selected" :show-concepts="false"/><PhysicsTextbookReading v-if="m.node.textbook" :reading="m.node.textbook"/><PhysicsThermalStory v-if="m.subject==='physics' && thermalNodeIds.includes(m.selected)" :key="m.selected" :node-id="m.selected"/><PhysicsChapterStory v-else-if="m.subject==='physics' && chapterNodeIds.includes(m.selected)" :key="m.selected" :node-id="m.selected"/><div v-else-if="m.chapter.requiresSourceBank" class="course-figure" v-html="m.figure"/><PhysicsInteractiveLesson v-else-if="m.subject==='physics'" :key="m.selected" :node-id="m.selected"/><PhysicsTextbookReading v-if="m.node.textbook" :reading="m.node.textbook" part="details"/><p v-else-if="!studyGuide" class="lesson-copy" v-html="mathHtml(m.node.review)"/><div v-if="m.subject!=='physics' && !proofNodeIds.includes(m.selected) && !studyGuide?.lab" class="course-figure" v-html="m.figure"/><template v-if="!m.node.textbook"><h3 class="minor-title">一步一步理解</h3><ol class="steps"><li v-for="(step,i) in m.node.steps" :key="i" v-html="mathHtml(step)"/></ol></template><h3 class="minor-title">跟着例子走一遍</h3><p v-if="m.chapter.requiresSourceBank" class="worked">{{m.node.example}}</p><p v-else class="worked" v-html="mathHtml(m.node.example)"/><p v-if="m.node.pitfall && !m.node.textbook?.mistakes?.length" class="pitfall">易错提醒：<span v-html="mathHtml(m.node.pitfall)"/></p><div class="course-actions"><Button @click="a.teach" :loading="m.teachingState==='connecting'" loading-type="circular" loading-text="正在连接…" :aria-busy="m.teachingState==='connecting'" :aria-pressed="m.teachingState==='playing'">{{m.teachingState==='playing'?'暂停讲课':m.teachingState==='paused'?'继续讲课':'小鸭讲课'}}</Button><Button type="primary" @click="a.markRead">开始复述</Button></div></template></section>
    <RecallChat v-else-if="m.tab==='recall'" :key="m.selected" :topic="m.node.title" spoken-math
      :title="m.node.recallTitle||'闭卷复述'" :prompt="m.node.recall || '先说清条件和方法，再举一个自己的例子。'"
      :draft="m.record.draft" :attempts="m.record.attempts" :busy="m.busy" :message="m.message"
      :minimum="12" :limit="6000" @edit="a.draft" @grade="a.grade()" @cancel="a.cancelGrade()">
     <template v-if="m.node.recallTitle" #header>
      <div><h2 ref="graphHeading" tabindex="-1">{{m.node.recallTitle}}</h2>
       <p v-if="m.record.attempts.length">{{m.node.recall}}</p>
      </div>
     </template>
     <template v-if="m.feedback" #feedback><div v-html="feedbackMarkup"/></template>
    </RecallChat>
    <UnitChat v-else-if="m.tab==='doubts'" :key="m.chapter.id" :unit="m.chapter.id" :title="m.chapter.title" :subject="m.subjectName" :context="[m.node.title,m.node.review,...(m.node.steps||[]),m.node.example].filter(Boolean).join('\n')" :options="controller.unitChat" @close="a.tab(beforeDoubts)"/>
    <OralAssessment v-else-if="m.tab==='oral'" :key="m.chapter.id+':'+m.selected" :subject="m.subject" :unit="m.chapter.id"
      :node="m.node" :ready="!!m.record.attempts.length" :daily="dailyAvailable" :account="controller.unitChat" @recall="a.tab('recall')" @daily="a.tab('daily')">
      <template #material>
       <PhysicsConceptVideo v-if="physicsVideoAvailable || localLesson?.concept" :unit-id="m.chapter.id" :node-id="m.selected" :title="m.node.title" :local-src="conceptVideo ? localLesson?.concept : undefined"/>
       <MathLessonVideo v-else-if="mathVideo" :key="mathVideo.id" :lesson="mathVideo" :exam-storage="dailyContext?.storage" :opening="chapterLesson"/>
       <MathStudyGuide v-else-if="studyGuide" :node="m.node" :guide="studyGuide" :chapter-lesson="chapterLesson"/>
       <PhysicsTextbookReading v-else-if="m.node.textbook" :reading="m.node.textbook"/>
      </template>
    </OralAssessment>
    <template v-else-if="m.tab==='daily'&&dailyAvailable"/>
    <section v-else-if="m.sourceEnabled" class="course-panel"><MathSourcePractice v-if="controller.sourcePractice" :bank-title="bankTitle" :controller="controller.sourcePractice" :review-details="mathExperience" :handwriting-enabled="mathExperience" :context-key="m.selected+':'+m.lessonTask?.id+':'+m.pomodoro?.rounds?.at(-1)?.id"/><p v-else role="alert">{{m.storageError||'原资料练习尚未完整加载，请刷新重试。'}}</p></section>
    <section v-else class="course-panel application-round" :class="{'math-choice-layout':mathExperience}">
     <template v-if="!mathExperience"><h2>{{taskQuestions.length&&!showAllPractice?'本轮指定练习':'应用练习'}} · {{taskQuestions.length&&!showAllPractice?taskQuestions.length:m.questions.length}} 题</h2><p>选择题点选答案，解答题拍照上传。可提交已作答的题目，未作答题按未通过计。</p></template><Button v-if="taskQuestions.length" class="practice-scope-toggle" data-action="practice-scope" @click="showAllPractice=!showAllPractice">{{showAllPractice?'只看本轮指定题':'查看本知识点全部练习'}}</Button>
     <StudentWeek13Exercises v-if="m.subject==='math'" :unit="m.chapter.id" :node="m.selected"/>
     <div class="course-actions"><Button @click="a.openPhotoBank(false)">本知识点拍照题库（{{m.photoCount||0}}）</Button><Button @click="a.openPhotoBank(true)">本知识点错题</Button></div>
     <p v-if="m.photoLoading" role="status">正在读取已核对的拍照题…</p><p v-if="m.photoLoadError" role="alert">{{m.photoLoadError}} <Button @click="a.loadPhotoPractice">重试</Button></p>
     <p v-if="m.practiceError" role="alert">{{m.practiceError}}</p><p v-if="uploadMessage" role="alert">{{uploadMessage}}</p>
     <article v-for="(q,i) in m.questions" v-show="!taskQuestions.length||showAllPractice||taskQuestions.includes(q.id)" :key="q.id" :id="'question-'+q.id" tabindex="-1" class="practice-question" :class="{'math-inline-feedback':mathExperience}" :data-level="q.level" :data-question-id="q.id" :data-feedback="m.practice.feedback?.[q.id]?(m.practice.feedback?.[q.id].passed?'correct':'incorrect'):undefined">
      <p v-if="m.practice.feedback?.[q.id]&&(!mathExperience||q.type!=='choice')" class="practice-feedback-mark" role="status"><span aria-hidden="true">{{m.practice.feedback?.[q.id].passed?'✓':'✕'}}</span> {{m.practice.feedback?.[q.id].passed?'答对':'答错'}}</p>
      <div class="practice-question-heading"><h3 v-if="q.promptHtml" class="question-prompt preserve"><span>{{i+1}}. </span><span v-html="q.promptHtml"/></h3><h3 v-else class="question-prompt preserve">{{i+1}}. <span v-html="mathHtml(q.prompt)"/></h3><QuestionHelp v-if="questionHelpPilot&&(!mathExperience||submittedQuestion(q))" :question="q" :unit-id="m.chapter.id" media-context="application" :knowledge="m.node.title" :incorrect="wrongQuestion(q)" :wrong-count="wrongCount(q)" :answer-unlock-count="mathExperience?2:0" :review-layout="mathExperience" :before-open="()=>!mathExperience||a.practiceHelp?.(q.id)" math/></div>
      <p v-if="q.sourcePhoto&&!questionHelpPilot">{{q.sourcePhoto.paperTitle}} · 原卷第 {{q.sourcePhoto.number}} 题</p>
      <div v-if="studyGuide&&!questionHelpPilot" class="math-question-focus"><span v-for="kind in questionFocus(m.selected,q)" :key="kind" :class="kind">{{kind==='exam'?'易考应用':'易错辨析'}}</span></div>
      <div v-if="q.guidance&&questionHelpPilot" class="practice-figure" v-html="q.guidance.svg"/>
      <StudentGeometryGuidance v-else-if="q.guidance" :key="q.id" :guide="q.guidance"/>
      <div v-else-if="q.diagram" class="practice-figure" v-html="q.diagram"/>
      <RadioGroup v-if="q.type==='choice'" :model-value="m.practice.choices[q.id]" :disabled="m.practice.busy" :aria-label="'第'+(i+1)+'题答案'" @update:model-value="value=>a.practiceChoice(q.id,mathExperience&&m.practice.choices[q.id]===value?null:value)">
       <Radio v-for="(option,j) in q.options" :key="j" :name="j"><span class="choice-answer"><span class="option-letter">{{'ABCD'[j]}}.</span> <span v-if="!q.sourcePhoto" v-html="mathHtml(option)"/></span><span v-if="mathExperience&&m.practice.feedback?.[q.id]&&m.practice.choices[q.id]===j" class="practice-feedback-mark inline-feedback-mark" role="status"><span aria-hidden="true">{{m.practice.feedback[q.id].passed?'✓':'✕'}}</span> {{m.practice.feedback[q.id].passed?'答对':'答错'}}</span></Radio>
      </RadioGroup>
      <template v-else>
       <div class="course-actions"><Uploader :disabled="q.pending||m.practice.busy" accept="image/jpeg,image/png,image/webp" capture="environment" result-type="file" :max-size="20*1024*1024" :after-read="file=>photo(q,file)" @oversize="uploadMessage='照片不能超过20MB，请压缩后再试。'"><Button :disabled="q.pending||m.practice.busy" :loading="q.pending">{{q.photos.length?'重新拍照 / 上传答案':'拍照 / 上传答案'}}</Button></Uploader><Button v-if="mathExperience&&q.type==='solution'" :disabled="q.pending||m.practice.busy||m.photoLoading||q.unsaved" @click="a.handwriting(q.id)">手写答案</Button><Button v-if="q.unsaved" :disabled="q.pending||m.practice.busy" @click="a.uploadPhoto(q.id)">重试保存照片</Button></div>
       <p v-if="q.message" role="status">{{q.message}}</p><div class="photo-list"><Button v-for="(image,j) in q.photos" :key="j" aria-label="查看作答原稿" @click="showImagePreview({images:q.photos,startPosition:j})"><img :src="image" alt="作答原稿"/></Button></div>
      </template>
      <section v-if="m.practice.result&&!m.practice.busy&&(!mathExperience||m.practice.result.items[i].unanswered||resultState(m.practice.result.items[i])==='review')" class="question-result" :data-result="mathExperience&&m.practice.result.items[i].unanswered?'unanswered':resultState(m.practice.result.items[i])"><p class="result-verdict"><span v-if="!mathExperience&&resultState(m.practice.result.items[i])!=='review'" class="result-mark" aria-hidden="true">{{m.practice.result.items[i].passed?'✓':'✕'}}</span>{{m.practice.result.items[i].unanswered?(mathExperience?'未作答':'未作答 · 0分'):m.practice.result.items[i].passed?'答对 · 1分':resultState(m.practice.result.items[i])==='review'?'待复核 · 暂不计分':'答错 · 0分'}}</p><template v-if="!questionHelpPilot"><p v-if="q.type==='choice'&&!q.sourcePhoto">正确答案：{{'ABCD'[q.answer]}} · <span v-html="mathHtml(q.explanation)"/></p><p v-else-if="!m.practice.result.items[i].unanswered" v-html="mathHtml(q.type==='choice'?m.practice.result.items[i].feedback:q.history[0]?.feedback)"/></template></section>
      <p v-if="mathExperience&&!wrongQuestion(q)&&q.sourcePhoto&&submittedQuestion(q)?.feedback" class="preserve" v-html="mathHtml(submittedQuestion(q).feedback)"/>
      <StudentUploadHistory :uploads="q.uploads" :hide-feedback="questionHelpPilot&&!mathExperience||wrongQuestion(q)"/><details v-if="!wrongQuestion(q)&&(mathExperience||!questionHelpPilot)&&q.history.length&&!m.practice.busy"><summary>查看批改记录</summary><article v-for="(g,j) in q.history" :key="j" class="grade-history"><h4>{{g.historical?'历史批改':'最近批改'}} · {{g.score}} 分 {{g.needsReview?'（待复核）':''}}</h4><p v-html="mathHtml(gradeText(g))"/><p v-for="(correction,k) in g.corrections||[]" :key="k"><span>{{correction.location}}：</span><span v-html="mathHtml(correction.issue)"/> <span v-html="mathHtml(correction.correction)"/></p></article></details>
     </article>
     <div class="practice-submit"><div v-if="mathExperience" class="math-submit-summary"><p>已作答 {{m.practice.completed}} / {{m.practice.total}} 题</p><p v-if="m.practice.result&&!m.practice.busy" class="round-score" :class="{'score-low':m.practice.result.score<7,'score-high':m.practice.result.score>7}" role="status">本轮得分 {{m.practice.result.score}} / {{m.practice.total}}</p></div><p v-else>已作答 {{m.practice.completed}} / {{m.practice.total}} 题</p><ActionFeedbackButton type="primary" :loading="m.practice.busy" :cancelled="requestCancelled" :result-key="m.practice.result?.saved?JSON.stringify(m.practice.result):undefined" :context-key="m.selected" :disabled="m.practice.busy||m.practice.uploading||!m.practice.completed||!!m.practiceError" @click="requestCancelled=false;a.submitPractice()">统一提交答案</ActionFeedbackButton><Button v-if="m.practice.busy" @click="requestCancelled=true;a.cancelPractice()">取消提交</Button><p v-if="m.practice.message" role="status">{{m.practice.message}}</p><p v-if="m.practice.result&&!m.practice.busy" role="status"><span v-if="!mathExperience" class="round-score">本轮得分 {{m.practice.result.score}} / 10</span><span v-if="m.practice.result.pending"> {{m.practice.result.pending}}题待复核</span><span v-if="!m.practice.result.saved"> 尚未保存</span></p></div>
    </section>
    </section>
   </div>
   <section v-else-if="m.view==='calendar'" class="course-panel"><div class="section-heading"><h2>学习日历</h2><Button icon="cross" aria-label="关闭学习日历" @click="a.open('home')"/></div><Calendar :poppable="false" :show-confirm="false" :style="{height:'440px'}" :min-date="new Date(2020,0,1)" :max-date="new Date(2040,11,31)" switch-mode="month" :formatter="formatDay" @select="a.calendarDay"><template #prev-month><Button icon="arrow-left" aria-label="上个月"/></template><template #next-month><Button icon="arrow" aria-label="下个月"/></template></Calendar><Button @click="a.calendarDay(new Date())">查看今天记录</Button><h3>{{m.calendar.day}} 学习记录</h3><p class="calendar-totals">新增掌握 {{m.calendar.totals.newCount}} 项 · AI复述 {{m.calendar.totals.grades}} 次 · 应用练习 {{m.calendar.totals.practice}} 轮 · 专项 {{m.calendar.totals.special}} 题 · 有效学习 {{duration(m.calendar.totals.ms)}}</p><p v-if="!m.calendar.rows.length">这一天还没有学习记录。</p><CellGroup><Cell v-for="row in m.calendar.rows" :key="row.id" :title="row.title" :label="'阅读 '+(row.reads||0)+' 次 · AI评分 '+(row.grades||0)+' 次（最高 '+(row.best||0)+'/10） · 应用 '+(row.practice||0)+' 轮 · 专项 '+(row.special||0)+' 题 · 答对 '+(row.correct||0)+'/'+(row.total||0)+' 题 · 有效学习 '+duration(row.ms)" is-link @click="a.choose(row.id)"/></CellGroup><h3>成长记录：已掌握 {{m.calendar.total}} / {{m.calendar.maximum}}</h3><svg viewBox="0 0 710 200" style="width:100%;height:auto" role="img" aria-label="本章累计首次达标知识点成长曲线"><title>首次达标累计成长曲线</title><line x1="40" y1="155" x2="660" y2="155" stroke="#9aa89d"/><text x="12" y="40">{{m.calendar.maximum}}</text><text x="18" y="158">0</text><path :d="growthPath" fill="none" stroke="#22634b" stroke-width="3"/><text x="40" y="185">{{m.calendar.points[0]?.date||'暂无带日期记录'}}</text></svg><p v-if="m.calendar.baseline">历史达标 {{m.calendar.baseline}} 个知识点，保留原成绩。</p><p v-for="point in m.calendar.points" :key="point.date">{{point.date}} · 累计掌握 {{point.total}} 个知识点</p><Collapse v-model="expanded"><CollapseItem title="本章知识点进度" name="metrics"><Cell v-for="row in m.metrics" :key="row.id" :title="row.title" :label="row.label+' · '+row.time" is-link @click="a.choose(row.id)"/></CollapseItem></Collapse></section>
   <section v-else-if="m.view==='bank'&&mathExperience" class="course-panel" :aria-label="'本单元'+bankTitle"><Button @click="a.open('home')">返回课堂</Button><h2>{{bankTitle}}</h2><p role="status">{{m.chapter.title}}暂无已录入的真题。</p><Button tag="a" :href="m.subject==='physics'?physicsBankHref(m.chapter.id):mathBankHref(m.chapter.id)">个人拍照题库</Button></section>
   <section v-else-if="m.view==='training'" class="course-panel" aria-label="本单元专题训练"><Button @click="a.open('home')">返回课堂</Button><h2>专题训练</h2><CellGroup v-if="m.trainingResources?.length"><Cell v-for="resource in m.trainingResources" :key="resource.documentId" :title="resource.title" :label="resource.count+' 题'" is-link clickable @click="a.trainResource(resource.documentId)"/></CellGroup><p>{{m.sourceEnabled?'选择知识点，练习本单元真题。':'选择知识点，进入对应的应用练习。'}}</p><CellGroup><Cell v-for="topic in m.chapter.nodes" :key="topic.id" :title="topic.title" :label="m.sourceEnabled?'真题训练':'应用练习'" is-link clickable @click="a.trainTopic(topic.id)"/></CellGroup></section>
   <section v-else-if="m.view==='wrong'" class="course-panel"><Button @click="a.open('home')">返回课堂</Button><p v-if="m.physicsWrongError" role="alert">{{m.physicsWrongError}}</p><PhysicsWrongBank v-else :unit-id="m.chapter.id" :items="m.physicsWrongItems||[]" :photo-href="m.subject==='physics'?physicsBankHref(m.chapter.id,true):mathBankHref(m.chapter.id,true)" :actions="a"/><Button v-if="m.subject==='math'&&m.wrongHref" @click="a.navigate(m.wrongHref)">历史试卷错题</Button></section>
   <section v-else-if="m.view==='settings'" class="course-panel"><Button @click="confirmed=false;reset=true">重置本章进度</Button><p>仅重置当前章节；其他章节、奖励和作答原稿保留。</p></section>
   <Popup v-bind="popupFocus('picker',()=>picker=false)" v-model:show="picker" position="bottom" round teleport="body" aria-label="选择知识点"><SearchablePicker :active="!!picker" v-model="pickerSelection" title="选择知识点" :columns="columns" @confirm="select" @cancel="picker=false"><template #option="option"><span>{{option.text}}<WeakPointMarker v-if="option.needsReview"/><PomodoroMarker :target="nodeTarget(option.value)" :paused="pomoPaused"/></span></template><template #cancel><span class="van-icon van-icon-cross" role="img" aria-label="关闭知识点选择"></span></template></SearchablePicker></Popup>
   <Dialog v-model:show="reset" title="重置本章进度"><div class="reset-content"><p>确认重置当前章节？奖励、其他章节和手写原稿将保留。</p><Checkbox v-model="confirmed">我确认重置本章进度</Checkbox></div><template #footer><div class="course-actions reset-content"><Button icon="cross" aria-label="关闭重置确认" style="width:44px;height:44px;padding:0" @click="reset=false;confirmed=false"/><Button type="danger" :disabled="!confirmed" @click="resetProgress">重置本章进度</Button></div></template></Dialog>
  </template>
 </main>
 <MathDailyPractice v-for="context in visitedDaily" :key="context.unitId+':'+context.nodeId" :context="context" :target="dailyHost" :visible="m.selected===context.nodeId&&m.view==='home'&&m.tab==='daily'" @marker="dailyMarkers[context.nodeId]=$event"/>
</template>
<style scoped>
.practice-question-heading{display:flex;align-items:flex-start;gap:12px}.practice-question-heading .question-prompt{flex:1;min-width:0}.practice-question-heading :deep(.question-help-trigger){margin-top:-7px}
.math-question-focus{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 14px}.math-question-focus span{font-size:13px;padding:3px 9px;border-radius:5px}.math-question-focus .exam{background:#edf5ff;color:#174e84}.math-question-focus .mistake{background:#fff2e9;color:#92391c}
.classroom-task{margin:16px 0;padding:14px 16px;background:#f1f5f2;border-left:3px solid #347679;border-radius:0 8px 8px 0}.classroom-task>div{display:flex;justify-content:space-between;align-items:center;gap:12px}.classroom-task strong{font-size:14px;color:#253b3d}.classroom-task>div>span{font-size:12px;color:#5c6d64;white-space:nowrap}.classroom-task p{margin:8px 0;font-size:14px;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere}.classroom-task .task-start-hint{font-size:12px;color:#5c6d64}.practice-scope-toggle{margin:0 0 14px}
.question-result[data-result=correct]{background:#edf8f0;border-left:4px solid var(--judgment-correct)}.question-result[data-result=incorrect]{background:#fff1f0;border-left:4px solid var(--judgment-incorrect)}.question-result .result-verdict{display:flex;align-items:center;gap:8px;font-weight:700}.question-result[data-result=correct] .result-verdict{color:var(--judgment-correct)}.question-result[data-result=incorrect] .result-verdict{color:var(--judgment-incorrect)}.result-mark{font-family:Arial,sans-serif;font-size:24px;line-height:1;flex-shrink:0}
.application-round .question-prompt{font-size:17px;line-height:1.8;overflow-wrap:anywhere;margin:0 0 14px;color:#22634b}.application-round [data-level=improved] .question-prompt{color:#925918}.application-round [data-level=hard] .question-prompt{color:#a13737}.application-round [data-level=comprehensive] .question-prompt{color:#644590}.application-round :deep(.van-radio){min-height:46px;padding:10px 12px;margin:8px 0;border:1px solid var(--ui-line,#dde5df);border-radius:8px;align-items:flex-start}.application-round :deep(.van-radio[aria-checked=true]){background:#f0f6e9;border-color:var(--ui-accent,#22634b)}.application-round :deep(.van-radio__icon){margin-top:3px;flex-shrink:0}.application-round :deep(.van-radio__label){flex:1;min-width:0;overflow-wrap:anywhere;line-height:1.8;color:var(--ui-ink,#263c32)}.option-letter{font-weight:700;margin-right:4px}.question-result{margin-top:14px;padding:10px 14px;background:var(--ui-soft,#f2f5f0);border-radius:8px}.question-result p{margin:4px 0}.practice-submit{border-top:1px solid var(--ui-line,#dde5df);padding-top:20px}.practice-submit .round-score{font-size:21px;font-weight:700}.application-round details{margin-top:16px}.application-round summary{cursor:pointer;min-height:44px;align-content:center}
.course-return-nav{max-width:1200px;margin:auto;padding:12px 24px;display:flex;align-items:center;font:13px/1.5 "Microsoft YaHei",sans-serif}.course-return-nav :deep(.van-button){min-height:44px;height:auto;background:transparent;border:0;border-bottom:1px solid #718c59;border-radius:0;color:inherit;padding:0;font:inherit}@media(max-width:520px){.course-return-nav{padding:8px 15px;font-size:12px}}
.student-math-course{max-width:1080px;margin:auto;padding:24px;color:#263c32;--van-primary-color:#22634b;--van-button-primary-background:#22634b;--van-button-primary-border-color:#22634b;--van-tabs-bottom-bar-color:#22634b;--van-calendar-selected-day-background:#22634b}header,.section-heading{display:flex;align-items:center;justify-content:space-between;gap:16px}header h1{font-size:28px;margin:8px 0}nav,.course-actions{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}.course-panel{background:#fff;padding:24px;margin:20px 0;border:1px solid #dde5df;border-radius:16px;min-width:0}.student-math-course p,.student-math-course li{line-height:1.85;overflow-wrap:anywhere}.student-math-course :deep(.van-button){min-height:44px}.student-math-course :deep(.van-checkbox){margin:14px 0}.course-figure{max-width:100%;overflow:auto}.course-figure :deep(svg){max-width:100%;height:auto}.practice-question{padding:22px 0;border-top:1px solid #dde5df}.preserve{white-space:pre-wrap}.course-hint,.grade-history{background:#f2f5f0;padding:14px;border-radius:8px}.photo-list{display:flex;gap:10px;flex-wrap:wrap}.photo-list :deep(.van-button){height:auto;padding:4px}.photo-list img{display:block;max-width:150px;max-height:170px;object-fit:contain}.reset-content{padding:20px}.student-math-course [role=alert]{color:#a13434}.student-math-course :deep(.van-field__label){width:5em}.student-math-course :deep(.van-calendar__header .van-button){padding:0;width:44px}@media(max-width:600px){.student-math-course{padding:14px}.course-panel{padding:16px}header h1{font-size:23px}.student-math-course :deep(.van-field){flex-direction:column}.student-math-course :deep(.van-field__label){width:auto;margin-bottom:8px}}

.student-math-course{max-width:1200px;padding:25px 32px 40px;color:var(--ui-ink);font:16px/1.7 inherit;--van-primary-color:var(--ui-accent);--van-button-primary-background:var(--ui-accent);--van-button-primary-border-color:var(--ui-accent);--van-tabs-bottom-bar-color:var(--ui-accent)}
.student-math-course .course-heading{padding-bottom:22px}.student-math-course .course-heading h1{font-size:26px;margin:8px 0 0;line-height:1.4}.student-math-course .course-heading .eyebrow{margin:0;font-size:12px;color:var(--course-brown)}.student-math-course .progress-ring{background:var(--ui-soft);border:1px solid #ced9bf;padding:10px 24px;border-radius:12px;min-width:110px}.student-math-course .progress-ring strong{font:32px/1.5 Georgia,serif;color:var(--ui-accent)}
.course-tools-nav{margin:0!important;padding:16px 0;border-bottom:1px solid var(--ui-line)}.student-math-course .course-layout{display:grid;grid-template-columns:260px minmax(0,1fr);gap:24px;margin-top:25px}.student-math-course .lesson-list{display:grid;gap:7px;margin:0}.student-math-course .lesson-list h2{font-size:14px;margin:0 0 10px}.student-math-course .lesson-list :deep(.van-button){height:auto;min-height:110px;display:block;width:100%;text-align:left;background:#fff;border-color:var(--ui-line);padding:13px 12px}.student-math-course .lesson-list :deep(.van-button__text){display:block;width:100%}.lesson-name{display:block;font-size:16px;font-weight:700;line-height:1.65}.section-label{display:block;font-size:12px;font-weight:400;color:var(--ui-muted)}.lesson-study-meta{display:flex;justify-content:space-between;margin-top:8px;font-size:12px}.student-math-course .lesson-list :deep([aria-current=page]){background:#fcf7f0;border-color:#a95a26;border-left:5px solid #a95a26;color:#a95a26}.student-math-course .lesson-panel{padding:27px;background:#fff;border:1px solid var(--ui-line);border-radius:12px}.student-math-course .lesson-panel>h2{font-size:25px;margin:10px 0 18px;line-height:1.6;color:var(--ui-ink)}.student-math-course .lesson-panel>.eyebrow{font-size:12px;margin:0;color:var(--course-brown)}.student-math-course .lesson-tabs{margin:0 0 22px;padding:0 0 14px;gap:7px}.student-math-course .lesson-tabs :deep(.van-button){font-size:13px;padding:9px 14px}.student-math-course .lesson-tabs :deep([aria-current=page]){background:var(--ui-ink);border-color:var(--ui-ink);color:#fff}.student-math-course .course-panel{padding:0;margin:0;border:0;border-radius:0;background:transparent}.student-math-course .lesson-copy{font-size:15px;line-height:2}.student-math-course p,.student-math-course li{line-height:inherit}.student-math-course :deep(.van-button){font:inherit;height:auto;min-height:44px;padding:11px 16px;background:var(--ui-surface);color:var(--ui-ink);border:1px solid #b9c6a9;border-radius:8px}.student-math-course :deep(.van-button--primary){background:var(--ui-accent);border-color:var(--ui-accent);color:#fff}.student-math-course :deep(.van-cell){font:inherit;color:inherit}.student-math-course :deep(.van-field){background:transparent;padding:0;display:flex;flex-direction:column}.student-math-course :deep(.van-field__label){width:auto;margin-bottom:8px}.student-math-course :deep(.van-field__control){background:white;border:1px solid var(--ui-control);border-radius:8px;padding:14px;font:inherit;line-height:1.9}.student-math-course .course-figure :deep(.lesson-figure svg){display:block;width:100%;height:245px;max-width:440px;margin:auto}.student-math-course .course-figure{margin:0}.student-math-course .course-actions{margin:21px 0 0}.student-math-course .mobile-lesson-select{display:none}
@media(max-width:760px){.student-math-course{padding:20px 18px 40px}.student-math-course .course-layout{grid-template-columns:minmax(0,1fr);gap:16px}.student-math-course .lesson-list{display:none}.student-math-course .mobile-lesson-select{display:block}.student-math-course .lesson-panel{padding:20px}.student-math-course .progress-ring{min-width:70px;padding:10px}.student-math-course .progress-ring strong{font-size:25px}}

.student-math-course .mobile-lesson-select :deep(.van-field){display:flex;flex-direction:row;align-items:center;gap:8px;padding:10px 14px;border:1px solid var(--ui-control);border-radius:8px;background:white;min-height:44px}.student-math-course .mobile-lesson-select :deep(.van-field__control){border:0;padding:0;background:transparent;line-height:22px;font-size:16px;font-weight:700}.student-math-course .mobile-lesson-select :deep(.van-field__right-icon){margin:0;transform:rotate(90deg)}@media(max-width:520px){.student-math-course .course-heading h1{font-size:23px}.student-math-course .progress-ring strong{font-size:25px}.student-math-course .course-tools-nav :deep(.van-button){font-size:13px;padding:9px}.student-math-course .course-heading{padding-bottom:22px}.student-math-course .lesson-panel>h2{font-size:23px}.student-math-course .lesson-copy{font-size:15px}}

@media(max-width:600px){.student-math-course .course-figure :deep(.lesson-figure svg){height:auto}.student-math-course .mobile-lesson-select :deep(.van-cell__right-icon){transform:rotate(90deg)}.student-math-course .mobile-lesson-select :deep(.van-field){background:#fcf7f0;color:#a95a26}.student-math-course .mobile-lesson-select :deep(.van-field__control){color:inherit}}
.practice-figure{max-width:100%;margin:16px 0}.practice-figure :deep(.practice-diagram){margin:0;max-width:440px}.practice-figure :deep(svg){display:block;width:100%;height:auto;max-width:440px}.practice-figure :deep(figcaption){margin-top:4px;color:var(--ui-muted);font-size:12px;line-height:1.6}
.lesson-tabs :deep([aria-current=page] .english-pomo-marker){background:#fff7ec;border-radius:50%}
@media(max-width:1020px){
 .student-math-course .lesson-panel .lesson-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
 .student-math-course .lesson-panel .lesson-tabs :deep(.van-button){min-width:0;padding:8px 2px;font-size:13px;white-space:normal}
}
.student-math-course.math-course-compact-heading{--course-heading-size:26px;padding-top:12px}
.math-course-compact-heading .course-heading{padding-bottom:12px;gap:12px}
.math-course-compact-heading .course-heading h1{font-size:var(--course-heading-size);line-height:1.4;margin:0}
.math-course-compact-heading .course-heading .progress-ring{min-width:0;flex-shrink:0;padding:4px 12px}
.math-course-compact-heading .course-heading .progress-ring strong{font-size:var(--course-heading-size);line-height:1.4}
@media(max-width:520px){.student-math-course.math-course-compact-heading{--course-heading-size:23px}}
@media(max-width:760px){.student-math-course .lesson-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.student-math-course .lesson-tabs :deep(.van-button){padding:8px 4px;font-size:12px}.lesson-tabs :deep(.english-pomo-marker){width:18px;height:22px;margin-inline-start:3px}.lesson-tabs :deep(.english-pomo-marker>svg){width:18px;height:22px}}
</style>
