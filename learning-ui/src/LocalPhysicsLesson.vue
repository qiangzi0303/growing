<script setup>
import {ref,shallowRef,onBeforeUnmount} from 'vue';
import {Button,Radio,RadioGroup} from 'vant';
const props=defineProps({lesson:{type:Object,required:true},controller:{type:Object,required:true}});
defineEmits(['recall']);
const playing=ref(''),pair=props.lesson.pair;
const practice=pair&&props.controller.pairedPractice(pair.id,pair.signature);
const snapshot=shallowRef(practice?.snapshot());
const update=practice?.subscribe(s=>snapshot.value=s);
onBeforeUnmount(()=>{update?.();practice?.destroy();});
function toggle(value){playing.value=playing.value===value?'':value;}
</script>

<template>
 <section class="local-physics" aria-label="本课视频与练习">
  <Button type="primary" :aria-expanded="playing==='concept'" @click="toggle('concept')">{{playing==='concept'?'收起讲解':'视频讲练'}}</Button>
  <iframe v-if="playing==='concept'" title="知识点讲解与片尾练习" :src="lesson.concept" allow="microphone; fullscreen" allowfullscreen/>
  <template v-if="snapshot">
   <div v-for="q of snapshot.questions" :key="q.id" class="paired">
    <h3>配套练习</h3>
    <p>{{q.prompt}}</p>
    <div v-if="q.diagram" v-html="q.diagram"/>
    <RadioGroup :model-value="q.choice" :disabled="snapshot.busy" aria-label="配套题选项" @update:model-value="v=>practice.actions.answer(q.id,v)">
     <Radio v-for="(option,i) in q.options" :key="i" :name="i">{{'ABCD'[i]}}. {{option}}</Radio>
    </RadioGroup>
    <div class="pair-actions">
     <Button :disabled="!Number.isInteger(q.choice)||snapshot.busy||!!q.result" @click="practice.actions.submit(q.id)">提交本题</Button>
     <span v-if="q.result&&!q.result.unanswered" role="status" :class="q.result.passed?'right':'wrong'">{{q.result.passed?'答对了':'再想想'}}</span>
     <Button v-if="q.answerUnlocked" type="primary" :aria-expanded="playing==='solution'" @click="toggle('solution')">{{playing==='solution'?'收起精讲':'观看精讲'}}</Button>
    </div>
    <p v-if="snapshot.message&&!q.result" role="status">{{snapshot.message}}</p>
    <template v-if="q.answerUnlocked&&playing==='solution'">
     <iframe title="配套题精讲" :src="pair.solution" allowfullscreen/>
     <Button @click="$emit('recall')">去复述</Button>
    </template>
   </div>
  </template>
 </section>
</template>

<style scoped>
.local-physics{margin-block:12px 20px;line-height:1.7}
.local-physics iframe{display:block;border:0;border-radius:14px;width:100%;aspect-ratio:16/10;min-height:320px;margin-block:12px;background:#0b1f36}
.paired{margin-top:16px;border-top:1px solid var(--ui-line);overflow-wrap:anywhere}
.paired p{white-space:pre-line}
.paired :deep(img){max-width:100%;height:auto}
.paired :deep(.van-radio){min-height:44px;padding:4px 0}
.paired :deep(.van-radio__label){line-height:1.6}
.pair-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:10px}
.right{color:var(--judgment-correct)}.wrong{color:var(--judgment-incorrect)}
</style>
