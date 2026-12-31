<script setup>
import {computed,nextTick,onMounted,onBeforeUnmount,ref,shallowRef,watch} from 'vue';
import {Button,Field,Radio,RadioGroup,Checkbox,CheckboxGroup,Uploader,showImagePreview} from 'vant';
import QuestionHelp from './QuestionHelp.vue';
import InlineBlankPrompt from './InlineBlankPrompt.vue';
import {hasPrintedBlanks} from './inline-blanks.js';
import {courseMathHtml} from './course-math.js';
import './practice-feedback.css';
import './math-choice-layout.css';
const props=defineProps({controller:{type:Object,required:true},contextKey:String,bankTitle:String,reviewDetails:Boolean,handwritingEnabled:Boolean}),a=props.controller.actions,m=shallowRef(props.controller.snapshot());
const showAll=ref(false);
const mathExperience=computed(()=>['math','physics'].includes(m.value.subject));
const englishExperience=computed(()=>m.value.subject==='english');
const detailsLayout=computed(()=>props.reviewDetails||englishExperience.value);
const individualReview=computed(()=>mathExperience.value&&m.value.view!=='application');
watch(()=>props.contextKey,()=>{showAll.value=false;m.value=props.controller.snapshot();});
const draftFeedback=q=>{
 if(m.value.subject!=='math')return q.feedback;
 const r=q.result;
 return r&&!r.unanswered&&!r.needsReview&&!(r.type==='solution'&&r.score===null)&&typeof r.passed==='boolean'?(r.passed?'correct':'incorrect'):undefined;
};
const displayed=computed(()=>m.value.questions.map((q,i)=>({...q,number:q.paperNumber??i+1,answerFeedback:draftFeedback(q)})).filter(q=>showAll.value||!m.value.targetIds?.length||m.value.targetIds.includes(q.id)));
onMounted(async()=>{await nextTick();const id=decodeURIComponent(location.hash.slice(1));if(m.value.questions.some(q=>'question-'+q.id===id))document.getElementById(id)?.scrollIntoView({block:'start'});});
const unsubscribe=props.controller.subscribe(s=>m.value=s);
onBeforeUnmount(unsubscribe);
const html=s=>courseMathHtml(s,window.GrowingMathFormat);
const title=()=>m.value.resourceTitle||({application:'应用练习',bank:props.bankTitle||'真题题库',wrong:'错题库'}[m.value.view]);
const verdict=r=>r?.unanswered?'未作答':r?.needsReview||r?.type==='solution'&&r?.score===null?'待复核':r?.passed?'答对':'答错';
const groupedFill=q=>q.type==='solution'&&q.originalType==='fill';
const mixedFill=q=>q.type==='solution'&&!groupedFill(q)&&hasPrintedBlanks(q.prompt);
</script>
<template>
 <section class="source-practice" :class="{'math-choice-layout':mathExperience,'review-question-feedback':individualReview||englishExperience}" aria-label="原资料练习">
  <div v-if="m.view!=='application'" class="source-filters">
   <label>知识点<select :value="m.filterTopic" :disabled="m.busy" @change="a.filter($event.target.value,m.filterLevel)"><option value="">全部</option><option v-for="n in m.nodes" :key="n.id" :value="n.id">{{n.title}}</option></select></label>
   <label>难度<select :value="m.filterLevel" :disabled="m.busy" @change="a.filter(m.filterTopic,$event.target.value)"><option value="">全部</option><option value="basic">基础</option><option value="improved">提高</option><option value="advanced">拔尖</option></select></label>
  </div>
  <h2 v-if="!reviewDetails||m.view!=='application'">{{m.mode==='review'?'本轮复习':m.targetIds?.length&&!showAll?'本轮练习':title()}} · {{displayed.length}} 题</h2>
  <Button v-if="m.targetIds?.length" @click="showAll=!showAll">{{showAll?'只看本轮题目':'查看本知识点全部练习'}}</Button>
  <p v-if="!m.enabled" role="status">开始本轮番茄计时后作答。</p>
  <p v-if="!m.total">{{m.view==='wrong'?'暂时没有未掌握的错题。':'当前筛选没有题目。'}}</p>
  <article v-for="(q,i) in displayed" :key="q.id" :id="'question-'+q.id" class="source-question" :class="{'inline-feedback':detailsLayout}" :data-question-id="q.id" :data-level="q.level" :data-feedback="q.feedback">
   <p v-if="q.answerFeedback&&q.type!=='fill'&&(!detailsLayout||['solution','multiple'].includes(q.type))" class="practice-feedback-mark" role="status" :data-judgment="q.answerFeedback"><span aria-hidden="true">{{q.answerFeedback==='correct'?'✓':'✕'}}</span> {{q.answerFeedback==='correct'?'答对':'答错'}}</p>
   <div class="source-heading"><QuestionHelp v-if="!reviewDetails||m.view!=='application'||q.result&&!q.result.unanswered&&!m.busy" :question="q" :unit-id="m.unitId" :media-bank-revision="m.bankRevision" :media-context="m.view==='application'?'application':'bank'" :media-scope="m.scope" :knowledge="m.nodes.find(n=>n.id===q.topic)?.title" :incorrect="q.incorrect" :wrong-count="q.wrongCount" :answer-unlocked="q.answerUnlocked" :answer-unlock-count="mathExperience?(individualReview?3:2):0" :disabled="m.busy||!m.enabled" :before-open="()=>a.help(q.id)" :review-layout="detailsLayout" :math="!englishExperience"/><h3><span>{{q.number}}. </span><InlineBlankPrompt v-if="q.type==='fill'||groupedFill(q)||mixedFill(q)" :prompt="q.prompt" :only-printed="mixedFill(q)" :model-value="mixedFill(q)?q.blankText:groupedFill(q)?q.answerText:q.text" :maxlength="q.type==='solution'?6000:300" :disabled="m.busy||!m.enabled" :label="'第 '+q.number+' 题答案'" @update:model-value="value=>a.answer(q.id,value)"/><span v-else v-html="html(q.prompt)"/><span v-if="q.type==='fill'&&q.answerFeedback" class="practice-feedback-mark inline-feedback-mark" role="status" :data-judgment="q.answerFeedback"><span aria-hidden="true">{{q.answerFeedback==='correct'?'✓':'✕'}}</span> {{q.answerFeedback==='correct'?'答对':'答错'}}</span></h3></div>
   <p v-if="q.originalType" class="source-question-type">{{q.originalType==='fill'&&q.originalGroup?'填空题（整组作答）':({choice:'单选题',multiple:'多选题（全部选对得分）',fill:'填空题',solution:'解答题',experiment:'实验探究题',drawing:'作图题',writing:'作文','reading-answer':'阅读表达',translation:'翻译题'})[q.originalType]||q.originalType}}</p>
   <div v-if="q.diagram" class="source-figure" v-html="q.diagram"/>
   <CheckboxGroup v-if="q.type==='multiple'" :model-value="Array.isArray(q.choice)?q.choice:[]" :disabled="m.busy||!m.enabled" :aria-label="'第 '+q.number+' 题多选答案'" @update:model-value="value=>a.answer(q.id,value)"><Checkbox v-for="(o,j) in q.options" :key="j" :name="j"><span class="choice-answer"><b>{{String.fromCharCode(65+j)}}.</b> <span v-html="html(o)"/></span></Checkbox></CheckboxGroup>
   <RadioGroup v-else-if="q.type==='choice'" :model-value="q.choice" :disabled="m.busy||!m.enabled" :aria-label="'第 '+q.number+' 题答案'" @update:model-value="value=>a.answer(q.id,mathExperience&&q.choice===value?null:value)"><Radio v-for="(o,j) in q.options" :key="j" :name="j"><span class="choice-answer"><b>{{String.fromCharCode(65+j)}}.</b> <span v-html="html(o)"/></span><span v-if="detailsLayout&&q.answerFeedback&&q.choice===j" class="practice-feedback-mark inline-feedback-mark" role="status" :data-judgment="q.answerFeedback"><span aria-hidden="true">{{q.answerFeedback==='correct'?'✓':'✕'}}</span> {{q.answerFeedback==='correct'?'答对':'答错'}}</span></Radio></RadioGroup>
   <template v-else-if="q.type!=='fill'">
    <p v-if="m.subject==='english'&&q.answerText&&!groupedFill(q)" class="source-typed-preview" aria-label="我的文字答案">{{q.answerText}}</p>
    <div class="source-actions"><Uploader v-if="m.subject!=='english'" :disabled="m.busy||!m.enabled" accept="image/jpeg,image/png,image/webp" capture="environment" result-type="file" :after-read="file=>a.upload(q.id,file.file)"><Button :disabled="m.busy||!m.enabled">拍照 / 上传答案</Button></Uploader><Button v-if="m.subject==='english'||handwritingEnabled||!reviewDetails" :disabled="m.busy||!m.enabled||q.unsaved" @click="a.handwriting(q.id)">{{m.subject==='english'?'键盘作答':handwritingEnabled?'手写答案':'手写解答'}}</Button><Button v-if="q.unsaved" :disabled="m.busy" @click="a.upload(q.id)">重试保存</Button></div>
    <div class="source-photos"><button v-for="(image,j) in q.photos" :key="j" aria-label="查看我的作答原稿" @click="showImagePreview({images:q.photos,startPosition:j})"><img :src="image" alt="我的作答原稿"/></button></div>
   </template>
   <p v-if="q.result&&(q.result.unanswered||q.result.needsReview||q.result.type==='solution'&&q.result.score===null)" class="source-verdict" role="status">{{verdict(q.result)}}</p><p v-if="q.result?.assisted" class="source-verdict">辅助完成</p>
  </article>
  <div v-if="m.total" class="source-submit"><div class="source-submit-summary"><p>已作答 {{m.completed}} / {{m.total}} 题</p><p v-if="m.submitted" class="source-score" :class="{'score-low':m.score<7,'score-high':m.score>7}">{{individualReview?'已答对':'本轮得分'}} {{m.score}} / {{m.total}}</p></div><Button v-if="!individualReview" type="primary" :loading="m.busy" :disabled="!m.enabled||m.busy||!m.completed" @click="a.submit">提交已作答题目</Button><Button v-if="m.busy" @click="a.cancel">{{individualReview?'取消批改':'取消提交'}}</Button></div>
  <p v-if="m.message" role="status">{{m.message}}</p>
 </section>
