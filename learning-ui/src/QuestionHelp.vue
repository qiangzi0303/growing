<script setup>
import {computed,nextTick,onBeforeUnmount,ref,shallowRef,watch} from 'vue';
import {Button,Popup,showFailToast} from 'vant';
import {usePopupFocus} from './popup-focus.js';
import {courseMathHtml} from './course-math.js';
import {courseSolutionHtml} from './course-solution.js';
import QuestionMediaPlayer from './QuestionMediaPlayer.vue';
import {mediaBadge,questionMediaClient} from './question-media-client.js';
import {questionMediaAvailability} from './question-media-availability.js';
const props=defineProps({question:{type:Object,required:true},knowledge:{type:String,default:''},math:{type:Boolean,default:false},beforeOpen:Function,disabled:Boolean,reviewLayout:Boolean,incorrect:{type:Boolean,default:undefined},wrongCount:{type:Number,default:undefined},answerUnlockCount:{type:Number,default:0},answerUnlocked:{type:Boolean,default:undefined},unitId:{type:String,default:''},mediaContext:{type:String,default:'bank'},mediaScope:{type:String,default:''},mediaBankRevision:{type:String,default:''}});
const incorrect=computed(()=>props.incorrect??props.question.incorrect??false);
const wrongCount=computed(()=>Math.max(incorrect.value?1:0,Math.floor(Number(props.wrongCount??props.question.wrongCount)||0)));
const hintOnly=computed(()=>media.value?.physics?!media.value.physics.state.unlocked:props.answerUnlocked!==undefined?!props.answerUnlocked:props.answerUnlockCount>0?wrongCount.value<props.answerUnlockCount:incorrect.value&&wrongCount.value<3);
const sections=computed(()=>hintOnly.value?['knowledge']:props.reviewLayout?['knowledge','answer','explanation','source']:['source','knowledge','answer','explanation']);
const emit=defineEmits(['viewed']);
const opening=ref(false);let alive=true;
const media=shallowRef(null),mediaError=ref('');let mediaSequence=0,sessionTimer;
const availableModes=ref([]);
const badge=computed(()=>mediaBadge([...availableModes.value.map(mode=>({mode})),...(media.value?.resources||[])]));
async function loadMedia(force=false){
 const sequence=++mediaSequence;mediaError.value='';
 try{
  const modes=await questionMediaAvailability(props.question,{unitId:props.unitId});
  if(!alive||sequence!==mediaSequence)return;
  availableModes.value=modes;
  const record=await questionMediaClient.lookup(props.question,{unitId:props.unitId,bankRevision:props.mediaBankRevision},force);if(alive&&sequence===mediaSequence)media.value=record;
 }
 catch{if(alive&&sequence===mediaSequence){media.value=null;mediaError.value='讲解资源暂未读取。';}}
}
const mediaQuestionKey=computed(()=>{const q=props.question.mediaQuestion||props.question;return JSON.stringify([props.unitId,props.mediaBankRevision,q.id,q.prompt,q.text,q.type,q.options,q.answer,q.answers,q.explanation,q.explain,q.figure,q.diagram,q.topic,q.bankRevision,q.mediaRevision,q.mediaFigureHashes,q.knowledgePoints,q.figures,q.drawing,q.figureVersion,q.fillRule,q.explanationDiagram,q.sourcePhoto?.id,q.sourcePhoto?.revision,q.sourcePhoto?.figureVersion,props.question.sourcePhoto?.id]);});
const questionId=()=>props.question.id||props.question.qid||props.question.prompt;
onBeforeUnmount(()=>{alive=false;mediaSequence++;clearInterval(sessionTimer);});
async function show(){
 if(opening.value||props.disabled)return;
 const id=questionId();opening.value=true;
 try{
  if(await props.beforeOpen?.()===false)return;
  if(props.unitId.startsWith('physics-'))await loadMedia(true);
  await nextTick();
  if(!alive||id!==questionId())return;
  if(media.value?.context.active?.()===false){media.value=null;loadMedia(true);}
  emit('viewed');open.value=true;
 }catch(error){if(alive)showFailToast(error?.message||'本题核验未完成，请重试。');}
 finally{opening.value=false;}
}
const open=ref(false),trigger=ref(null),popupFocus=usePopupFocus();
function close(){open.value=false;nextTick(()=>trigger.value?.$el?.focus());}
const source=computed(()=>props.question.source||props.question.origin||props.question.sourcePhoto&&{title:props.question.sourcePhoto.paperTitle,questionNumber:props.question.sourcePhoto.number}||null);
const sourceKey=s=>[s?.documentId||s?.file||s?.url||s?.title||(typeof s==='string'?s:''),s?.questionNumber??s?.paragraph??''].join(':');
const otherSources=computed(()=>[...(props.question.sources||[]),...(props.question.sourceAliases||[])].filter((s,i,list)=>sourceKey(s)!==sourceKey(source.value)&&list.findIndex(x=>sourceKey(x)===sourceKey(s))===i));
const sourceLabelFor=s=>typeof s==='string'?s:[s?.title,s?.year,s?.page!=null?'第 '+s.page+' 页':'',s?.questionNumber!=null?(/\d/.test(String(s.questionNumber))?'第 '+s.questionNumber+' 题':s.questionNumber):''].filter(Boolean).join(' · ')||'未提供题目来源';
const sourceLabel=computed(()=>sourceLabelFor(source.value));
const sourceUrl=computed(()=>{try{const url=new URL(source.value?.url);return ['https:','http:'].includes(url.protocol)?url.href:null;}catch{return null;}});
const points=computed(()=>{const list=props.question.knowledgePoints?.map(point=>typeof point==='string'?(window.GrowingHandwriting?.knowledgeNodes?.[point]||point):point.title).filter(Boolean);return list?.length?list:[props.knowledge||'未提供考核知识点'];});
const answer=computed(()=>{
 const q=props.question;
 if(q.type==='multiple'&&Array.isArray(q.answer))return q.answer.map(i=>String.fromCharCode(65+i)+'. '+q.options[i]).join('；');
 if(q.type==='fill'&&Array.isArray(q.answers))return q.answers.map((forms,i)=>(i+1)+'. '+(Array.isArray(forms)?forms.join(' / '):forms)).join('；');
 if(Number.isInteger(q.answer)&&Array.isArray(q.options))return String.fromCharCode(65+q.answer)+'. '+q.options[q.answer];
 return String(q.answer??'').trim()?q.answer:'未提供答案';
});
const explanation=computed(()=>props.question.explanation||props.question.explain||'未提供解析');
const explanationParagraphs=computed(()=>String(explanation.value).split(/(?<=[。；])\s*|\n+/).map(text=>text.trim()).filter(Boolean));
const mathHtml=value=>courseMathHtml(String(value??''),window.GrowingMathFormat);
const solutionHtml=computed(()=>courseSolutionHtml(explanation.value,window.GrowingMathFormat));
watch(()=>props.question.id||props.question.qid||props.question.prompt,()=>{open.value=false;});
watch(mediaQuestionKey,()=>{media.value=null;availableModes.value=[];open.value=false;if(props.math)loadMedia();},{immediate:true});
watch(open,value=>{clearInterval(sessionTimer);if(value)sessionTimer=setInterval(()=>{if(media.value?.context.active?.()===false){media.value=null;open.value=false;mediaSequence++;}},500);});
</script>
<template>
 <Button ref="trigger" class="question-help-trigger" :class="{'has-media':badge}" type="default" :loading="opening" :disabled="disabled||opening" :aria-label="'查看题目来源、知识点与解析'+(badge?'，含'+badge+'强化讲解':'')" :aria-expanded="open" aria-haspopup="dialog" @click="show"><span class="question-help-symbol" aria-hidden="true">?</span><small v-if="badge" class="question-media-badge" aria-hidden="true">{{badge}}</small></Button>
 <Popup v-if="open" v-bind="popupFocus('question-help',close)" :show="open" @update:show="close" teleport="body" round class="question-help-dialog" :class="{'review-details':reviewLayout}" role="dialog" aria-modal="true" aria-label="题目详情">
  <header><h2>题目详情</h2><Button icon="cross" aria-label="关闭题目详情" @click="close"/></header>
  <template v-for="part in sections" :key="part">
   <section v-if="part==='source'" class="question-help-source"><h3>题目来源</h3><a v-if="sourceUrl" :href="sourceUrl" target="_blank" rel="noopener noreferrer">{{sourceLabel}}</a><p v-else>{{sourceLabel}}</p><p v-if="source?.section">{{source.section}}</p><p v-if="source?.note">{{source.note}}</p><p v-for="s in otherSources" :key="sourceKey(s)">{{sourceLabelFor(s)}}</p></section>
   <section v-else-if="part==='knowledge'" class="question-help-knowledge"><h3>考核知识点</h3><ul><li v-for="(point,index) in points" :key="index">{{point}}</li></ul><p v-if="incorrect||answerUnlockCount>0" class="question-help-wrong-count">已做错 {{wrongCount}} 次</p><p v-if="hintOnly&&badge" class="question-media-locked">本题有{{badge}}强化讲解，随答案解析一起解锁。</p></section>
   <section v-else-if="part==='answer'" class="question-help-answer"><h3>答案</h3><div v-if="math" class="question-help-copy" v-html="mathHtml(answer)"/><p v-else class="question-help-copy">{{answer}}</p></section>
   <section v-else class="question-help-explanation"><h3>解析</h3><div v-if="math" class="question-help-copy question-help-solution" v-html="solutionHtml"/><div v-else class="question-help-copy question-help-solution"><p v-for="(paragraph,i) in explanationParagraphs" :key="i" class="solution-paragraph">{{paragraph}}</p></div><div v-if="question.explanationDiagram" class="question-help-copy source-explanation-figure" v-html="question.explanationDiagram"/><QuestionMediaPlayer v-if="media?.resources.length" :record="media" :context="mediaContext" :scope="mediaScope"/></section>
  </template>
  <p v-if="mediaError" role="status" class="question-media-status">{{mediaError}} <Button size="small" @click="loadMedia(true)">重试</Button></p>
 </Popup>
