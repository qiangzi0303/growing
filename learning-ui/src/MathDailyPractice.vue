<script setup>
import {computed,ref,watch,onBeforeUnmount,nextTick} from 'vue';
import {Button,Popup,Radio,RadioGroup,showConfirmDialog,showToast,showImagePreview} from 'vant';
import {courseMathHtml} from './course-math.js';
import InlineBlankPrompt from './InlineBlankPrompt.vue';
import {blankLayout} from './inline-blanks.js';
import './math-choice-layout.css';
import DailyHandwriting from './DailyHandwriting.vue';
import PhysicsAnswer from './PhysicsAnswer.vue';
import DailyTomato from './DailyTomato.vue';
import {createDailyPractice,dailyPrompt,browserGrade,dayKey,LIMIT,GRACE} from './math-daily-practice.js';
import {mathDailyQuestions,selectMathDailyQuestions} from './math-daily-all.js';
import {physicsDailyQuestions,selectPhysicsDailyQuestions} from './physics-daily-all.js';
const props=defineProps({context:Object,visible:Boolean,target:Object});
const title=props.context.title||'本知识点';
const physics=props.context.subject==='physics';
const emit=defineEmits(['marker']);
const writing=ref(null),editor=ref(),printing=ref(false),selectionOpen=ref(false),dailySection=ref(),printSheet=ref();
const dialogId=`daily-${props.context.unitId}-${props.context.nodeId}`;
const mathHtml=value=>courseMathHtml(value,window.GrowingMathFormat);
const displayPrompt=dailyPrompt;
const printPrompt=q=>q.type==='fill'?blankLayout(displayPrompt(q),window.GrowingMathFormat).html.replace(/GROWINGBLANK\d+END/g,'<span class="print-answer-line">　　　</span>'):mathHtml(displayPrompt(q));
let model,unsubscribe,timer;
const state=ref({questions:[],attempt:null,history:[],elapsed:0,error:'',busy:false});
try{
 const figure=q=>window.GrowingMathSourceFigures?.render(q);
 let questions=[],configurationError='';
 try{questions=physics?physicsDailyQuestions(props.context.bank,props.context):mathDailyQuestions(props.context.bank,figure,props.context);}catch(e){configurationError=e.message;}
 model=createDailyPractice({...props.context,questions,configurationError,grade:browserGrade(window,props.context),regenerateQuestions:(attempts,options)=>physics?selectPhysicsDailyQuestions(props.context.bank,attempts,{...options,context:props.context}):selectMathDailyQuestions(props.context.bank,attempts,{...options,figure,context:props.context}),yieldProgress:()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))),beforeSubmit:()=>editor.value?.finish()});
 state.value=model.snapshot();unsubscribe=model.subscribe(s=>{state.value=s;emit('marker',s.marker);if(s.attempt?.status!=='running'&&writing.value&&!viewing.value)writing.value=null;});
 timer=setInterval(()=>model.tick(),1000);
}catch(e){state.value.error=e.message;}
const viewing=ref(false);
const running=computed(()=>state.value.attempt?.status==='running');
const locked=computed(()=>!running.value||state.value.blocked);
const dictating=ref(null);
function voiceState(id,active){
 if(active)dictating.value=id;
 else if(dictating.value===id)dictating.value=null;
}
watch(locked,value=>{if(value)dictating.value=null;});
const submitted=computed(()=>['submitted','graded'].includes(state.value.attempt?.status));
const result=q=>state.value.attempt?.results[q.id];
function verdict({correct,score,feedback}){
 if(correct)return '✓ 答对';
 if(physics||score>0)return '✕ 未全对';
 return feedback==='未作答'?'✕ 未作答':'✕ 答错';
}
const fmt=ms=>`${String(Math.floor(ms/60000)).padStart(2,'0')}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}`;
const clock=computed(()=>fmt(Math.max(0,(state.value.elapsed<LIMIT?LIMIT:LIMIT+GRACE)-state.value.elapsed)));
const answers=computed(()=>state.value.attempt?.answers||{});
function previewFigure(q){if(q.questionImages?.length)showImagePreview({images:q.questionImages,closeable:true});}
async function openWriting(q){if(!running.value&&!answers.value[q.id]?.doc)return;viewing.value=!running.value;writing.value=q;}
function saveWriting(){if(model.save()){showToast('原稿已保存');writing.value=null;}}
async function regenerate(){if(!state.value.canRegenerate)return;selectionOpen.value=true;await model.regenerate();}
async function submit(){
 try{await showConfirmDialog({title:'提交每日一练',message:'提交后统一批改，答案将锁定。未作答的题目计0分。',confirmButtonText:'提交批改'});await model.submit();}catch{/* Dialog cancelled. */}
}
async function print(){
 printing.value=true;await nextTick();
 try{
  const sheet=printSheet.value;
  await document.fonts.ready;
  await Promise.all([...sheet.querySelectorAll('img')].map(img=>img.decode()));
  // Source SVGs include generous display margins. Crop only the print copies
  // to their ink bounds so diagram labels remain readable on one A4 sheet.
  const originals=[...dailySection.value.querySelectorAll('.daily-figure svg')];
  [...sheet.querySelectorAll('.print-figure svg')].forEach((svg,i)=>{
   const b=originals[i]?.getBBox();if(!b?.width||!b?.height)return;
   svg.setAttribute('viewBox',`${b.x-8} ${b.y-8} ${b.width+16} ${b.height+16}`);
   svg.setAttribute('width',String(b.width+16));svg.setAttribute('height',String(b.height+16));
   if(svg.closest('.print-question')?.dataset.questionId==='ms26-20-17-1')svg.querySelectorAll('text').forEach(text=>text.setAttribute('font-size','20'));
  });
  document.body.classList.add('printing-math-daily');window.print();
 }catch{showToast('题图未加载完整，请稍后再打印。');}
 finally{printing.value=false;document.body.classList.remove('printing-math-daily');}
}
function hide(){editor.value?.finish();model?.save();}
watch(()=>props.visible,visible=>{if(!visible){editor.value?.finish();writing.value=null;selectionOpen.value=false;}});
window.addEventListener('pagehide',hide);
onBeforeUnmount(()=>{hide();clearInterval(timer);unsubscribe?.();model?.destroy();window.removeEventListener('pagehide',hide);});
// Recover a locked submission without automatically repeating an uncertain AI call.
nextTick(()=>{model?.tick();emit('marker',state.value.marker||null);});
</script>
<template>
 <Teleport :to="target||'body'"><section ref="dailySection" v-show="visible" class="math-daily source-practice math-choice-layout" :aria-label="title+'每日一练'">
  <header class="daily-heading"><strong>每日一练</strong><div class="daily-controls"><strong v-if="running" class="daily-clock" :class="{overtime:state.elapsed>=LIMIT}" role="timer">{{state.elapsed>=LIMIT?'自动交卷倒计时':'剩余'}} {{clock}}</strong><Button v-if="!state.attempt||state.attempt.status==='ready'" type="primary" :disabled="!state.canStart" @click="model.start">开始作答</Button><span class="daily-paper-actions"><Button :disabled="!state.canRegenerate" :title="state.canRegenerate?'从真题题库和专题训练重新选出4题，保留本轮记录':'最新一轮完成批改且低于6分时可重新生成'" @click="regenerate">重新生成</Button><Button :loading="printing" :disabled="!state.questions.length" @click="print">打印 · A4一页</Button></span></div></header>
  <p v-if="state.error" role="alert">{{state.error}} <Button v-if="state.dirty&&!state.blocked" @click="model.save">重试保存</Button></p>
  <div v-if="submitted" class="daily-outcome" role="status"><template v-if="state.attempt.status==='graded'"><DailyTomato :kind="state.attempt.marker"/><strong>{{state.attempt.score}} / 10分</strong><span :data-judgment="state.attempt.marker==='good'?'correct':'incorrect'">{{state.attempt.marker==='good'?'4题全对':'还有题目需要订正'}}</span></template><template v-else><strong>{{state.busy?'AI正在统一批改…':'已交卷 · 待完成批改'}}</strong><Button v-if="!state.busy" @click="model.retry">继续批改</Button></template><span>作答用时 {{fmt(state.elapsed)}}{{state.attempt.overtime?' · 超时':''}}</span></div>
  <article v-for="(q,index) in state.questions" :key="q.id" class="daily-question source-question" :data-question-id="q.id" :data-verdict="result(q)?.pending?'pending':result(q)?result(q).correct?'correct':'incorrect':undefined">
   <h3 class="daily-prompt"><span>{{index+1}}. </span><InlineBlankPrompt v-if="q.type==='fill'" :prompt="displayPrompt(q)" :model-value="answers[q.id]?.value||''" :disabled="locked" :maxlength="500" :label="'第'+(index+1)+'题答案'" @update:model-value="value=>model.answer(q.id,value)"/><span v-else v-html="mathHtml(displayPrompt(q))"/></h3>
   <div v-if="q.diagram" class="daily-figure" :role="q.questionImages?.length?'button':undefined" :tabindex="q.questionImages?.length?0:undefined" :aria-label="q.questionImages?.length?'放大第'+(index+1)+'题题图':undefined" @click="previewFigure(q)" @keydown.enter.prevent="previewFigure(q)" @keydown.space.prevent="previewFigure(q)" v-html="q.diagram"/>
   <RadioGroup v-if="q.type==='choice'" class="daily-options" :model-value="answers[q.id]?.value" :disabled="locked" :aria-label="'第'+(index+1)+'题答案'" @update:model-value="value=>model.answer(q.id,answers[q.id]?.value===value?null:value)"><Radio v-for="(option,j) in q.options" :key="j" :name="j"><span class="choice-answer"><b>{{'ABCD'[j]}}.</b> <span v-html="mathHtml(option)"/></span></Radio></RadioGroup>
   <template v-else-if="q.type==='solution'">
    <PhysicsAnswer v-if="physics&&!submitted" :key="state.attempt?.id" :label="'第'+(index+1)+'题解答过程'"
     :value="answers[q.id]?.value||''" :disabled="locked||!visible||!!writing||!!state.warning||!!dictating&&dictating!==q.id"
     @edit="model.answer(q.id,$event)" @dictating="voiceState(q.id,$event)"/>
    <p v-else-if="physics&&answers[q.id]?.value" class="daily-text-answer">{{answers[q.id].value}}</p>
    <div v-if="!physics||!submitted||answers[q.id]?.doc" class="daily-write-action">
     <Button :disabled="!!dictating||locked&&!answers[q.id]?.doc" @click="openWriting(q)">{{submitted?'查看原稿':'手写答案'}}</Button>
    </div>
   </template>
   <div v-if="result(q)" class="daily-feedback" :class="{'math-result':!physics}">
    <strong v-if="result(q).pending">待复核 / 重试</strong>
    <strong v-else>{{verdict(result(q))}} · {{result(q).score}} / {{q.points}}分</strong>
    <p v-if="physics||result(q).pending" v-html="mathHtml(result(q).feedback)"/>
    <details v-if="!result(q).pending" :key="state.attempt.id" :open="!physics&&!result(q).correct">
     <summary>参考答案与解析</summary>
     <p v-html="mathHtml(q.type==='choice'?'ABCD'[q.answer]:q.answer)"/>
     <p v-html="mathHtml(q.explanation||(!physics&&!result(q).correct?result(q).feedback:''))"/>
    </details>
   </div>
  </article>
  <div v-if="running" class="daily-submit"><span>作答用时 {{fmt(state.elapsed)}}</span><Button type="primary" :disabled="state.blocked||!!dictating" @click="submit">提交并统一批改</Button></div>
  <div v-if="state.attempt&&(state.viewingHistory||state.attempt.day!==dayKey(Date.now()))&&!running&&state.attempt.status!=='submitted'"><Button @click="model.today">返回今日练习</Button></div>
  <details v-if="state.history.length" class="daily-history"><summary>历史记录</summary><Button v-for="h in state.history" :key="h.id" :disabled="running||state.attempt?.status==='submitted'" @click="model.history(h.id)">{{h.day}} · 第{{h.round}}轮 · {{h.status==='graded'?h.score+' / 10分':h.status==='ready'?'待开始':'待批改'}} · {{fmt(h.elapsed)}}</Button></details>
 </section></Teleport>
 <Popup :show="selectionOpen" teleport="body" round :close-on-click-overlay="false" class="daily-selection-progress" role="dialog" aria-modal="true" :aria-labelledby="dialogId+'-selection'">
  <h2 :id="dialogId+'-selection'">{{state.generation?.status==='complete'?'新题组已准备好':state.generation?.status==='error'?'暂未完成选题':'正在重新选题'}}</h2>
  <progress aria-label="重新选题进度" :value="state.generation?.percent||0" max="100"/>
  <p role="status" aria-live="polite">{{state.generation?.message}}</p>
  <Button v-if="!state.generating" type="primary" block @click="selectionOpen=false">{{state.generation?.status==='complete'?'查看新题':'关闭'}}</Button>
 </Popup>
 <Popup :show="!!writing" position="bottom" :style="{height:'95%',background:'#f6f7f4'}" round :close-on-click-overlay="false" :lock-scroll="true"><DailyHandwriting v-if="writing" ref="editor" :key="writing.id" :question="writing" :context="context" :document="answers[writing.id]?.doc" :readonly="viewing" @change="doc=>model.document(writing.id,doc)" @save="saveWriting" @close="writing=null"/></Popup>
 <Popup :show="visible&&!!state.warning" teleport="body" round :close-on-click-overlay="false" class="daily-time-warning" role="dialog" aria-modal="true" :aria-labelledby="dialogId+'-time'"><h2 :id="dialogId+'-time'">15分钟已到</h2><p>还可继续作答5分钟，之后将自动保存并交卷。</p><p>自动交卷倒计时 <strong>{{clock}}</strong></p><Button type="primary" block @click="model.acknowledge">继续作答</Button><Button block @click="model.submit">现在交卷</Button></Popup>
 <Teleport to="body"><section ref="printSheet" v-if="visible&&state.questions.length" class="daily-print-sheet" aria-hidden="true"><header><h1>{{title}} · 每日一练</h1><p>{{state.attempt?.day||dayKey(Date.now())}}　姓名：____________　用时：________　得分：____ / 10</p></header><article v-for="(q,i) in state.questions" :key="q.id" :class="['print-question','print-q'+(i+1),{'print-solution':q.type==='solution','print-wide':q.printWide}]" :data-question-id="q.id" :style="{'--print-weight':q.points}"><div v-if="q.diagram&&!q.printWide" class="print-figure" v-html="q.diagram"/><p class="print-prompt"><strong class="print-number">{{i+1}}.（{{q.points}}分）</strong> <span v-html="printPrompt(q)"/></p><div v-if="q.diagram&&q.printWide" class="print-figure" v-html="q.diagram"/><div v-if="q.type==='choice'" class="print-options"><span v-for="(option,j) in q.options" :key="j"><b>{{'ABCD'[j]}}.</b> <span v-html="mathHtml(option)"/></span></div><div v-if="q.type==='solution'" class="print-writing-space"/></article></section></Teleport>
