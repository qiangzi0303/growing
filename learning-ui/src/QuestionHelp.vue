<script setup>
import {computed,nextTick,ref,watch} from 'vue';
import {Button,Popup} from 'vant';
import {usePopupFocus} from './popup-focus.js';
import {courseMathHtml} from './course-math.js';
const props=defineProps({question:{type:Object,required:true},knowledge:{type:String,default:''},math:{type:Boolean,default:false},beforeOpen:Function});
const emit=defineEmits(['viewed']);
function show(){if(props.beforeOpen?.()===false)return;emit('viewed');open.value=true;}
const open=ref(false),trigger=ref(null),popupFocus=usePopupFocus();
function close(){open.value=false;nextTick(()=>trigger.value?.$el?.focus());}
const source=computed(()=>props.question.source||props.question.origin||props.question.sourcePhoto&&{title:props.question.sourcePhoto.paperTitle,questionNumber:props.question.sourcePhoto.number}||null);
const otherSources=computed(()=>(props.question.sources||[]).filter(s=>s.file!==source.value?.file||s.paragraph!==source.value?.paragraph));
const sourceLabel=computed(()=>typeof source.value==='string'?source.value:[source.value?.title,source.value?.year,source.value?.page!=null?'第 '+source.value.page+' 页':'',source.value?.questionNumber!=null?'第 '+source.value.questionNumber+' 题':''].filter(Boolean).join(' · ')||'未提供题目来源');
const sourceUrl=computed(()=>{try{const url=new URL(source.value?.url);return ['https:','http:'].includes(url.protocol)?url.href:null;}catch{return null;}});
const points=computed(()=>{const list=props.question.knowledgePoints?.map(point=>typeof point==='string'?(window.GrowingHandwriting?.knowledgeNodes?.[point]||point):point.title).filter(Boolean);return list?.length?list:[props.knowledge||'未提供考核知识点'];});
const answer=computed(()=>{
 const q=props.question;
 if(q.type==='fill'&&Array.isArray(q.answers))return q.answers.map((forms,i)=>(i+1)+'. '+(Array.isArray(forms)?forms.join(' / '):forms)).join('；');
 if(Number.isInteger(q.answer)&&Array.isArray(q.options))return String.fromCharCode(65+q.answer)+'. '+q.options[q.answer];
 return String(q.answer??'').trim()?q.answer:'未提供答案';
});
const explanation=computed(()=>props.question.explanation||props.question.explain||'未提供解析');
const mathHtml=value=>courseMathHtml(String(value??''),window.GrowingMathFormat);
watch(()=>props.question.id||props.question.qid||props.question.prompt,()=>{open.value=false;});
</script>
<template>
 <Button ref="trigger" class="question-help-trigger" type="default" aria-label="查看题目来源、知识点与解析" :aria-expanded="open" aria-haspopup="dialog" @click="show"><span aria-hidden="true">?</span></Button>
 <Popup v-if="open" v-bind="popupFocus('question-help',close)" :show="open" @update:show="close" teleport="body" round class="question-help-dialog" role="dialog" aria-modal="true" aria-label="题目详情">
  <header><h2>题目详情</h2><Button icon="cross" aria-label="关闭题目详情" @click="close"/></header>
  <section><h3>题目来源</h3><a v-if="sourceUrl" :href="sourceUrl" target="_blank" rel="noopener noreferrer">{{sourceLabel}}</a><p v-else>{{sourceLabel}}</p><p v-if="source?.section">{{source.section}}</p><p v-if="source?.note">{{source.note}}</p><p v-for="s in otherSources" :key="s.file+':'+s.paragraph">{{s.title}} · 第 {{s.questionNumber}} 题</p></section>
  <section><h3>考核知识点</h3><ul><li v-for="(point,index) in points" :key="index">{{point}}</li></ul></section>
  <section><h3>答案</h3><div v-if="math" class="question-help-copy" v-html="mathHtml(answer)"/><p v-else class="question-help-copy">{{answer}}</p></section>
  <section><h3>解析</h3><div v-if="math" class="question-help-copy" v-html="mathHtml(explanation)"/><p v-else class="question-help-copy">{{explanation}}</p></section>
 </Popup>
</template>
<style scoped>
.question-help-trigger.van-button{flex:none;margin-left:auto;align-self:flex-start;width:44px;min-width:44px;height:44px;min-height:44px;padding:0;border-color:transparent;background:transparent;color:var(--ui-muted,#52675b)}.question-help-trigger span{display:grid;place-items:center;width:23px;height:23px;border:1.5px solid currentColor;border-radius:50%;font-size:16px;font-weight:600;line-height:1}.question-help-trigger:focus-visible{outline:2px solid var(--ui-accent,#22634b);outline-offset:2px}
.question-help-dialog{box-sizing:border-box;width:min(92vw,640px);max-height:85dvh;padding:20px 24px;overflow:auto;background:var(--ui-surface,#fff);color:var(--ui-ink,#263c32)}.question-help-dialog header{display:flex;justify-content:space-between;align-items:center;gap:12px}.question-help-dialog header h2{font-size:20px;margin:0}.question-help-dialog header .van-button{width:44px;min-height:44px;padding:0;flex:none}.question-help-dialog section{padding:14px 0;border-top:1px solid var(--ui-line,#dde5df);margin-top:12px}.question-help-dialog h3{margin:0 0 8px;font-size:15px}.question-help-dialog p,.question-help-dialog ul{margin:0}.question-help-dialog ul{padding-left:20px}.question-help-dialog a{color:var(--ui-accent,#22634b);overflow-wrap:anywhere}.question-help-copy{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.8;font-size:15px}.question-help-dialog :deep(.katex-display){max-width:100%;overflow-x:auto}@media(max-width:600px){.question-help-dialog{padding:16px}}
</style>
