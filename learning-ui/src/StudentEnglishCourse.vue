<script setup>
import UnitChat from './UnitChat.vue';
import RecallChat from './RecallChat.vue';
import OralAssessment from './OralAssessment.vue';
import StudyChoiceGroup from './StudyChoiceGroup.vue';
import QuestionHelp from './QuestionHelp.vue';
import MathSourcePractice from './MathSourcePractice.vue';
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { Button, Cell, CellGroup, Field, Form, Radio, RadioGroup, Search, Tab, Tabs, Tag,Popup,Picker } from 'vant';
import StudentWordPilot from './StudentWordPilot.vue';
import StudentWordStudy from './StudentWordStudy.vue';
import StudentWordFormal from './StudentWordFormal.vue';
import StudentConceptFeedback from './StudentConceptFeedback.vue';
import ActionFeedbackButton from './ActionFeedbackButton.vue';
const requestCancelled=ref(false);
import StudentSentenceFrame from './StudentSentenceFrame.vue';
import StudentGrammarScene from './StudentGrammarScene.vue';
import StudentEnglishPomodoro from './StudentEnglishPomodoro.vue';
import EnglishPomodoroMarker from './EnglishPomodoroMarker.vue';
import EnglishDailyPractice from './EnglishDailyPractice.vue';
import EnglishLessonVideos from './EnglishLessonVideos.vue';
import DailyTomato from './DailyTomato.vue';
import {pendingPomodoroTargets} from './english-pomodoro-markers.js';
import 'vant/es/button/style';import 'vant/es/cell/style';import 'vant/es/cell-group/style';import 'vant/es/field/style';import 'vant/es/form/style';import 'vant/es/radio/style';import 'vant/es/radio-group/style';import 'vant/es/search/style';import 'vant/es/tabs/style';import 'vant/es/tab/style';import 'vant/es/tag/style';
const props=defineProps({controller:{type:Object,required:true}}),m=shallowRef(props.controller.model),a=props.controller.actions;
const sentenceOpened=ref(false);
const dailyMarker=ref(null);
const chatContext=ref('');
let beforeDoubts='lessons';
watch(()=>m.value.view,(view,previous)=>{
 if(view==='doubts')beforeDoubts=['words','lessons','videos','feynman','oral','daily','sentences'].includes(previous)?previous:'lessons';
});
watch(()=>[m.value.view,m.value.lesson?.id,m.value.word?.id],()=>{const s=m.value;if(s.view==='doubts')return;chatContext.value=(['words','word','recall','review'].includes(s.view)?[s.word?.word||s.unit?.title,s.word?.meaning]:[s.lesson?.title||s.unit?.title,...(s.lesson?.points||[])]).filter(Boolean).join('\n');},{immediate:true});
watch(()=>m.value.view,view=>{if(view==='sentences')sentenceOpened.value=true;},{immediate:true});
const unsubscribe=props.controller.subscribe(value=>m.value=value);
onBeforeUnmount(unsubscribe);
const recallAnswer=ref(''),quizAnswers=ref([]),filterPicker=ref(false);
const filters=[{text:'全部词条',value:'all'},{text:'待掌握',value:'pending'},{text:'已达标',value:'mastered'}];
const mainTab=computed(()=>m.value.view==='source-application'||m.value.practiceGroup&&['lesson','quiz'].includes(m.value.view)?'practice':['word','recall','words','review'].includes(m.value.view)?'words':['lesson','quiz','lessons'].includes(m.value.view)?'lessons':['source-topic','source-topics'].includes(m.value.view)?'source-topics':m.value.view);
const filtered=computed(()=>{const term=m.value.query.trim().toLowerCase();return m.value.words.filter(w=>(!term||w.word.toLowerCase().includes(term)||w.meaning.includes(term))&&(['all','required','optional'].includes(m.value.filter)||m.value.filter==='mastered'&&m.value.wordPassed[w.id]||m.value.filter==='pending'&&!m.value.wordPassed[w.id]));});
const feynman=computed(()=>m.value.state?.feynman[m.value.lesson?.id]||{}),last=computed(()=>feynman.value.attempts?.at(-1));
const nextLabel=computed(()=>m.value.words.indexOf(m.value.word)<m.value.words.length-1?'下一个单词':'返回本单元');
const pointLesson=computed(()=>!!window.GrowingEnglishPointCourses?.get(m.value.unit?.id)?.practice.groups[m.value.lesson?.id]);
const oralPoints=computed(()=>{
 const course=window.GrowingEnglishPointCourses?.get(m.value.unit?.id),id=m.value.lesson?.id;
 return (course?.practice.groups[id]||[]).map((p,i)=>{
  const step=course.lessons?.[id]?.steps?.[i];
  return {id:p.id,title:p.title,review:p.rule,example:step?.sentence,steps:[step?.translation,step?.explain].filter(Boolean),pitfall:p.pitfall};
 });
});
const oralPoint=computed(()=>oralPoints.value.find(p=>m.value.oralPoint?.lessonId===m.value.lesson.id&&p.id===m.value.oralPoint.pointId)||oralPoints.value[0]);
const pomoTargets=computed(()=>pendingPomodoroTargets(m.value.pomodoro,m.value.unit?.id));
const pomoPaused=computed(()=>m.value.pomodoro?.rounds?.at(-1)?.pauseUntil!=null);
const lessonTarget=id=>pomoTargets.value.find(t=>t.lessonId===id);
watch([()=>m.value.view,()=>m.value.lesson?.id,()=>m.value.attempt?.options],()=>{quizAnswers.value=[];recallAnswer.value='';});
function submitRecall(){const before=m.value.stage;a.submitRecall(recallAnswer.value);if(before==='recall'||m.value.stage!==before)recallAnswer.value='';}
</script>
<template>
 <nav class="course-return-nav"><Button tag="a" :href="'units.html?subject=english&term='+encodeURIComponent(m.unit?.term||'upper')" data-growing-back>← 返回上一级</Button></nav>
 <main class="student-english-course" :class="{'student-word-enabled':m.studyEnabled}">
  <template v-if="m.kind==='error'"><h1>{{ m.title }}</h1><p role="status">{{ m.message }}</p><a :href="m.backHref">返回英语目录</a></template>
  <template v-else>
   <header class="student-english-header unit-header"><h1>Unit {{ m.unit.number }}<br>{{ m.unit.title }}</h1></header>
   <StudyChoiceGroup class="student-english-links tabs" aria-label="英语学习工具"><Button v-for="item in [{id:'words',text:m.studyEnabled?'单词学习':'单词与默写'},{id:'lessons',text:'阅读与语法'},...(m.videos?.length?[{id:'videos',text:'视频讲解'}]:[]),{id:'feynman',text:'闭卷复述'},{id:'oral',text:'AI 口试'}]" :key="item.id" :data-step="item.id" :aria-current="mainTab===item.id?'page':undefined" @click="a.navigate(item.id)">{{item.text}}</Button>
    <Button v-if="m.dailyAvailable" data-step="daily" :aria-current="m.view==='daily'?'page':undefined" @click="a.navigate('daily')">每日一练<DailyTomato :kind="dailyMarker" count-label="本次练习"/></Button>
    <Button v-if="m.practiceGroups?.length" :aria-current="mainTab==='practice'?'page':undefined" @click="a.practice()">应用练习</Button><Button data-step="doubts" :aria-current="mainTab==='doubts'?'page':undefined" @click="a.navigate('doubts')">我有疑问</Button><Button v-if="m.hasSourceBank" :aria-current="mainTab==='source-bank'?'page':undefined" @click="a.sourceBank()">真题题库</Button><Button v-if="m.hasSourceBank&&m.sourceResources?.length" :aria-current="mainTab==='source-topics'?'page':undefined" @click="a.sourceTopics()">专题训练</Button><Button v-if="m.unit.number===1&&!m.studyEnabled" :aria-current="mainTab==='pilot'?'page':undefined" @click="a.navigate('pilot')">10词试学</Button><Button :aria-current="m.view==='sentences'?'page':undefined" @click="a.navigate('sentences')">句子闯关</Button></StudyChoiceGroup>
   <StudentEnglishPomodoro v-if="m.pomodoro&&m.view!=='daily'" :model="m.pomodoro" :actions="a" :unit="m.unit" :view="m.view"/>
   <EnglishDailyPractice v-if="controller.dailyPractice" :context="controller.dailyPractice" :visible="m.view==='daily'" @marker="dailyMarker=$event"/>
   <EnglishLessonVideos v-if="m.view==='videos' && m.videos?.length" :key="m.unit.id" :videos="m.videos" :practice="m.videoPractice"/>
   <p v-if="m.notice && m.view!=='feynman'" role="status" aria-live="polite" class="student-english-notice">{{ m.notice }}</p>
   <StudyChoiceGroup v-if="mainTab==='practice'" class="student-english-actions practice-groups" aria-label="应用练习题组"><Button v-for="group in m.practiceGroups" :key="group.id" :aria-pressed="m.practiceGroup?.id===group.id" @click="a.practice(group.id)">{{group.title}} · {{group.count}}题</Button></StudyChoiceGroup>
   <section v-if="m.view==='source-topics'" class="student-english-panel" aria-label="本单元专题训练"><h2>专题训练</h2><CellGroup><Cell v-for="resource in m.sourceResources" :key="resource.documentId" :title="resource.title" is-link clickable @click="a.sourceResource(resource.documentId)"/></CellGroup></section>
   <MathSourcePractice v-if="['source-bank','source-topic','source-application'].includes(m.view)&&controller.sourcePractice" :controller="controller.sourcePractice" :context-key="m.view+':'+(m.practiceGroup?.id||'')"/>