</template>
<style scoped>
.math-daily{color:var(--ui-ink,#243c38);font-size:16px;line-height:1.75}
.daily-heading,.daily-submit{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.daily-heading{margin-bottom:12px}.daily-heading>strong{font-size:20px}.daily-controls{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.daily-paper-actions{display:inline-flex;align-items:center;gap:10px}
.daily-selection-progress{width:min(88vw,380px);padding:24px;box-sizing:border-box;color:#243c38}.daily-selection-progress h2{margin:0 0 20px;font-size:20px}.daily-selection-progress progress{width:100%;height:12px;accent-color:#286349}.daily-selection-progress p{font-size:16px;line-height:1.7;margin:16px 0 24px}
.daily-clock{font-variant-numeric:tabular-nums;color:#286349;font-size:17px}.daily-clock.overtime{color:#a34c24}
.daily-question{display:flow-root}.daily-prompt{font-size:17px;font-weight:500;white-space:pre-wrap;margin:0 0 16px;line-height:1.85;overflow-wrap:anywhere}
.daily-figure{margin:16px 0;max-width:100%;color:#253b33}.daily-figure :deep(figure){margin:0}.daily-figure :deep(svg){display:block;max-width:440px;width:100%;height:auto}.daily-figure :deep(img){display:block;max-width:100%;max-height:310px;width:auto;height:auto;margin:8px 0}
.daily-options{margin:16px 0 0}.daily-write-action{display:flex;align-items:center;gap:10px;margin-top:16px}
.daily-text-answer{white-space:pre-wrap;overflow-wrap:anywhere}
.daily-figure[role=button]{cursor:zoom-in}.daily-options :deep(.van-radio__label--disabled){color:var(--ui-ink,#243c38)}
.daily-outcome{display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:18px;background:#eff4ef;border-radius:8px;margin-top:16px}.daily-outcome>strong{font-size:22px}
.daily-feedback{padding:14px;border-radius:8px;background:#f4f6f2;margin-top:15px;font-size:14px}.daily-feedback p{white-space:pre-line}.daily-question[data-verdict=incorrect] .daily-feedback{background:#fff3ef}.daily-question[data-verdict=pending] .daily-feedback{background:#fff9e9}
.daily-question[data-verdict=correct] .math-result{background:#edf8f1;color:var(--judgment-correct)}
.daily-question[data-verdict=incorrect] .math-result{background:#fff1f0;color:var(--judgment-incorrect)}
.math-result>strong{font-size:15px}
.math-result details{color:var(--ui-ink,#243c38);overflow-wrap:anywhere;line-height:1.7}
.math-result summary{cursor:pointer;min-height:44px;line-height:44px}
.math-result:has(details:not([open])){padding-bottom:4px}
.math-result details p{margin:0 0 6px}
.math-result details p:last-child{margin-bottom:0}
.daily-submit{margin:24px 0}.daily-history{margin-top:20px}.daily-history .van-button{display:block;margin-top:8px}
.daily-time-warning{width:min(88vw,360px);padding:24px;box-sizing:border-box;color:#243c38}.daily-time-warning h2{font-size:22px;margin:0 0 14px}.daily-time-warning p{font-size:15px;line-height:1.7}.daily-time-warning .van-button{margin-top:12px}
@media(max-width:600px){.daily-controls{width:100%}.daily-submit .van-button{width:100%}.daily-prompt{font-size:16px}}
</style>
<style>
.daily-print-sheet{display:none}
@media print{
 @page{size:A4 portrait;margin:11mm}
 .daily-print-sheet .print-answer-line{display:inline-block;min-width:16mm;border-bottom:1px solid #111}
 .daily-print-sheet .print-figure figure{margin:0!important;padding:0!important}
 body.printing-math-daily{margin:0!important;padding:0!important;background:#fff!important}
 body.printing-math-daily>*:not(.daily-print-sheet){display:none!important}
 body.printing-math-daily>.daily-print-sheet{display:flex!important;flex-direction:column;width:188mm;min-height:274mm;color:#111;background:#fff;font:11pt/1.45 'Microsoft YaHei',sans-serif}
 .daily-print-sheet *{box-sizing:border-box}
 .daily-print-sheet h1{font-size:16pt;text-align:center;margin:0 0 3mm}
 .daily-print-sheet header{flex-shrink:0;border-bottom:1px solid #444;padding-bottom:2mm}
 .daily-print-sheet header p{margin:1mm 0;font-size:10pt}
 .daily-print-sheet p{white-space:pre-line;margin:1mm 0}
 .daily-print-sheet .print-number{white-space:nowrap}
 .daily-print-sheet .print-question{position:relative;break-inside:avoid;display:flow-root;flex:0 0 auto;padding:1.75mm 0;border:0}
 .daily-print-sheet .print-solution{flex-grow:var(--print-weight,1)}
 .daily-print-sheet .print-figure{float:right;width:48mm;margin:0 0 2mm 4mm}
 .daily-print-sheet .print-figure svg,.daily-print-sheet .print-figure img{display:block;max-width:48mm!important;max-height:40mm!important;width:100%!important;height:auto!important;margin:auto}
 .daily-print-sheet .print-wide .print-figure{float:none;display:flex;align-items:center;gap:4mm;width:100%;margin:2mm 0}
 .daily-print-sheet .print-wide .print-figure img,.daily-print-sheet .print-wide .print-figure svg{max-width:150mm!important;max-height:38mm!important;width:auto!important}
 .daily-print-sheet .print-wide .print-figure table{flex-shrink:0;margin:0!important;font-size:9pt;line-height:1.25}
 .daily-print-sheet .print-wide .print-figure table td{padding:2px 4px!important}
 .daily-print-sheet .print-wide .print-figure table+img{max-width:110mm!important}
 .daily-print-sheet .print-wide .print-figure>div{width:100%;gap:3mm!important}
 .daily-print-sheet .print-wide .print-figure>div>div{flex:1 1 0!important;min-width:0}
 .daily-print-sheet .print-wide .print-figure>div img{max-width:100%!important;max-height:32mm!important}
 .daily-print-sheet .print-options{display:flex;gap:5mm;flex-wrap:wrap;margin-top:2mm}
 .daily-print-sheet .print-writing-space{clear:both;min-height:10mm}
 .daily-print-sheet .print-q4 .print-writing-space{min-height:25mm}
 .daily-print-sheet .katex{font-size:1.02em}
}
</style>
