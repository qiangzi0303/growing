<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue';
import {Button,Icon} from 'vant';
import catalog from './math-lesson-video-catalog.json';
import {isolatedMediaHtml} from './question-media-client.js';
import {validScore,videoScores} from './math-video-scores.js';

const props=defineProps({derivationHref:String,modelId:Number});
const emit=defineEmits(['open']);
const entries=props.modelId
 ? [['geometry-model-'+String(props.modelId).padStart(2,'0'),'model-'+props.modelId]]
 : [
    ['triangle-example-18',18,'第18题'],
    ['triangle-example-22',22,'第22题'],
    ...[32,34,21].map(n=>['review-example-'+n,'review-'+n,'周练 '+n]),
    ['review-example-19','review-19','坐标卷 19','math-8a-04'],
   ];
const videos=entries.map(([id,number,label,unitId='math-8a-01'])=>{
 const lesson=catalog.find(v=>v.unitId===unitId&&v.id===id);
 return lesson?.mediaId ? {...lesson,number,label} : null;
}).filter(Boolean);
const frame=ref(),scores=ref({});
const historyId=ref(null);
const stamp=new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
const face=points=>points<80?'😞':points>95?'😏':'😊';
// Review rebuilds the report. Only "再练一轮" creates a new records array.
const scoreBridge=`<script>
(()=>{
 let reported;
 new MutationObserver(()=>{
  if(mode==='report' && reported!==records && steps.every((_,i)=>done(i))){
   reported=records;
   parent.postMessage({type:'math-example-complete',points:total()},'*');
  }
 }).observe(document.getElementById('summary'),{childList:true});
})();
<\/script>`;
const expanded=ref(false),dialog=ref(),lesson=ref(null),html=ref(''),error=ref('');
let request,account;

