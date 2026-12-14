<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue';
import {Button,Icon} from 'vant';
import catalog from './math-lesson-video-catalog.json';
import {isolatedMediaHtml} from './question-media-client.js';

defineProps({derivationHref:{type:String,required:true}});
const videos=[18,22].map(number=>{
 const lesson=catalog.find(v=>v.unitId==='math-8a-01'&&v.id==='triangle-example-'+number);
 return lesson?.mediaId ? {...lesson,number} : null;
}).filter(Boolean);
const frame=ref(),scores=ref({});
const scoreKey=(studentId,video)=>'math-example-score-v1:'+studentId+':'+video.mediaId;
const validScore=value=>Number.isInteger(value)&&value>=0&&value<=100;
const face=points=>points<80?'😞':points>95?'😏':'😊';
// The isolated player computes the total. Only a completed report can replace the previous score.
const scoreBridge=`<script>
 new MutationObserver(()=>{
  if(mode==='report' && steps.every((_,i)=>done(i))){
   parent.postMessage({type:'math-example-complete',points:total()},'*');
  }
 }).observe(document.getElementById('summary'),{childList:true});
<\/script>`;
const expanded=ref(false),dialog=ref(),lesson=ref(null),html=ref(''),error=ref('');
let request,account;

function receiveScore(event){
 const video=lesson.value,points=event.data?.points;
 if(!video||!frame.value||event.source!==frame.value.contentWindow||event.origin!=='null'||
    event.data?.type!=='math-example-complete'||!validScore(points)||
    !account?.studentId||!account.active())return;
 scores.value[video.id]=points;
 try{localStorage.setItem(scoreKey(account.studentId,video),String(points));}
 catch{console.warn('无法在本机保留本轮视频得分');}
}
async function readScores(){
 const saved={};
 try{
  const context=await window.GrowingQuestionAttempts?.context?.();
  if(context?.studentId&&context.active()){
   for(const video of videos){
    const value=localStorage.getItem(scoreKey(context.studentId,video));
    if(value!==null&&value.trim()&&validScore(Number(value)))saved[video.id]=Number(value);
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
  <nav class="math-derivation-tools" aria-label="数学讲解">
   <Button tag="a" :href="derivationHref">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20 10 4l11 16H3Zm7-16v16m0-4h4v4"/></svg>模型推导
   </Button>
   <Button v-if="videos.length" :aria-expanded="expanded" aria-controls="math-video-list" @click="expanded=!expanded">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M10 8.5v7l5.5-3.5Z" fill="currentColor"/></svg>视频讲解
    <Icon :name="expanded?'arrow-up':'arrow-down'" aria-hidden="true"/>
   </Button>
  </nav>
  <div v-show="expanded" id="math-video-list">
   <button v-for="video in videos" :key="video.id" type="button" aria-haspopup="dialog" @click="open(video)">
    <span class="number">第{{video.number}}题</span>
    <span>{{video.title}}</span>
    <span v-if="validScore(scores[video.id])" class="score" :class="{low:scores[video.id]<80}">
     {{scores[video.id]}} 分 <span aria-hidden="true">{{face(scores[video.id])}}</span>
    </span>
    <span v-else class="score empty" aria-label="暂无得分">—</span>
    <Icon name="play-circle-o" aria-hidden="true"/>
   </button>
  </div>
  <dialog ref="dialog" class="example-player" :aria-label="lesson?.title" @cancel.prevent="close">
   <header><Button icon="arrow-left" autofocus @click="close">返回列表</Button></header>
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
#math-video-list button{display:grid;width:100%;grid-template-columns:auto minmax(0,1fr) auto auto;align-items:center;gap:14px;text-align:left;padding:14px 0;border:0;background:none;color:var(--ui-ink);font:inherit;font-weight:600;cursor:pointer}
#math-video-list button+button{border-top:1px solid var(--ui-line);border-radius:0}
#math-video-list .number{font-size:.875rem;color:var(--ui-accent);font-variant-numeric:tabular-nums}
#math-video-list .score{display:flex;align-items:center;gap:5px;font-size:.9375rem;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--ui-accent)}
#math-video-list .score.low{color:#bc2c26}
#math-video-list .score.empty{color:var(--ui-muted)}
#math-video-list .score span{font-size:1.25rem;line-height:1}
#math-video-list .van-icon{font-size:26px;color:var(--ui-accent)}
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
@media(max-width:375px){#math-video-list{padding:0 10px}#math-video-list button{gap:6px;font-size:.9375rem}#math-video-list .van-icon{font-size:22px}}
@media(max-width:340px){#math-video-list{padding:0 8px}#math-video-list button,#math-video-list .score{font-size:.875rem}#math-video-list .score{gap:3px}}
</style>