<StudentSentenceFrame v-if="sentenceOpened" v-show="m.view==='sentences'" :active="m.view==='sentences'" :target="m.sentenceTarget" :actions="a" :pomodoro-targets="pomoTargets" :pomodoro-paused="pomoPaused" :src="'english-sentence-demo.html?embed=1&amp;v=20261127-english-markers-1&amp;unit='+m.unit.id"/>
   <StudentWordStudy v-if="m.studyEnabled&&['words','word','review'].includes(m.view)" :model="m" :actions="a" :pomodoro-targets="pomoTargets" :pomodoro-paused="pomoPaused"/>
   <StudentWordFormal v-else-if="m.studyEnabled&&m.view==='recall'" :model="m" :actions="a" :pomodoro-targets="pomoTargets" :pomodoro-paused="pomoPaused"/>
   <section v-else-if="m.view==='words'" class="word-library" aria-label="本单元词表"><h2>{{ m.words.length }}个单词与短语（{{ m.passed }}/{{ m.words.length }}）</h2><div class="word-tools"><Field :model-value="m.query" placeholder="输入英文或中文" aria-label="搜索词条或释义" @update:model-value="a.query"/><Cell :value="filters.find(f=>f.value===m.filter)?.text" is-link clickable @click="filterPicker=true"/></div><div class="student-english-grid word-grid"><article v-for="w in filtered" :key="w.id" class="word-card" :class="{'word-card-pending':!m.wordPassed[w.id]}"><Tag :plain="!!m.wordPassed[w.id]" :data-judgment="m.wordPassed[w.id]?'correct':undefined">{{ m.wordPassed[w.id]?'默写达标':'待掌握' }}</Tag><h3><Button class="word-card-link" @click="a.word(w.id)">{{w.word}}</Button></h3><p>{{w.meaning}}</p></article></div><p v-if="!filtered.length">没有符合条件的词条，请调整搜索或筛选。</p></section>
   <section v-else-if="m.view==='word'" class="student-english-panel"><Tag :plain="!!(m.wordFullyPassed||m.wordPassed[m.word.id])" :data-judgment="m.wordFullyPassed||m.wordPassed[m.word.id]?'correct':undefined">{{ m.wordFullyPassed?'✓ 拼写与词义词类均已掌握':m.wordPassed[m.word.id]?'✓ 历史默写达标 · 可补测描述':'待掌握' }}</Tag><h2 lang="en">{{ m.word.word }}</h2><template v-if="m.hideWordMeaning"><p>七次默写已完成，词义与词类已隐藏，请继续验证。</p></template><template v-else><p>{{ m.word.meaning }}</p><p v-if="m.description.plurals.length">复数：{{ m.description.plurals.join(' / ') }}</p></template><div class="student-english-actions"><Button @click="a.speak(false)">听发音</Button><Button type="primary" @click="a.recall">{{ m.state.words[m.word.id]?.practice?'继续本词验证':'开始闭卷默写 · 7次' }}</Button><Button @click="a.navigate('words')">返回词表</Button></div></section>
   <section v-else-if="m.view==='recall' && m.run" class="student-english-panel" :data-stage="m.stage"><p>拼写 {{ m.run.answers.length }}/7</p><template v-if="m.stage!=='oral'"><h2>{{ m.stage==='recall'?m.word.meaning:m.word.word }}</h2><p v-if="m.stage!=='recall'">请默写这个词的复数形式。中文释义已隐藏。</p><Form @submit="submitRecall"><Field v-model="recallAnswer" :label="m.stage==='recall'?'第 '+(m.run.answers.length+1)+'/7 次':'复数形式'" :aria-label="m.stage==='recall'?'英文默写':'复数形式'" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="140" :rules="[{required:true,message:'请先填写答案'}]"/><Button type="primary" native-type="submit">{{ m.stage==='recall'?'提交默写':'确认复数' }}</Button></Form><p v-if="m.failedAnswer" data-judgment="incorrect" class="student-english-gap">刚才拼写有误，你写的是：{{ m.failedAnswer }}；正确词条：{{ m.word.word }}。请看清后重新默写。</p></template><template v-else><h2 lang="en">{{ m.word.word }}</h2><Form @submit="requestCancelled=false;a.gradeOral()"><Field :model-value="m.run.draft" type="textarea" rows="4" label="词义和词类描述" maxlength="2000" :disabled="m.busy" :readonly="m.completed" :rules="[{required:true,message:'请先说出词类以及中文意思'}]" @update:model-value="a.oralDraft"/><div class="student-english-actions"><ActionFeedbackButton type="primary" native-type="submit" :disabled="m.busy||m.completed" :loading="m.busy" :cancelled="requestCancelled" :result-key="m.oralSaved?m.run.oral?.at:undefined">提交</ActionFeedbackButton><Button v-if="m.busy" @click="requestCancelled=true;a.cancel()">取消等待</Button></div></Form><section v-if="m.run.oral" aria-label="批改结果"><p>拼写：<span class="mark-ok">✓</span> 词义：<span :class="m.run.oral.meaningPassed?'mark-ok':'mark-bad'">{{ m.run.oral.meaningPassed?'✓':'✗' }}</span> 词类：<span :class="m.run.oral.posPassed?'mark-ok':'mark-bad'">{{ m.run.oral.posPassed?'✓':'✗' }}</span></p><p v-if="m.run.oral.feedback&&!(m.run.oral.meaningPassed&&m.run.oral.posPassed)" class="mark-bad">{{ m.run.oral.feedback }}</p><ul class="student-english-gap"><li v-for="(error,i) in m.run.oral.errors" :key="i" class="mark-bad">{{ error }}</li></ul><div class="student-english-actions"><Button v-if="!m.oralSaved || m.run.oral.meaningPassed&&m.run.oral.posPassed&&!m.run.oral.errors.length&&!m.completed" @click="a.retryOralSave">重试保存</Button><Button :disabled="m.busy||!m.oralSaved||m.run.oral.meaningPassed&&m.run.oral.posPassed&&!m.run.oral.errors.length&&!m.completed" @click="a.nextWord">{{ nextLabel }}</Button></div></section></template><Button @click="a.navigate('word')">返回词条</Button></section>

   <section v-else-if="m.view==='lessons'"><h2>阅读导学与语法微课</h2><CellGroup><Cell v-for="(l,i) in m.lessons" :key="l.id" :data-lesson="l.id" :label-class="l.questions.length&&m.lessonPassed[l.id]?'judgment-passed':undefined" :label="!l.questions.length?'暂无检测题':m.lessonPassed[l.id]?'✓ 检测达标':'待检测'" is-link @click="a.lesson(l.id)"><template #title>{{(i+1)+'. '+l.title}}<EnglishPomodoroMarker :target="lessonTarget(l.id)" :paused="pomoPaused"/></template></Cell></CellGroup></section>
   <article v-else-if="m.view==='lesson'" class="student-english-panel lesson-reading"><header class="lesson-reading-heading"><h2>{{ m.practiceGroup?.title||m.lesson.title }}<EnglishPomodoroMarker :target="lessonTarget(m.lesson.id)" :paused="pomoPaused"/></h2></header>
    <StudentGrammarScene v-if="pointLesson" :key="m.unit.id+':'+m.lesson.id+':'+(m.practiceGroup?.id||'learn')" :unit="m.unit.id" :lesson="m.lesson.id" :target="m.pointTarget" :practice-only="!!m.practiceGroup" :actions="a" :pomodoro-targets="pomoTargets" :pomodoro-paused="pomoPaused"/>