function receiveScore(event){
 const video=lesson.value,points=event.data?.points;
 if(!video||!frame.value||event.source!==frame.value.contentWindow||event.origin!=='null'||
    event.data?.type!=='math-example-complete'||!validScore(points)||
    !account?.studentId||!account.active())return;
 scores.value[video.id]=videoScores(account.studentId,video,points);
}
async function readScores(){
 const saved={};
 try{
  const context=await window.GrowingQuestionAttempts?.context?.();
  if(context?.studentId&&context.active()){
   for(const video of videos){
    saved[video.id]=videoScores(context.studentId,video);
   }
  }
 }catch{console.warn('本机视频得分暂不可用');}
 scores.value=saved;
}
async function load(video){
 request?.abort();
 const current=request=new AbortController();
 const timeout=setTimeout(()=>current.abort(),60000);
 html.value=error.value='';
 try{
  const context=await window.GrowingQuestionAttempts?.context?.();
  if(current!==request)return;
  if(!context?.mediaFile||context.active?.()===false){
   error.value='请登录学习账号后观看讲解。';
   return;
  }
  account=context;
  const blob=await context.mediaFile('/lesson-media/'+video.mediaId,{signal:current.signal});
  const text=await blob.text();
  if(current!==request)return;
  if(context.active?.()===false){close();return;}
  if(!text.includes('math-lesson-embed')||!text.includes('id="summary"'))throw Error('课件不完整');
  html.value=isolatedMediaHtml(text.replace('</body>',scoreBridge+'</body>'));
 }catch{
  if(request===current)error.value='暂时无法打开这段讲解，请稍后再试。';
 }finally{clearTimeout(timeout);}
}
function reset(){
 request?.abort();
 request=account=null;
 html.value=error.value='';
 lesson.value=null;
 dialog.value?.close();
}
function show(video){
 emit('open');
 expanded.value=true;
 lesson.value=video;
 dialog.value.showModal();
 load(video);
}
function open(video){
 history.pushState({...history.state,mathExample:video.number},'');
 show(video);
}
function close(){
 if(!lesson.value)return;
 reset();
 if(history.state?.mathExample)history.back();
}
function restore(){
 const video=videos.find(v=>v.number===history.state?.mathExample);
 if(!video)reset();
 else if(video.number!==lesson.value?.number)show(video);
}
function checkAccount(){
 if(account?.active?.()===false)close();
  readScores();
}
onMounted(()=>{
 window.addEventListener('message',receiveScore);
 window.addEventListener('pageshow',checkAccount);
 window.addEventListener('popstate',restore);
 window.addEventListener('pageshow',restore);
 window.addEventListener('pagehide',reset);
 window.addEventListener('storage',checkAccount);
 document.addEventListener('visibilitychange',checkAccount);
 readScores();
 restore();
});
onBeforeUnmount(()=>{
 window.removeEventListener('message',receiveScore);
 window.removeEventListener('pageshow',checkAccount);
 window.removeEventListener('popstate',restore);
 window.removeEventListener('pageshow',restore);
 window.removeEventListener('pagehide',reset);
 window.removeEventListener('storage',checkAccount);
 document.removeEventListener('visibilitychange',checkAccount);
 reset();
});
</script>
<template>
 <section class="math-tools" aria-label="数学学习工具">
  <nav v-if="!modelId" class="math-derivation-tools" aria-label="数学讲解">
   <Button tag="a" :href="derivationHref">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20 10 4l11 16H3Zm7-16v16m0-4h4v4"/></svg>模型推导
   </Button>
   <Button v-if="videos.length" :aria-expanded="expanded" aria-controls="math-video-list" @click="expanded=!expanded">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M10 8.5v7l5.5-3.5Z" fill="currentColor"/></svg>视频讲解
    <Icon :name="expanded?'arrow-up':'arrow-down'" aria-hidden="true"/>
   </Button>
  </nav>
  <div v-show="modelId||expanded" :id="modelId?undefined:'math-video-list'" :class="{'model-video':modelId}">
   <div v-for="video in videos" :key="video.id" class="video-entry">
    <div class="video-line">
     <Button v-if="modelId" type="primary" icon="play-circle-o" aria-haspopup="dialog" @click="open(video)">播放交互讲解</Button>
     <button v-else class="play" type="button" aria-haspopup="dialog" @click="open(video)">
      <span class="number">{{video.label}}</span>
      <span class="video-title">{{video.title}}</span>
      <Icon name="play-circle-o" aria-hidden="true"/>
     </button>
     <button v-if="scores[video.id]?.length" class="score" type="button" :class="{low:scores[video.id][0].points<80}"
      :aria-label="video.title+'，最近 '+scores[video.id][0].points+' 分，历次成绩，共 '+scores[video.id].length+' 次'"
      :aria-expanded="historyId===video.id" @click="historyId=historyId===video.id?null:video.id">
      {{scores[video.id][0].points}} 分 <span aria-hidden="true">{{face(scores[video.id][0].points)}}</span>
      <Icon :name="historyId===video.id?'arrow-up':'arrow-down'" aria-hidden="true"/>
     </button>
     <span v-else-if="!modelId" class="score empty" aria-label="暂无得分">—</span>
    </div>
    <ol v-if="historyId===video.id&&scores[video.id]?.length" class="score-history" :aria-label="video.title+'历次成绩'" reversed>
     <li v-for="(row,i) in scores[video.id]" :key="scores[video.id].length-i">
      <span>第 {{scores[video.id].length-i}} 次</span>
      <span>{{row.at?stamp.format(row.at):'原有成绩'}}</span>
      <strong>{{row.points}} 分</strong>
     </li>
    </ol>
   </div>
  </div>
  <dialog ref="dialog" class="example-player" :aria-label="lesson?.title" @cancel.prevent="close">
   <header><Button icon="arrow-left" autofocus @click="close">{{modelId?'返回模型':'返回列表'}}</Button></header>
   <template v-if="lesson">
    <iframe v-if="html" ref="frame" :title="lesson.title+'视频讲解'" sandbox="allow-scripts" allow="autoplay" referrerpolicy="no-referrer" :srcdoc="html"/>
    <div v-else class="message" role="status">
     <p>{{error||'正在打开《'+lesson.title+'》…'}}</p>
     <Button v-if="error" type="primary" @click="load(lesson)">重新打开</Button>
    </div>
   </template>
  </dialog>
 </section>
