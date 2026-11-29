<script setup>
import {computed, ref, onMounted, onBeforeUnmount} from 'vue';
import LoadingState from './LoadingState.vue';
const props=defineProps({unit:{type:Object,required:true},readReward:{type:Function,required:true}});
const emit=defineEmits(['close']);
const dialog=ref(),data=ref(null),error=ref('');
let alive=true,request=0,opener;
const money=value=>(value/100).toFixed(2);
const hasProgress=computed(()=>{const p=data.value?.progress;return !!p&&Number.isFinite(p.done)&&Number.isFinite(p.total)&&p.total>=0&&p.done>=0&&p.done<=p.total;});
const ratio=computed(()=>hasProgress.value&&data.value.progress.total?data.value.progress.done/data.value.progress.total:0);
const percent=computed(()=>Math.floor(ratio.value*1000+1e-8)/10);
const progressText=computed(()=>ratio.value>0&&percent.value===0?'不足 0.1%':percent.value+'%');
const retained=computed(()=>hasProgress.value&&(data.value.game>Math.floor(data.value.budgetGame*ratio.value+1e-8)||data.value.cash>Math.floor(data.value.budgetCash*ratio.value+1e-8)));
const rewards=computed(()=>data.value?[
 {id:'game',label:'游戏时间',unit:'分钟',earned:data.value.game,budget:data.value.budgetGame,paid:data.value.paidGame,available:data.value.availableGame},
 {id:'cash',label:'红包',unit:'元',earned:data.value.cash,budget:data.value.budgetCash,paid:data.value.paidCash,available:data.value.availableCash}
]:[]);
const amount=(reward,value)=>reward.id==='cash'?money(value):value;
async function load(){
 const run=++request;error.value='';data.value=null;
 try{const value=await props.readReward(props.unit.id);if(alive&&run===request)data.value=value;}
 catch(e){if(alive&&run===request)error.value=e.message||'奖励记录暂时无法读取';}
}
function backdrop(e){if(e.target!==dialog.value)return;const r=dialog.value.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.value.close();}
onMounted(()=>{opener=document.activeElement;dialog.value.showModal();load();});
onBeforeUnmount(()=>{alive=false;dialog.value?.close();if(opener?.isConnected)opener.focus();});
</script>
<template>
 <dialog ref="dialog" class="chapter-reward-sheet" aria-labelledby="chapter-reward-title" @close="emit('close')" @click="backdrop">
  <header><div><p class="reward-eyebrow">单元奖励</p><h2 id="chapter-reward-title">{{unit.title}}</h2></div><button class="reward-close" aria-label="关闭奖励" autofocus @click="dialog.close()"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.5"/></svg></button></header>
  <LoadingState class="reward-state" :loading="!data&&!error" :error="error" label="正在读取奖励…" retry skeleton @retry="load"/>
  <template v-if="data&&!error">
   <section v-if="hasProgress" class="reward-progress" aria-label="学习进度">
    <div class="reward-progress-heading"><span>单元学习进度</span><strong>{{progressText}}</strong></div>
    <div class="reward-track" role="progressbar" aria-label="单元学习进度" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="ratio*100" :aria-valuetext="progressText"><span :style="{width:ratio*100+'%'}"/></div>
    <p v-if="data.enabled===false" class="reward-progress-note">奖励累计已暂停</p>
    <p v-else-if="!data.progress.total" class="reward-progress-note">暂无可计分的学习进度</p>
   </section>
   <p v-else class="reward-footnote" role="status">学习进度暂不可用，重新打开本页可更新。</p>
   <div class="reward-balances">
    <section v-for="reward in rewards" :key="reward.id" class="reward-card" :class="'reward-'+reward.id" :aria-label="reward.label">
     <h3><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><template v-if="reward.id==='game'"><path d="M7 7h10a3 3 0 0 1 3 2.5l1 7a2 2 0 0 1-3.4 1.7L15 16H9l-2.6 2.2A2 2 0 0 1 3 16.5l1-7A3 3 0 0 1 7 7Z"/><path d="M7 10v4m-2-2h4m6-1h.01M18 13h.01"/></template><template v-else><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M5 7c4 5 10 5 14 0m-9 7 2 2 2-2m-2 2v2"/></template></svg>{{reward.label}}</h3>
     <p class="reward-earned-label">已获得</p>
     <p class="reward-number"><strong>{{amount(reward,reward.earned)}}</strong><span>{{reward.unit}}</span></p>
     <p class="reward-target">{{!Number.isFinite(reward.budget)?'总额度暂不可用':reward.budget?'总奖励 '+amount(reward,reward.budget)+' '+reward.unit:'未设置奖励额度'}}</p>
     <dl class="reward-ledger"><div><dt>待兑现</dt><dd class="reward-available">{{amount(reward,reward.available)}}<span>{{reward.unit}}</span></dd></div><div><dt>已兑现</dt><dd>{{amount(reward,reward.paid)}}<span>{{reward.unit}}</span></dd></div></dl>
    </section>
   </div>
   <p class="reward-footnote">{{retained?'历史已获奖励已保留，不随重学进度减少。':data.enabled===false?'已获得和待兑现的奖励继续保留。':'奖励随学习进度解锁，由家长兑现。'}}</p>
  </template>
 </dialog>
