<script setup>
import WeakPointMarker from './WeakPointMarker.vue';
import {Button,Cell,Progress,Tag} from 'vant';
import {computed, ref, watch} from 'vue';
import StudentRewardDialog from './StudentRewardDialog.vue';
import MathCatalogTools from './MathCatalogTools.vue';
import CatalogPaperTools from './CatalogPaperTools.vue';
import MonthlyPlan from './MathMonthlyPlan.vue';
import lessonVideos from './english-lesson-videos.json';
import {grammarScore} from './video-challenge.js';
import 'vant/es/button/style';import 'vant/es/cell/style';import 'vant/es/progress/style';import 'vant/es/tag/style';
const props=defineProps({model:{type:Object,required:true}}),rewardUnit=ref(null);
const grammarOpen=ref(false);
const physicsPanel=ref(location.hash==='#physics-today'?'review':'');
watch(()=>props.model.subject+':'+props.model.term,()=>{rewardUnit.value=null;grammarOpen.value=false;physicsPanel.value='';});
const grammarLessons=computed(()=>[
 ['english-8a-06','u6-tenses','八大时态'],
 ['english-8a-06','u6-linking','系动词大作战'],
 ['english-8a-06','missing-ten','消失的十分钟'],
 ['english-8a-07','u7-cake','五种基本句型'],
 ['english-8a-07','u7-sentences','五种基本句型']
].map(([unit,video,topic])=>{
 if(video==='missing-ten')return {topic,title:'消失的十分钟 · 系动词互动剧',duration:'11:41',score:grammarScore(video,props.model.grammarRounds?.[video]),href:'english-lesson-videos/missing-ten/index.html?video=missing-ten&term='+props.model.term};
 const {title,seconds}=lessonVideos[unit].find(item=>item.id===video);
 const duration=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 const score=grammarScore(video,props.model.grammarRounds?.[video]);
 return {topic,title,duration,score,href:'english-course.html?'+new URLSearchParams({unit,videos:'1',video})};
}));
const progressLevel=value=>!Number.isFinite(value)?undefined:value>=90?'mastered':value>=60?'growing':value>=30?'developing':value>0?'started':'none';
</script>
<template>
 <section class="student-catalog" :class="model.kind==='catalog'?'catalog-shell':''" :data-student-page="model.kind">
  <StudentRewardDialog v-if="rewardUnit" :unit="rewardUnit" :read-reward="model.readReward" @close="rewardUnit=null"/>
  <template v-if="model.kind==='catalog'">
   <nav class="page-nav" aria-label="页面导航"><Button tag="a" href="index.html" class="back-link" icon="arrow-left">返回选科</Button></nav>
   <div class="catalog-actions"><nav class="term-switch" aria-label="选择教材册次"><Button v-for="term in model.terms" :key="term.key" tag="a" :href="term.href" :aria-current="term.key===model.term?'page':undefined">{{term.name}}</Button></nav><Button v-if="!model.unavailable&&(model.term==='upper'||(model.subject==='math'&&model.term==='lower'))" tag="a" :href="model.resources.href" class="resources-link">{{model.resources.label}}</Button></div>
   <p v-if="model.unavailable" class="verification-note" role="status">{{model.notice}}</p>
   <template v-else>
   <MathCatalogTools v-if="model.derivationHref && ['upper','lower'].includes(model.term)" :key="model.term" :derivation-href="model.derivationHref" :monthly-math="model.monthlyMath"/>
   <template v-else-if="model.subject==='physics'&&model.term==='upper'">
    <CatalogPaperTools v-model="physicsPanel" :key="model.term" subject="physics" :has-review="!!model.monthlyPhysics"/>
    <div v-if="model.monthlyPhysics" id="physics-today" v-show="physicsPanel==='review'">
     <MonthlyPlan subject="physics" :context="model.monthlyPhysics"/>
    </div>
   </template>
   <nav v-if="model.animationHref && model.term==='upper'" class="catalog-tools" aria-label="英语学习工具">
    <Button tag="a" :href="model.animationHref" class="english-animation-button">动画记单词 →</Button>
    <Button class="english-animation-button" :aria-expanded="grammarOpen" aria-controls="grammar-lessons" @click="grammarOpen=!grammarOpen">
     语法闯关 <span class="chevron" aria-hidden="true"></span>
    </Button>
    <div v-show="grammarOpen" id="grammar-lessons">
     <a v-for="item in grammarLessons" :key="item.href" :href="item.href" :title="item.title">
      <strong>{{item.topic}}</strong>
      <span v-if="item.score" class="grammar-score" :class="{low:item.score.points<80}">
       {{item.score.points}} 分 <span aria-hidden="true">{{item.score.face}}</span>
      </span>
      <span v-else class="grammar-score empty" aria-label="暂无得分">—</span>
      <span class="duration">{{item.duration}} <span aria-hidden="true">→</span></span>
     </a>
    </div>
   </nav>
   <p v-if="model.notice" class="verification-note" role="note">ⓘ {{model.notice}}</p>
   <p v-if="model.wrongError" role="status">{{model.wrongError}}</p><section class="unit-section" :aria-label="model.subjectName+' '+model.termName+'目录'">
    <ol class="unit-list student-unit-list"><li v-for="unit in model.units" :key="unit.id" class="student-unit" :data-unit="unit.id">
     <div class="unit-row" :class="{'is-ready':unit.available}" :data-mastery-level="progressLevel(unit.mastery)"><span class="unit-number" aria-hidden="true">{{String(unit.number).padStart(2,'0')}}</span><div class="unit-copy"><div class="unit-title"><span v-if="model.subject!=='english'&&unit.wrongCount>0" class="wrong-dot" role="img" :aria-label="unit.wrongCount+'道错题待订正'" :title="unit.wrongCount+'道错题待订正'"></span><span v-if="model.subject==='english'&&unit.available&&unit.reviewDueCount>0" class="review-dot" role="img" :aria-label="unit.reviewDueCount+'个单词待复习'" :title="unit.reviewDueCount+'个单词待复习'"></span><h3><Cell tag="a" :href="unit.href" :title="unit.title" :aria-label="unit.label+' '+unit.title+'，'+(unit.state||'可学习')"/></h3><WeakPointMarker v-if="unit.needsReview" unit/></div><div v-if="unit.summaryHref" class="unit-actions"><Button v-if="['math','english'].includes(model.subject)" @click="rewardUnit=unit" aria-haspopup="dialog" class="unit-reward-trigger">奖励</Button><Button tag="a" :href="unit.summaryHref" class="unit-reward-trigger">单元总结</Button></div><div v-if="unit.available&&Number.isFinite(unit.mastery)&&unit.mastery>0" class="unit-progress student-mastery" :data-mastery-level="progressLevel(unit.mastery)" role="progressbar" :aria-label="unit.title+'掌握度'" :aria-valuenow="unit.mastery" aria-valuemin="0" aria-valuemax="100"><span>{{unit.mastery}}%</span><Progress :percentage="unit.mastery" :show-pivot="false" stroke-width="7" color="var(--mastery-color, var(--accent, #557b3c))" track-color="#dfe8d5"/></div><p v-if="unit.masteryError" class="student-record-error" role="status">{{unit.masteryError}}</p><p v-if="unit.reviewError" class="student-record-error" role="status">{{unit.reviewError}}</p></div><span v-if="!unit.available" class="unit-state">{{unit.state}}</span></div>
    </li></ol>
   </section>
   </template>
  </template>
  <template v-else-if="model.kind==='pending'">
   <nav class="student-pending-nav" aria-label="页面导航"><Button tag="a" :href="model.backHref" class="back-link" icon="arrow-left">{{model.subjectName}}目录</Button><Button tag="a" href="index.html" class="back-link">选择课程</Button></nav>
   <main class="pending-shell"><div class="pending-emblem" aria-hidden="true">{{model.subjectName==='英语'?'Aa':'∠'}}</div><h1>{{model.title}}</h1><Tag class="pending-state">{{model.state}}</Tag><p class="pending-description">{{model.description}}</p><section v-if="model.outline?.length" class="outline"><h2>本单元内容</h2><ol><li v-for="(topic,index) in model.outline" :key="index"><span>{{String(index+1).padStart(2,'0')}}</span>{{topic}}</li></ol></section><div class="student-pending-actions"><Button tag="a" :href="model.backHref" class="primary-link">返回{{model.subjectName}}目录</Button><Button v-if="model.graphHref" tag="a" :href="model.graphHref" class="back-link">图谱 · 诊断</Button></div></main>
  </template>
  <div v-else class="route-error"><h1>{{model.title}}</h1><p role="status">{{model.kind==='redirect'?'正在进入课堂…':model.description}}</p><Button tag="a" :href="model.href||model.backHref||'index.html'" class="primary-link">{{model.kind==='redirect'?'继续进入课堂':'返回选科'}}</Button></div>
 </section>