</template>
<style scoped>
.inline-feedback :deep(.van-radio__label){min-width:0}
.review-question-feedback .source-question[data-feedback=correct]{--question-result-ink:var(--judgment-correct);background:#effaf2;color:var(--question-result-ink);border-radius:8px}
.review-question-feedback .source-question[data-feedback=incorrect]{--question-result-ink:var(--judgment-incorrect);background:#fff1f0;color:var(--question-result-ink)}
.review-question-feedback .source-question[data-feedback] :is(.source-heading h3,.source-question-type,.source-figure,.source-verdict,input.fill-answer-line){color:var(--question-result-ink)}
.review-question-feedback .source-question[data-feedback] :deep(.van-radio__label),.review-question-feedback .source-question[data-feedback] :deep(.van-checkbox__label),.review-question-feedback .source-question[data-feedback] :deep(.question-help-trigger.van-button){color:var(--question-result-ink)}
.source-typed-preview{white-space:pre-wrap;overflow-wrap:anywhere;font-size:16px;line-height:1.9;margin:0 0 16px}
.source-question-type{color:#66736c;font-size:13px}.source-figure{overflow-x:auto}.source-question :deep(.van-checkbox){padding:12px;margin:8px 0;border:1px solid #dde5df;border-radius:8px;min-height:44px}.source-question :deep(.van-checkbox__label){min-width:0;overflow-wrap:anywhere;line-height:1.8}

.source-tabs,.source-actions,.source-filters{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:18px}.source-tabs [aria-pressed=true]{background:#edf4ef;border-color:#22634b;color:#22634b}.source-filters label{display:flex;align-items:center;gap:8px;font-size:14px}.source-filters select{max-width:100%;min-height:44px;border:1px solid #dde5df;border-radius:6px;background:white;padding:6px}.source-question{padding:24px 0;border-top:1px solid #dde5df}.source-heading{display:flex;align-items:flex-start;gap:8px}.source-heading h3{flex:1;min-width:0;font-size:17px;font-weight:500;line-height:1.85;white-space:pre-wrap;margin:0 0 16px;overflow-wrap:anywhere}.source-heading :deep(.question-help-trigger){margin-top:-6px}.source-question :deep(.katex-display){max-width:100%;overflow-x:auto;overflow-y:hidden;padding:4px 0}.source-question :deep(.van-radio){padding:12px;margin:8px 0;border:1px solid #dde5df;border-radius:8px;min-height:44px;align-items:flex-start}.source-question :deep(.van-radio__label){min-width:0;overflow-wrap:anywhere;line-height:1.8}.source-question :deep(.van-radio__icon){margin-top:4px}.source-question :deep(.van-radio[aria-checked=true]){border-color:#22634b;background:#f1f6ed}.source-figure{margin:16px 0;max-width:100%;color:#253b33}.source-figure :deep(figure){margin:0}.source-figure :deep(svg){display:block;max-width:440px;width:100%;height:auto}.source-figure :deep(.source-figure-pair){display:flex;flex-wrap:wrap;gap:12px}.source-figure :deep(.source-figure-pair svg){flex:1 1 230px;min-width:0}.source-verdict{font-weight:600}.source-submit{border-top:1px solid #dde5df;padding-top:18px}.source-photos{display:flex;gap:8px}.source-photos button{background:white;border:1px solid #dde5df;border-radius:6px;padding:4px}.source-photos img{max-width:120px;max-height:160px;object-fit:contain}.answer-preview{padding:10px 16px;color:#42594b;overflow-wrap:anywhere}@media(max-width:420px){.source-filters{display:block}.source-filters label{margin-bottom:8px}.source-filters select{min-width:0;flex:1}.source-heading h3{font-size:16px}}
</style>
<style scoped>
.source-figure :deep(img){display:block;max-width:100%;height:auto;margin:8px auto}
.source-question :deep(.math-inline){display:inline-block;max-width:100%;overflow-x:auto;overflow-y:hidden;vertical-align:middle;padding:2px 3px}
.source-practice .source-question input.fill-answer-line[type=text]{display:block;box-sizing:border-box;width:min(100%,420px);min-height:44px;padding:8px 6px 4px;border:0;border-bottom:1px solid #66796d;border-radius:0;background:transparent;color:inherit;font:inherit;font-size:17px;line-height:1.8;box-shadow:none}
.source-practice .source-question input.fill-answer-line[type=text]:focus{outline:none;border-bottom-color:#245a91;box-shadow:0 1px 0 #245a91}
.source-practice .source-question input.fill-answer-line[type=text]:disabled{opacity:.55;cursor:not-allowed}
</style>
<style scoped>

.source-submit-summary{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:16px;font-size:14px;line-height:1.5}.source-submit-summary p{margin:0;white-space:nowrap}.source-score{font-weight:600}.source-score.score-low{color:var(--judgment-incorrect)}.source-score.score-high{color:var(--judgment-correct)}
.source-heading{display:flow-root}.source-heading :deep(.question-help-trigger){float:right;margin:0 0 8px 8px}.source-heading h3{margin-top:0}.source-heading :deep(.katex-display){clear:both}
.fill-answer-row{display:flex;align-items:center;gap:12px;max-width:510px}.fill-answer-row .fill-answer-line{flex:1;min-width:0}.inline-feedback-mark{display:inline-flex;align-items:center;flex:none;gap:5px;margin:0;white-space:nowrap;font-size:14px;font-weight:700;line-height:1.5}.inline-feedback-mark>span{font-size:22px}.source-question[data-feedback=correct] .inline-feedback-mark{color:var(--judgment-correct)}.source-question[data-feedback=incorrect] .inline-feedback-mark{color:var(--judgment-incorrect)}.inline-feedback :deep(.van-radio__label){display:flex;align-items:center;gap:12px;flex:1}.inline-feedback .choice-answer{flex:1;min-width:0}.inline-feedback :deep(.van-radio){align-items:center}.inline-feedback :deep(.van-radio__icon){margin-top:0}
</style>
