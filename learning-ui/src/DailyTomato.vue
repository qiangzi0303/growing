<script setup>
defineProps({kind:String,countLabel:{type:String,default:'4题'}});
</script>
<template>
 <svg v-if="kind" class="daily-tomato" viewBox="0 0 40 40" role="img" :aria-label="kind==='good'?'好番茄：'+countLabel+'全对':'坏番茄：有错题'">
  <path d="M20 12C4 3 1 29 14 34c4 2 8 2 12 0C39 29 36 3 20 12Z" :fill="kind==='good'?'#df5542':'#9a7360'"/>
  <path d="m20 13-8-6 7 2 3-6 1 7 7-2-6 6" fill="#4a7f45"/>
  <template v-if="kind==='good'"><circle cx="13" cy="21" r="1.5"/><circle cx="26" cy="21" r="1.5"/><path d="M14 26q6 6 12 0" fill="none" stroke="#342f29" stroke-width="2" stroke-linecap="round"/></template>
  <template v-else><path d="m11 19 5 5m0-5-5 5m13-5 5 5m0-5-5 5M14 30q6-7 12 0" fill="none" stroke="#342f29" stroke-width="2" stroke-linecap="round"/><ellipse cx="30" cy="28" rx="3" ry="4" fill="#706847"/></template>
 </svg>
</template>
<style scoped>.daily-tomato{display:inline-block;width:28px;height:28px;vertical-align:middle;margin-left:4px;flex:none}</style>