</template>
<style scoped>
/* Progress + compact stats, inspired by ui-moments; implemented for this Vue dialog. */
.chapter-reward-sheet{box-sizing:border-box;width:480px;max-width:calc(100vw - 32px);max-height:calc(100dvh - 32px);margin:auto;padding:24px;border:1px solid #e8ece9;border-radius:20px;background:#fff;color:#263b34;font:14px/1.5 "Segoe UI","Microsoft YaHei",sans-serif;overflow:auto;box-shadow:0 20px 64px rgb(22 42 32 / 16%)}
.chapter-reward-sheet::backdrop{background:rgb(20 25 22 / 38%)}
.chapter-reward-sheet header{display:flex;align-items:flex-start;justify-content:space-between;gap:24px}
.chapter-reward-sheet p,.chapter-reward-sheet h2,.chapter-reward-sheet h3,.chapter-reward-sheet dl,.chapter-reward-sheet dd{margin:0}
.chapter-reward-sheet .reward-eyebrow{font-size:12px;color:#747874;margin-bottom:6px}
.chapter-reward-sheet h2{font-size:23px;font-weight:600;line-height:1.35;overflow-wrap:anywhere}
.chapter-reward-sheet .reward-close{display:grid;place-items:center;flex:0 0 44px;width:44px;height:44px;margin:-8px -8px 0 0;padding:0;border:0;border-radius:6px;background:transparent;color:#535853;cursor:pointer}
.chapter-reward-sheet .reward-close:hover{background:#f2f3f2}
.chapter-reward-sheet button:focus-visible{outline:2px solid #555e55;outline-offset:3px}
.reward-progress{margin-top:24px}.reward-progress-heading{display:flex;align-items:baseline;justify-content:space-between;gap:12px;color:#5c6c65;font-size:13px}.reward-progress-heading strong{color:#2b6b51;font-size:20px;font-weight:600;font-variant-numeric:tabular-nums}
.reward-track{height:8px;margin-top:9px;border-radius:99px;background:#e9eeeb;overflow:hidden}.reward-track>span{display:block;height:100%;border-radius:inherit;background:#4b896b;transition:width .3s ease-out}
.chapter-reward-sheet .reward-progress-note{margin-top:8px;font-size:12px;color:#875b30}
.reward-balances{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:22px}
.reward-card{min-width:0;padding:16px;border:1px solid #e1eae3;border-radius:12px;background:#f5f8f5;--reward-accent:#306b50}.reward-card.reward-cash{background:#fcf7f0;border-color:#efe4d4;--reward-accent:#946036}
.chapter-reward-sheet h3{display:flex;align-items:center;gap:7px;font-size:14px;font-weight:500;color:var(--reward-accent)}
.chapter-reward-sheet .reward-earned-label{margin-top:18px;font-size:11px;color:#68746c}
.chapter-reward-sheet .reward-number{display:flex;flex-wrap:wrap;align-items:baseline;gap:5px;margin-top:3px;font-variant-numeric:tabular-nums}
.reward-number strong{font-size:34px;font-weight:600;line-height:1.2;letter-spacing:-1px;overflow-wrap:anywhere}
.reward-number span{color:#68746c;font-size:12px}.chapter-reward-sheet .reward-target{margin-top:6px;color:#68746c;font-size:12px;overflow-wrap:anywhere}
.chapter-reward-sheet .reward-ledger{display:grid;gap:8px;margin-top:18px;padding-top:13px;border-top:1px solid rgb(58 76 62 / 12%);font-size:12px;font-variant-numeric:tabular-nums}
.reward-ledger>div{display:flex;flex-wrap:wrap;justify-content:space-between;gap:3px 8px}.reward-ledger dt{color:#68746c}.reward-ledger dd{text-align:right;overflow-wrap:anywhere}.reward-ledger dd span{margin-left:3px;font-size:11px}.reward-available{color:var(--reward-accent);font-weight:600}
.chapter-reward-sheet .reward-footnote{margin-top:16px;font-size:12px;color:#68746c;line-height:1.6}
.chapter-reward-sheet .reward-state{padding:40px 0;min-height:80px;color:#626862}.reward-state button{margin-top:16px;min-height:44px;padding:8px 16px;border:1px solid #d7dad7;background:white;border-radius:6px;color:inherit;cursor:pointer}
@media(max-width:380px){.chapter-reward-sheet{padding:20px}.reward-balances{gap:10px}.reward-card{padding:10px}.reward-number strong{font-size:24px}.chapter-reward-sheet h2{font-size:21px}.chapter-reward-sheet .reward-ledger{font-size:11px}.reward-ledger>div{gap:3px 4px}.reward-ledger dd span{font-size:10px}}
@media(prefers-reduced-motion:reduce){.reward-track>span{transition:none}}
</style>