<template v-else><section aria-label="学习要点"><h3 class="lesson-section-label">学习要点</h3><ol class="lesson-reading-points"><li v-for="(point,i) in m.lesson.points" :key="i"><span class="lesson-point-number" aria-hidden="true">{{String(i+1).padStart(2,'0')}}</span><p>{{ point }}</p></li></ol></section><section class="lesson-reading-example" aria-label="例句"><h3 class="lesson-section-label">看一个例子</h3><p lang="en">{{ m.lesson.example }}</p></section><section v-if="m.lesson.pitfall" class="lesson-pitfall"><h3>容易混淆的重点（必考坑）</h3><p class="quiz-answer-wrong">{{m.lesson.pitfall.rule}}</p><p class="quiz-answer-correct">✓ {{m.lesson.pitfall.correct}}</p><p class="quiz-answer-wrong">✗ {{m.lesson.pitfall.wrong}}</p></section></template><footer v-if="!m.practiceGroup" class="lesson-reading-footer"><p v-if="!m.lesson.questions.length" role="status">本课暂无已核验检测题，可以继续学习讲解。</p><Button v-else type="primary" @click="a.quiz">{{pointLesson?'本课综合检测':'开始检测'}} · {{m.lesson.questions.length}}题<EnglishPomodoroMarker :target="pomoTargets.find(t=>t.kind==='lesson'&&t.lessonId===m.lesson.id)" :paused="pomoPaused"/></Button></footer></article>
   <section v-else-if="m.view==='quiz'&&m.attempt" class="student-english-panel">
    <template v-if="m.attempt.result"><div class="quiz-results-summary"><span>已作答 {{m.attempt.result.answers.length}} / {{m.lesson.questions.length}} 题</span><strong :class="{'quiz-answer-wrong':m.attempt.result.correct<7,'quiz-answer-correct':m.attempt.result.correct>7}">本轮得分 {{m.attempt.result.correct}} / {{m.lesson.questions.length}}</strong></div><p :data-judgment="m.attempt.result.correct===m.lesson.questions.length?'correct':undefined">本轮检测{{ m.attempt.result.saved?'已保存，已达标。':m.attempt.result.correct===m.lesson.questions.length?'全部正确，记录尚未保存。':'未计入掌握。' }}</p>
     <ol class="quiz-result-list"><li v-for="(q,i) in m.lesson.questions" :key="q.id||i" :class="m.attempt.result.answers[i]===q.answer?'quiz-result-correct':'quiz-result-wrong'"><div class="quiz-question-heading"><strong>{{q.prompt}}</strong><QuestionHelp :question="q" :knowledge="m.lesson.title" :incorrect="m.attempt.result.answers[i]!==q.answer" :wrong-count="m.attempt.result.wrongCounts?.[q.id||m.lesson.id+':'+i]||0" review-layout/></div><p class="quiz-submitted-answer"><span>你的答案：{{m.attempt.result.answers[i]}}</span><strong :class="m.attempt.result.answers[i]===q.answer?'quiz-answer-correct':'quiz-answer-wrong'">{{m.attempt.result.answers[i]===q.answer?'✓ 答对':'✗ 答错'}}</strong></p></li></ol>
     <div class="student-english-actions"><Button @click="a.quiz">再测一次</Button><Button @click="a.lesson(m.lesson.id)">回看讲解</Button><Button @click="a.navigate('lessons')">返回微课列表</Button></div>
    </template>
    <template v-else><h2>{{m.lesson.title}}</h2><p>请独立作答，未达标可以回看讲解再测。</p><Form @submit="a.submitQuiz(m.lesson.questions.map((_,i)=>quizAnswers[i]))">
     <template v-for="(q,i) in m.lesson.questions" :key="q.id||i"><div class="quiz-question-heading"><h3>{{i+1}}. {{q.prompt}}</h3></div><Field :name="'q'+i" :aria-label="'第'+(i+1)+'题答案'" :model-value="quizAnswers[i]" :rules="[{required:true,message:'请选择答案'}]"><template #input><RadioGroup v-model="quizAnswers[i]"><Radio v-for="(option,j) in m.attempt.options[i]" :key="option" :name="option">{{String.fromCharCode(65+j)}}. {{option}}</Radio></RadioGroup></template></Field></template><Button type="primary" native-type="submit">提交检测</Button>
    </Form></template>
   </section>
   <section v-else-if="m.view==='oral'" class="student-english-panel">
    <div class="oral-selectors">
     <select aria-label="口试微课" :value="m.lesson.id" @change="a.lesson($event.target.value);a.navigate('oral')">
      <option v-for="lesson in m.lessons" :key="lesson.id" :value="lesson.id">{{lesson.title}}</option>
     </select>
     <select v-if="oralPoints.length" aria-label="口试要点" :value="oralPoint.id" @change="a.oralPoint($event.target.value)">
      <option v-for="point in oralPoints" :key="point.id" :value="point.id">{{point.title}}</option>
     </select>
    </div>
    <OralAssessment :key="[m.unit.id,m.lesson.id,oralPoint?.id].join(':')" subject="english" :unit="m.unit.id" :node="m.lesson"
     :point="oralPoint" :ready="a.oralReady()" :daily="m.dailyAvailable" :account="controller.unitChat" @recall="a.feynmanLesson(m.lesson.id)" @daily="a.navigate('daily')"/>
   </section>
   <RecallChat v-else-if="m.view==='feynman'" title="闭卷复述" :key="m.lesson.id" :topic="m.lesson.title"
     prompt="解释它的意思和使用条件，举一个自己的例子，再指出一个容易混淆的地方。可以用中文讲解，用英文举例。"
     :draft="feynman.draft||''" :attempts="feynman.attempts" :busy="m.busy" :message="m.notice"
     submit-label="AI评阅概念复述" @edit="a.feynmanDraft" @grade="a.gradeFeynman()" @cancel="a.cancel()">
    <template v-if="m.validExplanation&&last" #feedback><StudentConceptFeedback :result="last"/></template>
   </RecallChat>
   <UnitChat v-else-if="m.view==='doubts'" :key="m.unit.id" :unit="m.unit.id" :title="'Unit '+m.unit.number+' · '+m.unit.title" subject="英语" :context="chatContext||m.unit.title" :options="controller.unitChat" @close="a.navigate(beforeDoubts)"/>
   <StudentWordPilot v-else-if="m.view==='pilot'&&m.pilot" :controller="m.pilot"/>
   <Popup v-model:show="filterPicker" position="bottom" round teleport="body"><Picker title="词条筛选" :columns="filters" :model-value="[m.filter]" @confirm="({selectedValues})=>{filterPicker=false;a.filter(selectedValues[0])}" @cancel="filterPicker=false"><template #cancel><span class="van-icon van-icon-cross" role="img" aria-label="关闭词条筛选"></span></template></Picker></Popup>
  </template>
 </main>
