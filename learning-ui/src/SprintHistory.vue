<script setup>
import SprintMotionGraph from './SprintMotionGraph.vue';
defineProps({task:Object,record:Object});
</script>

<template>
 <section class="history">
  <h4>{{task.items?'作答记录':'完成记录'}}</h4>
  <template v-if="!record.history?.length">
   <p>{{record.at}} 已完成{{task.items?'，当时未保留逐题答案。':''}}</p>
   <p v-for="item in task.items" :key="item[0]">{{item[0]}}</p>
  </template>
  <details v-for="(attempt,index) in record.history?.slice().reverse()" :key="record.history.length-index" :open="index===0">
   <summary>{{attempt.date}} · {{attempt.retry?'独立复测':index===record.history.length-1?'首次作答':'重新作答'}}{{attempt.weak?' · 需复测':''}}</summary>
   <p v-if="!attempt.rows.length">{{attempt.notes?.[0]|| (attempt.weak?'已订正，需复测':'已完成')}}</p>
   <div v-for="(row,i) in attempt.rows" :key="i" class="entry">
    <div>{{row.prompt}}</div>
    <div v-for="(option,j) in row.options" :key="j">{{'ABCD'[j]}}. {{option}}</div>
    <SprintMotionGraph v-if="task.itemGraphs" :graph="task.itemGraphs[i]"/>
    <div class="response">你的答案　<b>{{row.answer}}</b>
     <strong v-if="row.correct!=null" :data-judgment="row.correct?'correct':'incorrect'">{{row.correct?'正确':'错误'}}</strong>
    </div>
    <div v-if="!row.correct">{{row.correct===null?'参考答案':'正确答案'}}　{{row.expected}}</div>
    <div v-if="row.reason" class="reason">{{row.reason}}</div>
   </div>
   <p v-if="attempt.selfCheck!=null" :data-judgment="attempt.selfCheck?'correct':'incorrect'">{{task.reading?'简答自评':'解答自评'}} · {{attempt.selfCheck?'均正确':'需复测'}}</p>
  </details>
 </section>
</template>

<style scoped>
.history{padding:12px 14px;background:#f6f8fc;border-radius:12px;margin:8px 0}
h4,p{margin:0}
summary{cursor:pointer;min-height:44px;padding:10px 0;color:var(--blue);font-size:.925rem}
.entry{border-top:1px solid var(--rule);padding:10px 0;overflow-wrap:anywhere}
.response{margin:4px 0;white-space:pre-wrap}
strong{margin-left:10px;color:var(--green);font-size:.9rem}

.reason{color:var(--muted);font-size:.925rem;margin-top:4px}
</style>
