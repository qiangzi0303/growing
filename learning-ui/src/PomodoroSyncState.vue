<script setup>
import {computed,onMounted,onBeforeUnmount,ref} from 'vue';
const state=ref(null),retrying=ref(false),retryError=ref(false);
let host=null,alive=true;
function read(){try{state.value=host?.GrowingPomodoroSyncStatus||null;}catch{state.value=null;}}
function changed(){retryError.value=false;read();}
onMounted(()=>{try{host=window.GrowingCloudHost?.window||window.top;read();host?.addEventListener('growing:pomodoro-sync',changed);}catch{host=null;state.value=null;}});
onBeforeUnmount(()=>{alive=false;try{host?.removeEventListener('growing:pomodoro-sync',changed);}catch{}});
const failed=computed(()=>!!state.value?.error||retryError.value);
const label=computed(()=>state.value?.syncing||retrying.value?'同步中':failed.value?'同步失败，待重试':state.value?.pending?'已保存 · 待同步':state.value?.lastSyncedAt?'已同步':'暂无待同步记录');
async function retry(){
 if(retrying.value)return;
 retrying.value=true;retryError.value=false;
 try{if(typeof host?.GrowingPomodoroFlush!=='function'||await host.GrowingPomodoroFlush()===false){if(alive)retryError.value=true;}}
 catch{if(alive)retryError.value=true;}
 finally{if(alive){retrying.value=false;read();}}
}
</script>
<template>
 <div v-if="state" class="pomodoro-sync-state" role="status" aria-live="polite">
  <span>{{label}}</span><button v-if="(failed||state.pending)&&!state.syncing" type="button" :disabled="retrying" @click="retry">重试同步</button>
 </div>
</template>
<style scoped>
.pomodoro-sync-state{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:6px 12px;margin:12px 20px;color:#64748b;font-size:12px;line-height:1.5}
.pomodoro-sync-state button{padding:4px 8px;min-height:32px;border:0;border-radius:4px;background:transparent;color:#325f8a;font:inherit;cursor:pointer}
.pomodoro-sync-state button:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.pomodoro-sync-state button:disabled{opacity:.6;cursor:wait}
</style>
