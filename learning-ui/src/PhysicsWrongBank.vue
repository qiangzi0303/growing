<script setup>
import {computed,ref} from 'vue';
import {Button} from 'vant';
import QuestionHelp from './QuestionHelp.vue';
import {courseMathHtml} from './course-math.js';
const props=defineProps({items:{type:Array,default:()=>[]},photoHref:String,unitId:String,actions:{type:Object,required:true}});
const topic=ref('');
const nodes=computed(()=>[...new Map(props.items.map(q=>[q.nodeId,q.nodeTitle])).entries()]);
const rows=computed(()=>props.items.filter(q=>!topic.value||q.nodeId===topic.value));
const html=value=>courseMathHtml(value,window.GrowingMathFormat);
const help=q=>props.actions.wrongHelp?props.actions.wrongHelp(q):false;
</script>
<template>
 <section class="physics-wrong-bank" aria-label="本单元错题库">
  <header><h2>错题库 · {{items.length}}</h2><Button v-if="photoHref" tag="a" :href="photoHref">拍照错题</Button></header>
  <label v-if="nodes.length" class="wrong-filter">知识点<select v-model="topic"><option value="">全部</option><option v-for="[id,title] in nodes" :key="id" :value="id">{{title}}</option></select></label>
  <p v-if="!rows.length" role="status">{{items.length?'当前知识点没有待订正的错题。':'本单元暂无有效提交的应用错题。'}}</p>
  <article v-for="(q,i) in rows" :key="q.id+':'+(q.sourceKey||'')" class="wrong-question" :data-question-id="q.id">
   <p class="wrong-topic">{{q.nodeTitle}}</p>
   <div class="wrong-heading"><QuestionHelp :unit-id="unitId" :question="q" :knowledge="q.nodeTitle" incorrect :wrong-count="q.wrongCount" :before-open="()=>help(q)" math review-layout/><h3><span>{{i+1}}. </span><span v-html="html(q.prompt)"/></h3></div>
   <div v-if="q.diagram" class="wrong-figure" v-html="q.diagram"/>
   <ol v-if="q.type==='choice'" class="wrong-options" type="A"><li v-for="(option,j) in q.options" :key="j" :class="{'selected-wrong':q.result.choice===j}"><span v-html="html(option)"/><span v-if="q.result.choice===j" class="wrong-mark">上次答错</span></li></ol>
   <Button @click="actions.wrongQuestion(q)">{{q.sourceKey?'回原题订正':'重新作答'}}</Button>
  </article>
 </section>
</template>
<style scoped>
.physics-wrong-bank header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:18px}.physics-wrong-bank h2{margin:0;font-size:22px}.wrong-filter{display:flex;align-items:center;gap:12px;margin-bottom:20px;font-size:14px}.wrong-filter select{min-width:0;max-width:100%;min-height:44px;padding:8px;border:1px solid #d9e2dc;border-radius:6px;background:#fff}.wrong-question{padding:20px;margin:16px 0;background:#fff3f1;border:1px solid #f0d3cf;border-radius:8px}.wrong-topic{margin:0 0 10px;color:#66736c;font-size:13px}.wrong-heading{display:flow-root}.wrong-heading :deep(.question-help-trigger){float:right;margin-left:8px}.wrong-heading h3{margin:0;font-size:17px;font-weight:500;line-height:1.85;white-space:pre-wrap;overflow-wrap:anywhere}.wrong-options{padding-left:25px;line-height:1.8}.wrong-options li{padding:8px 0}.selected-wrong{color:#b42318}.wrong-mark{display:inline-block;margin-left:12px;white-space:nowrap;font-size:13px;font-weight:700}.wrong-question :deep(.katex-display){max-width:100%;overflow:auto}.wrong-question :deep(svg),.wrong-question :deep(img){max-width:100%;height:auto}@media(max-width:420px){.wrong-question{padding:14px}.wrong-heading h3{font-size:16px}.wrong-filter select{flex:1}}
</style>