</template>
<style scoped>
.math-tools{margin:4px 0 20px}
.math-derivation-tools{display:grid;width:fit-content;max-width:100%;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.math-tools .math-derivation-tools>.van-button{height:auto;min-height:44px;padding:6px 12px;background:var(--ui-surface);border:1px solid var(--ui-line);border-radius:10px;color:var(--ui-accent);font-size:.875rem;font-weight:600}
@media(min-width:601px) and (pointer:fine){.math-tools .math-derivation-tools>.van-button{min-height:36px}}
.math-derivation-tools :deep(.van-button__text){display:flex;align-items:center;gap:5px}
.math-derivation-tools svg{width:17px;height:17px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round}
.math-derivation-tools .van-icon{font-size:12px}
.math-tools .math-derivation-tools>.van-button[aria-expanded=true]{background:var(--ui-accent);border-color:var(--ui-accent);color:white}
#math-video-list{margin-top:10px;padding:0 16px;background:var(--ui-surface);border:1px solid var(--ui-line);border-radius:16px}
.video-entry+.video-entry{border-top:1px solid var(--ui-line)}
.video-line{display:flex;align-items:center;gap:8px;font-weight:600}
#math-video-list .video-line{position:relative;padding-right:44px}
.video-line :is(.play,.score){display:flex;align-items:center;text-align:left;padding:0;border:0;background:none;color:var(--ui-ink);font:inherit;cursor:pointer}
#math-video-list .play{flex:1;min-width:0;gap:14px;padding:14px 0;min-height:54px}
#math-video-list .play .van-icon{position:absolute;right:0;top:0;bottom:0;display:grid;place-items:center end;width:44px;font-size:26px;color:var(--ui-accent)}
#math-video-list .video-title{text-wrap:balance}
#math-video-list .number{font-size:.875rem;color:var(--ui-accent);font-variant-numeric:tabular-nums}
.model-video{margin-top:16px}
.model-video .video-line{flex-wrap:wrap;gap:12px}
.model-video .van-button{min-height:44px;border-radius:12px}
.math-tools .score{min-height:44px;gap:5px;font-size:.9375rem;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--ui-accent)}
.math-tools .score.low{color:#bc2c26}
#math-video-list .score.empty{color:var(--ui-muted);cursor:default}
.math-tools .score span{font-size:1.25rem;line-height:1}
.score .van-icon{font-size:12px;color:var(--ui-accent)}
.score-history{max-height:16rem;overflow:auto;list-style:none;margin:0 0 10px;padding:0 12px;background:var(--ui-soft);border-radius:10px;font-size:.875rem;font-variant-numeric:tabular-nums}
.score-history li{display:flex;gap:4px 10px;flex-wrap:wrap;align-items:center;justify-content:space-between;min-height:44px;padding:6px 0;color:var(--ui-ink)}
.score-history li+li{border-top:1px solid var(--ui-line)}
.score-history li span:nth-child(2){color:var(--ui-muted)}
.math-tools :is(button,a):focus-visible{outline:3px solid var(--ui-accent);outline-offset:2px}
.math-tools .math-derivation-tools>.van-button:active,#math-video-list button:active{opacity:.7}
@media(hover:hover){.math-tools .math-derivation-tools>.van-button:not([aria-expanded=true]):hover,#math-video-list button:hover{color:var(--ui-accent);background:var(--ui-soft)}}
:global(body:has(.example-player[open])){overflow:hidden}
.example-player{width:100%;height:100vh;height:100dvh;max-width:none;max-height:none;margin:0;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);border:0;background:var(--ui-surface);color:var(--ui-ink)}
.example-player[open]{display:flex;flex-direction:column}
.example-player header{padding:4px 12px;border-bottom:1px solid var(--ui-line)}
.example-player header .van-button{border:0;color:var(--ui-accent);min-height:44px;padding:0 8px}
.example-player iframe{display:block;flex:1;width:100%;min-height:0;border:0}
.message{margin:auto;text-align:center;padding:16px}
@media(max-width:410px){#math-video-list{padding:0 10px}#math-video-list .play{gap:6px;font-size:.9375rem}#math-video-list .play .van-icon{font-size:22px}#math-video-list .number{white-space:nowrap}.score-history{padding:0 6px}.score-history li{column-gap:4px}}
@media(max-width:375px){#math-video-list .play{flex-direction:column;align-items:flex-start;justify-content:center;padding:9px 0;gap:2px;font-size:.875rem}#math-video-list .score{gap:3px;font-size:.875rem}}
@media(max-width:340px){#math-video-list{padding:0 8px}}
</style>