</template>
<style scoped>
.oral-selectors{display:flex;flex-wrap:wrap;gap:10px}
.oral-selectors select{min-width:0;max-width:100%;min-height:44px;padding:6px 10px;font:inherit;border:1px solid var(--ui-line);background:var(--ui-surface);color:inherit;border-radius:10px}
.student-english-course :deep(.source-question .van-radio){padding:10px 12px}
.quiz-result-correct{--quiz-result-ink:var(--judgment-correct);background:#effaf2;border:1px solid #c9e4d0}
.quiz-result-wrong{--quiz-result-ink:var(--judgment-incorrect)}
.quiz-result-list>li,.quiz-result-list :deep(.question-help-trigger.van-button){color:var(--quiz-result-ink)}
.quiz-question-heading{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-top:16px}.quiz-question-heading>h3,.quiz-question-heading>strong{white-space:pre-wrap;flex:1;min-width:0;margin:0;font-size:17px;line-height:1.8;overflow-wrap:anywhere}
.lesson-pitfall{margin:24px 0;padding:20px;background:#fff7f7;border-left:3px solid #b91c1c;line-height:1.9}.lesson-pitfall h3{font-size:18px;color:#b91c1c}.lesson-pitfall p{overflow-wrap:anywhere}
.lesson-reading{max-width:860px;margin-inline:auto;padding:32px}
.lesson-reading .lesson-reading-heading{padding-bottom:24px;border-bottom:1px solid #e2e8e1;margin-bottom:24px}
.lesson-reading h2{margin:0;font-size:24px;line-height:1.5}
.lesson-reading .lesson-section-label{font-size:13px;color:#64746b;font-weight:500;margin:0 0 16px}
.lesson-reading .lesson-reading-points{list-style:none;margin:0;padding:0;display:grid;gap:20px}
.lesson-reading-points li{display:grid;grid-template-columns:26px minmax(0,1fr);gap:14px;align-items:baseline}
.lesson-reading .lesson-point-number{font-size:13px;color:#789083;font-variant-numeric:tabular-nums}
.lesson-reading .lesson-reading-points p{margin:0;font-size:16px;line-height:1.95;overflow-wrap:anywhere}
.lesson-reading .lesson-reading-example{margin-top:28px;padding:20px 24px;background:#f2f6f2;border-left:3px solid #8cad91}
.lesson-reading .lesson-reading-example p{font-size:16px;line-height:1.9;margin:0;overflow-wrap:anywhere}
.lesson-reading .lesson-reading-example h3{margin-bottom:10px}
.lesson-reading .lesson-reading-footer{margin-top:26px;display:flex;justify-content:flex-end}
@media(max-width:650px){.student-english-course .lesson-reading{padding:22px 18px}.lesson-reading h2{font-size:21px}.lesson-reading-points li{gap:10px;grid-template-columns:22px minmax(0,1fr)}.lesson-reading .lesson-reading-example{padding:18px}.lesson-reading-footer .van-button{width:100%}}

.student-english-panel .quiz-answer-correct{color:var(--judgment-correct);font-weight:600}
.student-english-panel .quiz-answer-wrong{color:var(--judgment-incorrect);font-weight:600}
.quiz-results-summary,.quiz-submitted-answer{display:flex;align-items:center;flex-wrap:wrap;gap:10px 24px}.quiz-submitted-answer>span{min-width:0;overflow-wrap:anywhere}.quiz-submitted-answer>strong{white-space:nowrap}.quiz-result-list>li{padding:16px;margin-bottom:16px;border-radius:8px}.quiz-result-list .quiz-result-wrong{background:#fff1f0;border:1px solid #e7a09a}.quiz-results-summary{margin:0 0 12px}
.mark-ok{color:var(--judgment-correct);font-weight:700}
.mark-bad{color:var(--judgment-incorrect)}
.concept-answer :deep(.van-field__label){display:none}
.course-return-nav{max-width:1200px;margin:auto;padding:12px 24px;display:flex;align-items:center;font:13px/1.5 "Microsoft YaHei",sans-serif}.course-return-nav :deep(.van-button){min-height:44px;height:auto;background:transparent;border:0;border-bottom:1px solid #718c59;border-radius:0;color:inherit;padding:0;font:inherit}@media(max-width:520px){.course-return-nav{padding:8px 15px;font-size:12px}}
.student-english-course{max-width:1100px;margin:auto;padding:24px;color:#24352e;font-family:system-ui,-apple-system,"Microsoft YaHei",sans-serif;--van-primary-color:#22634b;--van-button-primary-background:#22634b;--van-button-primary-border-color:#22634b;--van-tabs-bottom-bar-color:#22634b;--van-radio-checked-icon-color:#22634b}.student-english-course h1{font-size:clamp(28px,4vw,42px);line-height:1.25;margin:12px 0}.student-english-course h2{font-size:22px;line-height:1.4}.student-english-course p,.student-english-course li{line-height:1.8}.student-english-header{display:grid;grid-template-columns:minmax(0,1fr) minmax(200px,300px);gap:24px;margin-bottom:24px}.student-english-muted{color:#64746b}.student-english-links,.student-english-actions{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin:18px 0}.student-english-course a{color:#22634b;min-height:44px;display:inline-flex;align-items:center}.student-english-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:14px;margin-top:20px}.student-english-card{border-radius:12px;overflow:hidden}.student-english-panel{padding:24px;background:#fff;border:1px solid #e2e8e1;border-radius:14px;margin-top:20px;overflow-wrap:anywhere}.student-english-panel blockquote{margin:18px 0;padding:20px;background:#f2f6f2;line-height:1.8}.student-english-notice{background:#edf3ee;padding:14px 18px;border-radius:10px}.student-english-gap{color:#9f3131}.student-english-message{border-bottom:1px solid #e2e8e1;padding:12px 0;white-space:pre-wrap}.student-english-course :deep(.van-button){min-height:44px}.student-english-course :deep(.van-cell){min-height:44px;line-height:1.6}.student-english-course :deep(.van-field__label){width:90px;white-space:normal}.student-english-course :deep(.van-radio){min-height:44px;padding:8px 0}.student-english-course :deep(.van-field__control){background:transparent;border:0;padding:0;min-height:0;font:inherit;box-shadow:none}.student-english-course :deep(.van-cell__title){overflow-wrap:anywhere}.student-english-course :deep(.van-field__value){min-width:0}.student-english-course :deep(.van-field__body){min-width:0}.student-english-course :deep(.van-field__control--custom){display:block}.student-english-course a:focus-visible{outline:2px solid #22634b;outline-offset:3px}@media(max-width:650px){.student-english-course{padding:16px}.student-english-header{grid-template-columns:1fr;gap:12px}.student-english-panel{padding:18px}.student-english-course :deep(.van-field){flex-direction:column}.student-english-course :deep(.van-field__label){width:auto;margin-bottom:8px}}


.student-english-course{max-width:1180px;padding:26px;margin:auto;color:var(--ui-ink);font-family:inherit;--van-primary-color:var(--ui-accent);--van-button-primary-background:var(--ui-accent);--van-button-primary-border-color:var(--ui-accent);--van-tabs-bottom-bar-color:var(--ui-accent);--van-radio-checked-icon-color:var(--ui-accent)}.student-english-header{display:flex;justify-content:space-between;align-items:start;gap:20px;margin-bottom:20px}.student-english-header .eyebrow{font-size:12px;letter-spacing:.04em;margin:0 0 14px;color:var(--ui-muted)}.student-english-header h1{font-size:26px;font-weight:600;line-height:1.4;margin:0 0 0}.student-english-header p{font-size:16px;margin:0 0 14px}.student-english-header a{display:inline-block;min-height:0;line-height:27px;text-decoration:underline}.unit-select{width:280px}.unit-select :deep(.van-cell){border:1px solid var(--ui-control);border-radius:8px;padding:10px 14px;min-height:44px}.student-english-course .student-english-links{margin:0 0 56px;gap:8px}.student-english-course :deep(.van-button){font:inherit;min-height:44px;height:auto;padding:10px 16px;border-radius:8px;border:1px solid #b9c6a9;background:white;color:var(--ui-ink)}.student-english-course :deep(.van-button--primary),.student-english-links :deep([aria-current=page]){background:var(--ui-accent);border-color:var(--ui-accent);color:white}.student-english-course .word-library>h2{font-size:20px;margin:0 0 14px;line-height:1.5}.word-tools{display:flex;align-items:center;gap:12px;margin:20px 0}.word-tools :deep(.van-field){font-size:13px;line-height:22px;width:270px;padding:10px;border:1px solid var(--ui-control);border-radius:8px;background:white}.word-tools :deep(.van-cell:not(.van-field)){font-size:13px;line-height:22px;width:auto;min-width:108px;padding:10px 14px;border:1px solid var(--ui-control);border-radius:8px}.student-english-course .student-english-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:20px}.student-english-course .word-card{padding:16px;border:1px solid var(--ui-line);border-radius:12px;background:white;min-height:138px}.student-english-course .word-card-pending{background:#fff3df;border-color:#e5c698}.word-card :deep(.van-tag){font-size:12px;color:#80551e;background:#f4dfba;border-radius:6px;padding:2px 8px;margin-bottom:8px}.word-card :deep(.van-tag.optional){color:#855c16;background:#fff1d8}.word-card h3{font-size:18px;margin:0 0 14px}.student-english-course .word-card :deep(.word-card-link){border:0;background:transparent;padding:0;min-height:0;line-height:1.7;font-size:18px;font-weight:700;display:block;text-align:left;width:100%}.word-card :deep(.van-button__content){justify-content:flex-start;width:100%}.student-english-course :deep(.van-cell__value){text-align:left;color:var(--ui-ink)}.student-english-course :deep(.van-cell__right-icon){color:var(--ui-ink);transform:rotate(90deg)}.word-card p{font-size:14px;color:var(--ui-muted);margin:0}.student-english-course .student-english-panel{padding:24px;border-radius:12px;border-color:var(--ui-line);margin:0 0 20px;background:white}.student-english-course h2{font-size:20px}.student-english-course :deep(.van-cell){font:inherit;color:inherit}.student-english-course :deep(.van-field:not(.word-tools .van-field)){background:transparent}.student-english-panel :deep(.van-field){display:flex;flex-direction:column;padding:0;margin:20px 0}.student-english-course :deep(.van-field__label){width:auto;margin-bottom:8px}.student-english-course :deep(.van-field__control){font:inherit}.student-english-panel :deep(.van-field__control){border:1px solid var(--ui-control);border-radius:8px;padding:12px;background:white}.student-english-panel :deep(.van-field__control--custom){border:0;padding:0}.student-english-panel :deep(.van-field__control--custom input){border:0}.student-english-course :deep(.van-radio__label){font:inherit;color:inherit}
@media(max-width:760px){.student-english-course{padding:18px}.student-english-header{display:flex;flex-direction:column;gap:12px}.unit-select{width:100%}.student-english-course .student-english-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.student-english-course .student-english-panel{padding:20px}.student-english-course .student-english-links{margin-bottom:40px;gap:8px}.student-english-links :deep(.van-button){flex:1;white-space:nowrap;padding:10px}.word-tools{flex-wrap:wrap}}
@media(max-width:420px){.student-english-course{padding:12px}.student-english-course .student-english-grid{grid-template-columns:1fr}.student-english-header h1{font-size:28px}.student-english-course .student-english-panel{padding:16px}.word-tools>*{width:100%!important}.student-english-course .student-english-links{gap:5px}.student-english-links :deep(.van-button){font-size:13px;padding:9px}}

</style>
<style scoped>
.lesson-pitfall{margin:24px 0;padding:20px;background:#fff7f7;border-left:3px solid #b91c1c;line-height:1.9}.lesson-pitfall h3{font-size:18px;color:#b91c1c}.lesson-pitfall p{overflow-wrap:anywhere}
.lesson-reading{max-width:860px;margin-inline:auto;padding:32px}
.lesson-reading .lesson-reading-heading{padding-bottom:24px;border-bottom:1px solid #e2e8e1;margin-bottom:24px}
.lesson-reading h2{margin:0;font-size:24px;line-height:1.5}
.lesson-reading .lesson-section-label{font-size:13px;color:#64746b;font-weight:500;margin:0 0 16px}
.lesson-reading .lesson-reading-points{list-style:none;margin:0;padding:0;display:grid;gap:20px}
.lesson-reading-points li{display:grid;grid-template-columns:26px minmax(0,1fr);gap:14px;align-items:baseline}
.lesson-reading .lesson-point-number{font-size:13px;color:#789083;font-variant-numeric:tabular-nums}
.lesson-reading .lesson-reading-points p{margin:0;font-size:16px;line-height:1.95;overflow-wrap:anywhere}
.lesson-reading .lesson-reading-example{margin-top:28px;padding:20px 24px;background:#f2f6f2;border-left:3px solid #8cad91}
.lesson-reading .lesson-reading-example p{font-size:16px;line-height:1.9;margin:0;overflow-wrap:anywhere}
.lesson-reading .lesson-reading-example h3{margin-bottom:10px}
.lesson-reading .lesson-reading-footer{margin-top:26px;display:flex;justify-content:flex-end}
@media(max-width:650px){.student-english-course .lesson-reading{padding:22px 18px}.lesson-reading h2{font-size:21px}.lesson-reading-points li{gap:10px;grid-template-columns:22px minmax(0,1fr)}.lesson-reading .lesson-reading-example{padding:18px}.lesson-reading-footer .van-button{width:100%}}

.student-english-panel .quiz-answer-correct{color:var(--judgment-correct);font-weight:600}
.student-english-panel .quiz-answer-wrong{color:var(--judgment-incorrect);font-weight:600}
@media(max-width:760px){.student-english-course.student-word-enabled{padding-bottom:calc(150px + env(safe-area-inset-bottom,0px))}}
</style>
