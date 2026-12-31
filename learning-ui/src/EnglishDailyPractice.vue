<script setup>
import {computed,ref,nextTick,onBeforeUnmount} from 'vue';
import {Button,Popup,showConfirmDialog} from 'vant';
import InlineBlankPrompt from './InlineBlankPrompt.vue';
import DailyTomato from './DailyTomato.vue';
import {createEnglishDailyPractice,sectionValues,englishDailyUnits} from './english-daily-practice.js';
import {dayKey,LIMIT,GRACE} from './math-daily-practice.js';
const props=defineProps({context:{type:Object,required:true},visible:Boolean});
const emit=defineEmits(['marker']);
const unitTitle=props.context.dailyData?.title||englishDailyUnits[props.context.unitId];
const instruction=q=>q.items.filter(i=>i.maxWords).map(i=>`第${q.items.indexOf(i)+1}题不超过${i.maxWords}个词`).join('；');
const state=ref({questions:[],attempt:null,history:[],error:'',busy:false,elapsed:0}),printing=ref(false),selection=ref(false);
let model,unsubscribe,timer;
try{
 model=createEnglishDailyPractice({...props.context,yieldProgress:()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
 state.value=model.snapshot();unsubscribe=model.subscribe(s=>{state.value=s;emit('marker',s.marker);});
 timer=setInterval(()=>model.tick(),1000);nextTick(()=>{model.tick();emit('marker',state.value.marker);});
}catch(e){state.value.error=e.message;}
const running=computed(()=>state.value.attempt?.status==='running');
const locked=computed(()=>!running.value||state.value.blocked);
const fmt=ms=>`${String(Math.floor(ms/60000)).padStart(2,'0')}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}`;
const clock=computed(()=>fmt(Math.max(0,(state.value.elapsed<LIMIT?LIMIT:LIMIT+GRACE)-state.value.elapsed)));
const values=q=>sectionValues(q,state.value.attempt?.answers[q.id]?.value);
const blockResult=q=>state.value.attempt?.results[q.id];
const result=(q,i)=>blockResult(q)?.items?.find(r=>r.id===i.id);
function answer(q,n,value){const v=values(q);v[n]=value;model.answer(q.id,JSON.stringify(v));}
async function submit(){
 try{await showConfirmDialog({title:'提交每日一练',message:'提交后统一批改，答案锁定。未作答的小题计0分。',confirmButtonText:'提交批改'});}catch{return;}
 await model.submit();
}
async function regenerate(){selection.value=true;await model.regenerate();}
async function print(){
 printing.value=true;await nextTick();await document.fonts.ready;
 document.body.classList.add('printing-english-daily');
 try{window.print();}finally{printing.value=false;document.body.classList.remove('printing-english-daily');}
}
const save=()=>model?.save();
window.addEventListener('pagehide',save);
onBeforeUnmount(()=>{clearInterval(timer);unsubscribe?.();model?.destroy();window.removeEventListener('pagehide',save);});
</script>
<template>
 <section v-show="visible" class="english-daily" :aria-label="unitTitle+' 每日一练'">
  <header class="ed-heading"><h2>每日一练</h2><div class="ed-controls"><strong v-if="running" class="ed-clock" role="timer">{{state.elapsed>=LIMIT?'自动交卷倒计时':'剩余'}} {{clock}}</strong><Button v-if="!state.attempt||state.attempt.status==='ready'" type="primary" :disabled="!state.canStart" @click="model.start">开始作答</Button><span class="ed-paper-actions"><Button :disabled="!state.canRegenerate" @click="regenerate">重新生成</Button><Button :loading="printing" :disabled="!state.questions.length" @click="print">打印 · A4一页</Button></span></div></header>
  <p v-if="state.error" role="alert">{{state.error}} <Button v-if="state.dirty&&!state.blocked" @click="model.save">重试保存</Button></p>
  <div v-if="['submitted','graded'].includes(state.attempt?.status)" class="ed-outcome" role="status">
   <template v-if="state.attempt.status==='graded'&&!state.dirty&&!state.blocked"><DailyTomato :kind="state.attempt.marker" count-label="本次练习"/><strong>{{Number(state.attempt.score.toFixed(1))}} / 10分</strong><span :data-judgment="state.attempt.marker==='good'?'correct':'incorrect'">{{state.attempt.marker==='good'?'全部正确':'还有题目需要订正'}}</span></template>
   <template v-else-if="state.attempt.status==='submitted'"><strong>{{state.busy?'正在统一批改…':'已交卷 · 待完成批改'}}</strong><Button v-if="!state.busy" :disabled="state.blocked" @click="model.retry">继续批改</Button></template>
   <span>作答用时 {{fmt(state.elapsed)}}{{state.attempt.overtime?' · 超时':''}}</span>
  </div>
  <article v-for="(q,sectionIndex) in state.questions" :key="q.id" class="ed-section" :data-section="q.kind">
   <h3>{{sectionIndex+1}}. {{q.title}}</h3>
   <p v-if="instruction(q)" class="ed-instruction">{{instruction(q)}}。</p>
   <div v-if="q.passage" class="ed-passage" lang="en"><p v-for="(p,n) in q.passage.split('\n')" :key="n">{{p}}</p></div><p v-if="q.gloss" class="ed-gloss">{{q.gloss}}</p>
   <div :class="{'ed-word-grid':q.kind==='words'}">
    <div v-for="(item,n) in q.items" :key="item.id" class="ed-item" :data-item="item.id" :data-verdict="result(q,item)?.pending?'pending':result(q,item)?result(q,item).correct?'correct':'incorrect':undefined">
     <div class="ed-prompt"><span>{{n+1}}. </span><InlineBlankPrompt v-if="item.kind==='exact'" :prompt="item.prompt" :model-value="values(q)[n]" :disabled="locked" :maxlength="120" :label="q.title+'第'+(n+1)+'题答案'" @update:model-value="v=>answer(q,n,v)"/><span v-else>{{item.prompt}}</span></div>
     <div v-if="item.kind==='choice'" class="ed-options" role="group" :aria-label="q.title+'第'+(n+1)+'题选项'"><Button v-for="(option,j) in item.options" :key="j" :disabled="locked" :aria-pressed="values(q)[n]==='ABCD'[j]" @click="answer(q,n,values(q)[n]==='ABCD'[j]?'':'ABCD'[j])">{{'ABCD'[j]}}. {{option}}</Button></div>
     <textarea v-else-if="item.kind==='text'" :value="values(q)[n]" :aria-label="q.title+'第'+(n+1)+'题答案'" :disabled="locked" rows="2" maxlength="800" spellcheck="false" autocapitalize="off" autocomplete="off" @input="answer(q,n,$event.target.value)"/>
     <div v-if="result(q,item)" class="ed-feedback"><strong :data-judgment="result(q,item).pending?undefined:result(q,item).correct?'correct':'incorrect'">{{result(q,item).pending?'待复核 / 重试':`${result(q,item).correct?'✓ 答对':'✕ 未全对'} · ${result(q,item).score} / ${item.points}分`}}</strong><p>{{result(q,item).feedback}}</p><details v-if="!result(q,item).pending"><summary>参考答案与解析</summary><p>{{item.answer}}</p><p>{{item.explanation}}</p></details></div>
    </div>
   </div>
   <p v-if="blockResult(q)&&!blockResult(q).items" class="ed-feedback">本部分未作答，0 / {{q.points}}分。</p>
  </article>
  <footer v-if="running" class="ed-submit"><span>作答用时 {{fmt(state.elapsed)}}</span><Button type="primary" :disabled="state.blocked" @click="submit">提交并统一批改</Button></footer>
  <Button v-if="state.attempt&&(state.viewingHistory||state.attempt.day!==dayKey(Date.now()))&&!running&&state.attempt.status!=='submitted'" @click="model.today">返回今日练习</Button>
  <details v-if="state.history.length" class="ed-history"><summary>历史记录</summary><Button v-for="h in state.history" :key="h.id" :disabled="running||state.attempt?.status==='submitted'" @click="model.history(h.id)">{{h.day}} · 第{{h.round}}轮 · {{h.status==='graded'?Number(h.score.toFixed(1))+' / 10分':h.status==='ready'?'待开始':'待批改'}} · {{fmt(h.elapsed)}}</Button></details>
 </section>
 <Popup :show="visible&&!!state.warning" teleport="body" round :close-on-click-overlay="false" class="ed-dialog" role="dialog" aria-modal="true" aria-label="每日一练计时提醒"><h2>15分钟已到</h2><p>还可继续作答5分钟，之后自动保存并交卷。</p><p>自动交卷倒计时 {{clock}}</p><Button type="primary" block @click="model.acknowledge">继续作答</Button><Button block @click="model.submit()">现在交卷</Button></Popup>
 <Popup :show="visible&&selection" teleport="body" round :close-on-click-overlay="false" class="ed-dialog" role="dialog" aria-modal="true" aria-label="重新选题进度"><h2>{{state.generating?'正在重新选题':state.generation?.status==='complete'?'新练习已准备好':'选题未完成'}}</h2><progress :value="state.generation?.percent||0" max="100" aria-label="选题进度"/><p role="status">{{state.generation?.message}}</p><Button v-if="!state.generating" type="primary" block @click="selection=false">{{state.generation?.status==='complete'?'查看新题':'关闭'}}</Button></Popup>
 <Teleport to="body"><section v-if="visible&&state.questions.length" class="english-daily-print" aria-hidden="true">
  <h1>{{unitTitle}} <span>每日一练 · 第{{state.attempt?.round||1}}轮</span></h1><div class="edp-meta"><span>姓名：____________</span><span>{{state.attempt?.day||dayKey(Date.now())}}</span><span>满分10分 · 建议15分钟</span></div>
  <article v-for="(q,index) in state.questions" :key="q.id" :data-print-section="q.kind"><h2>{{index+1}}.（{{q.points}}分）{{q.title}}</h2><p v-if="instruction(q)" class="edp-instruction">{{instruction(q)}}。</p><div v-if="q.passage" class="edp-passage" :class="{'edp-passage-columns':q.printPassageColumns===2}"><p v-for="(p,n) in q.passage.split('\n')" :key="n">{{p}}</p></div><p v-if="q.gloss" class="edp-gloss">{{q.gloss}}</p>
   <div :class="{'edp-words':q.kind==='words'}"><div v-for="(item,n) in q.items" :key="item.id" class="edp-item"><span>{{n+1}}. </span><template v-if="item.kind==='exact'"><template v-for="(part,k) in item.prompt.split('___')" :key="k">{{part}}<span v-if="k<item.prompt.split('___').length-1" class="edp-blank"/></template></template><span v-else>{{item.prompt}}</span><div v-if="item.kind==='text'" class="edp-line"/><div v-else-if="item.kind==='choice'" class="edp-options"><span v-for="(option,j) in item.options" :key="j">{{'ABCD'[j]}}. {{option}}</span></div></div></div>
  </article>
 </section></Teleport>
</template>
<style scoped>
.english-daily{background:#fff;border:1px solid var(--ui-line,#dce3dc);border-radius:18px;padding:28px;color:var(--ui-ink,#243c38);line-height:1.7}
.ed-heading,.ed-controls,.ed-paper-actions,.ed-submit,.ed-outcome{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.ed-heading{justify-content:space-between}.ed-heading h2{margin:0}.ed-paper-actions{flex-wrap:nowrap}.ed-clock{font-variant-numeric:tabular-nums;color:#286349}.ed-section{margin-top:28px}.ed-section h3{font-size:18px;margin:0 0 14px}.ed-word-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 32px}.ed-item{min-width:0;margin:14px 0}.ed-prompt{white-space:pre-wrap;font-size:17px;overflow-wrap:anywhere}.ed-item textarea{display:block;box-sizing:border-box;width:100%;resize:vertical;margin-top:10px;padding:12px;border:1px solid #b9c6b8;border-radius:8px;font-family:inherit;font-size:16px;line-height:1.6;color:inherit;background:#fff;min-height:72px}.ed-item textarea:disabled{background:#f8faf7;color:inherit;opacity:1}.ed-item textarea:focus-visible{outline:2px solid #286349;outline-offset:2px}.ed-passage{font-size:18px;line-height:1.8;max-width:900px}.ed-passage p{margin:0 0 12px}.ed-gloss,.ed-instruction{font-size:14px}.ed-outcome{background:#f0f5ed;border-radius:8px;padding:16px;margin-top:20px}.ed-outcome strong{font-size:20px}.ed-feedback{font-size:14px;line-height:1.6;background:#f0f7ed;padding:12px;border-radius:8px;margin-top:8px}.ed-feedback p{margin:6px 0}.ed-item[data-verdict=incorrect] .ed-feedback{background:#fff3ef}.ed-item[data-verdict=pending] .ed-feedback{background:#fff9e9}.ed-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px}.ed-options :deep(.van-button){text-align:left;white-space:normal;justify-content:start}.ed-options [aria-pressed=true]{background:#e4f1e3!important;border-color:#286349!important}.ed-submit{margin-top:24px;justify-content:space-between}.ed-history{margin-top:24px}.ed-history :deep(.van-button){display:block;margin-top:10px}.ed-dialog{padding:24px;width:min(90vw,380px);box-sizing:border-box;color:#243c38}.ed-dialog h2{font-size:22px}.ed-dialog p{line-height:1.7}.ed-dialog progress{width:100%;accent-color:#286349}.ed-dialog :deep(.van-button){margin-top:12px}
@media(max-width:650px){.english-daily{padding:18px 14px}.ed-controls{width:100%;gap:8px}.ed-controls :deep(.van-button){padding:10px 12px;font-size:14px}.ed-word-grid{grid-template-columns:1fr}.ed-prompt{font-size:16px}.ed-passage{font-size:17px}.ed-submit :deep(.van-button){width:100%}.ed-options{grid-template-columns:1fr}}
</style>
<style>
.english-daily-print{display:none}
@media print{
 @page{size:A4 portrait;margin:13mm 15mm}
 body.printing-english-daily{margin:0!important;background:#fff!important}
 body.printing-english-daily>*:not(.english-daily-print){display:none!important}
 body.printing-english-daily>.english-daily-print{display:block!important;margin:0;padding:0;color:#111;background:white;font:11pt/1.25 'Times New Roman','Microsoft YaHei',serif}
 .english-daily-print *{box-sizing:border-box}
 .english-daily-print h1{font:700 18pt/1.2 'Microsoft YaHei',sans-serif;margin:0 0 3mm}
 .english-daily-print h1 span{font-size:12pt;font-weight:400;margin-left:3mm}
 .edp-meta{display:flex;justify-content:space-between;font-size:10pt;margin-bottom:2mm}
 .english-daily-print h2{font-size:11.5pt;line-height:1.4;margin:2mm 0 1mm;break-after:avoid}
 .edp-item{margin:.7mm 0;break-inside:avoid}
 .edp-words{display:grid;grid-template-columns:1fr 1fr;grid-auto-flow:column;grid-template-rows:repeat(5,auto);column-gap:8mm}
 .edp-words .edp-item{margin:.3mm 0}
 .edp-blank{display:inline-block;width:24mm;height:4mm;border-bottom:.6pt solid #555;vertical-align:baseline}
 .edp-line{height:6mm;border-bottom:.5pt solid #555;margin:0 0 1.2mm 5mm}
 .edp-passage{font:11pt/1.27 'Times New Roman',serif}
 .edp-passage-columns{column-count:2;column-gap:6mm}
 .edp-passage p{margin:0 0 .8mm;line-height:1.27;white-space:pre-line}
 .edp-instruction{font-size:10pt;margin:0 0 2mm}.edp-gloss{font-size:9pt;margin:1mm 0 2mm}
 .english-daily-print [data-print-section=reading] .edp-item{font:11pt/1.3 'Times New Roman',serif;margin-top:1.2mm}
 .english-daily-print [data-print-section=reading] .edp-line{height:6mm}
 .english-daily-print [data-print-section=reading] .edp-item:last-child .edp-line{height:8mm}
 .edp-options{display:flex;flex-wrap:wrap;gap:.5mm 3mm;margin-top:.7mm}
 .edp-options span{min-width:calc(25% - 3mm);max-width:100%}
}
</style>