</template>
<style scoped>
.wrong-dot{display:inline-block;width:8px;height:8px;flex:none;border-radius:50%;background:#c43d3d;margin-right:8px}.unit-title{display:flex;align-items:center}
.review-dot{display:inline-block;width:8px;height:8px;flex:none;border-radius:50%;background:#c43d3d;margin-right:8px;animation:review-pulse 2s ease-in-out infinite}
@keyframes review-pulse{0%,100%{box-shadow:0 0 0 0 rgb(196 61 61 / 0)}50%{box-shadow:0 0 0 4px rgb(196 61 61 / .18)}}
@media(prefers-reduced-motion:reduce){.review-dot{animation:none}}
/* Title and summary share one row; the summary sits at the far right on every width. */
.unit-row .unit-copy>.unit-title,.unit-row .unit-title h3{margin:0}
.unit-title>.weak-point-marker{margin-inline:6px 0}
.unit-row .unit-copy{grid-template-columns:minmax(0,1fr) auto;column-gap:16px;align-items:center}.unit-row .unit-copy>.unit-title{grid-column:1;grid-row:1;min-width:0}.unit-row .unit-copy>.unit-actions{grid-column:2;grid-row:1;margin-top:0;justify-content:flex-end}.unit-row .unit-copy>.unit-progress{grid-row:2}

.student-catalog{font:inherit;color:inherit}.student-catalog :deep(.van-button){font:inherit;box-shadow:none;text-decoration:none;height:auto}.page-nav>.van-button,.student-pending-nav>.van-button{background:transparent;border:0;padding:0;color:var(--ui-muted);font-size:14px;min-height:44px}.term-switch>.van-button{border:0;background:transparent;height:auto;min-height:44px}.term-switch>.van-button[aria-current]{background:#fff;color:var(--ui-ink)}.resources-link.van-button{min-height:56px;border:1px solid var(--ui-line);border-radius:10px;color:var(--ui-accent);background:var(--ui-surface,#fff);font-size:14px;padding:12px 16px}.resources-link :deep(.van-button__text){display:flex;gap:14px}.english-animation-button.van-button{font-size:13px;padding:10px 17px;border:1px solid #839c72;border-radius:11px;background:#fffdf5;color:#45673f;min-height:44px}.student-unit .van-cell{background:transparent;padding:0;line-height:inherit;color:inherit;font:inherit;overflow:visible}.student-unit :deep(.van-cell__title){font:inherit}.student-unit .van-cell:after{display:none}.unit-reward-trigger.van-button{background:var(--ui-soft);color:var(--ui-accent);height:auto;box-shadow:none}.student-mastery{display:flex;align-items:center;gap:10px;font-size:12px;color:var(--ui-muted)}.student-mastery :deep(.van-progress){flex:1;background:var(--ui-line)}.student-record-error{grid-column:1/-1!important;color:#936632!important}.student-pending-nav{display:flex;justify-content:space-between;max-width:1160px;margin:auto;padding:20px 30px}.student-pending-actions{display:flex;align-items:center;justify-content:center;gap:18px;flex-wrap:wrap}.primary-link.van-button{background:var(--ui-accent);color:#fff;border:0}.pending-state{background:var(--ui-soft);color:var(--ui-muted)}
@media(max-width:600px){.resources-link.van-button{min-height:53px;padding:11px 12px;font-size:13px}.student-pending-nav{padding:16px 18px}}
.student-catalog .term-switch :deep(.van-button__text){font-size:15px;line-height:1.7;white-space:nowrap}.student-catalog .unit-actions .unit-reward-trigger{font:400 11px/normal "Segoe UI","Microsoft YaHei",system-ui,sans-serif;min-height:0;height:auto;padding:5px 9px;background:#ecf4e1}.student-catalog .resources-link{border-color:var(--ui-control);border-radius:8px;color:var(--ui-ink)}
@media(max-width:600px){.student-catalog .term-switch :deep(.van-button__text){font-size:14px}.student-catalog .unit-actions .unit-reward-trigger{min-height:44px;font-size:12px;padding:8px}}
.student-catalog .term-switch:has(>a:nth-child(3)){max-width:none}
@media(max-width:880px){
 .student-catalog .term-switch:has(>a:nth-child(3)){flex:1 0 100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
 .student-catalog .term-switch:has(>a:nth-child(3))>.van-button{min-width:0;padding-inline:2px;white-space:nowrap}
 .student-catalog .catalog-actions:has(.term-switch>a:nth-child(3)){display:flex;flex-wrap:wrap}
}
.student-catalog .student-mastery{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;font-size:13px;color:var(--mastery-color,var(--ui-muted));font-variant-numeric:tabular-nums}.student-catalog .student-mastery :deep(.van-progress){width:100%;min-width:0;border-radius:8px}.student-catalog .unit-row[data-mastery-level=none]{--mastery-color:#6b7562;--mastery-soft:#f0f2eb;--mastery-tint:#fbfcf9;background:var(--mastery-tint)}.student-catalog .unit-row[data-mastery-level=none] .unit-number{color:var(--mastery-color);background:var(--mastery-soft)}.student-catalog .unit-row[data-mastery-level] .unit-reward-trigger{color:var(--mastery-color);background:var(--mastery-soft)}
.student-catalog .unit-row .unit-actions .unit-reward-trigger{display:inline-flex;align-items:center;justify-content:center;background:transparent;border:0;box-shadow:none}
.student-catalog .unit-actions .unit-reward-trigger::before{background:transparent}
.student-catalog .unit-actions{flex-wrap:wrap;gap:4px;max-width:230px}@media(max-width:520px){.student-catalog .unit-actions{max-width:130px}}
.catalog-tools .van-button[aria-expanded=true]{background:var(--ui-soft);border-color:var(--ui-accent)}
.chevron{display:inline-block;width:7px;height:7px;margin:0 2px 3px 5px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}
[aria-expanded=true] .chevron{transform:translateY(3px) rotate(225deg)}
#grammar-lessons{flex:0 0 100%;max-width:100%;background:var(--ui-surface,#fff);border:1px solid var(--ui-line);border-radius:12px}
#grammar-lessons a{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 16px;min-height:52px;color:var(--ui-ink);font-size:14px;line-height:1.5}
#grammar-lessons a+a{border-top:1px solid var(--ui-line)}
#grammar-lessons strong{min-width:6em}
.grammar-score{display:inline-flex;align-items:center;gap:5px;color:var(--ui-accent);font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}
.grammar-score span{font-size:20px;line-height:1}
.grammar-score.low{color:#bd2424}
.grammar-score.empty{color:var(--ui-muted);font-weight:400}
#grammar-lessons .duration{margin-left:auto;white-space:nowrap;color:var(--ui-accent);font-variant-numeric:tabular-nums}
@media(max-width:360px){#grammar-lessons a{padding-inline:10px;gap:6px;flex-wrap:wrap}}
.catalog-tools :focus-visible{outline:2px solid var(--ui-accent);outline-offset:2px}
@media(hover:hover){#grammar-lessons a:hover{color:var(--ui-accent);background:var(--ui-soft)}}
</style>