</template>
<style scoped>
.source-explanation-figure{overflow-x:auto}.source-explanation-figure :deep(img){max-width:100%;height:auto}
.question-help-solution{line-height:1.95;white-space:normal}
.question-help-solution :deep(.solution-part){margin-top:20px}
.question-help-solution :deep(.solution-part:first-child){margin-top:12px}
.question-help-solution :deep(.solution-part-label){font-weight:700;margin-bottom:8px}
.question-help-solution :deep(.solution-paragraph){margin:0 0 12px;white-space:pre-wrap}
.question-help-solution :deep(.solution-paragraph:last-child){margin-bottom:0}
.question-help-solution :deep(.solution-equation){display:flex;align-items:baseline;gap:3px;max-width:100%;overflow-x:auto;padding:6px 0;margin:6px 0;white-space:normal}
.question-help-solution :deep(.solution-equation .math-display){flex:none}
.question-help-solution :deep(.solution-equation .katex-display){margin:0;text-align:left;overflow:visible;padding:3px 0}
.question-help-solution :deep(.math-inline){display:inline;overflow:visible;vertical-align:baseline}
.question-help-dialog .question-help-wrong-count{margin-top:12px;color:#b42318;font-size:14px;font-weight:600}

.question-help-trigger.van-button{flex:none;margin-left:auto;align-self:flex-start;width:44px;min-width:44px;height:44px;min-height:44px;padding:0;border-color:transparent;background:transparent;color:var(--ui-muted,#52675b)}.question-help-trigger .question-help-symbol{display:grid;place-items:center;width:23px;height:23px;border:1.5px solid currentColor;border-radius:50%;font-size:16px;font-weight:600;line-height:1}.question-help-trigger:focus-visible{outline:2px solid var(--ui-accent,#22634b);outline-offset:2px}
.question-help-trigger.has-media{width:auto;min-width:60px;padding:0 5px}.question-help-trigger.has-media :deep(.van-button__text){display:flex;flex-direction:column;align-items:center;gap:3px}.question-media-badge{display:block;color:#245a91;font-size:11px;font-weight:600;line-height:1.15;white-space:nowrap}.question-media-locked,.question-media-status{margin-top:12px!important;font-size:13px;line-height:1.6;color:#52675b}
.question-help-dialog{box-sizing:border-box;width:min(92vw,640px);max-height:85dvh;padding:20px 24px;overflow:auto;background:var(--ui-surface,#fff);color:var(--ui-ink,#263c32)}.question-help-dialog header{display:flex;justify-content:space-between;align-items:center;gap:12px}.question-help-dialog header h2{font-size:20px;margin:0}.question-help-dialog header .van-button{width:44px;min-height:44px;padding:0;flex:none}.question-help-dialog section{padding:14px 0;border-top:1px solid var(--ui-line,#dde5df);margin-top:12px}.question-help-dialog h3{margin:0 0 8px;font-size:15px}.question-help-dialog p,.question-help-dialog ul{margin:0}.question-help-dialog ul{padding-left:20px}.question-help-dialog a{color:var(--ui-accent,#22634b);overflow-wrap:anywhere}.question-help-copy{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.8;font-size:15px}.question-help-dialog :deep(.katex-display){max-width:100%;overflow-x:auto}@media(max-width:600px){.question-help-dialog{padding:16px}}
</style>
<style scoped>

.review-details .question-help-knowledge{color:#245a91}.review-details .question-help-knowledge li{font-weight:700}.review-details .question-help-answer{color:#22634b}.review-details .question-help-explanation{color:#8a4b24}.review-details .question-help-source,.review-details .question-help-source h3,.review-details .question-help-source a{font-size:12px;line-height:1.7;color:#66736c}.review-details .question-help-source h3{font-weight:500;margin-bottom:4px}
</style>
