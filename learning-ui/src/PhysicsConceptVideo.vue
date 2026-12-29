<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue';
import {Button} from 'vant';
import {lookupPhysics,loadPhysics} from './physics-media-client.js';
import {isolatedMediaHtml} from './question-media-client.js';
import {lessonSpace,withLessonKeys} from './lesson-video-keys.js';
import {beginExamVoice,examVoiceScript,loadLocalExam} from './physics-exam-voice.js';

const props=defineProps({unitId:String,nodeId:String,title:String,localSrc:String});
const panel=ref(),frame=ref(),html=ref(''),height=ref(0),failed=ref(false);
let request,record,timer,deadline,storageKey;
const active=()=>record&&record.context.active?.()!==false;
const recorder=ref();
let endVoice;
function localReady(event){
 const doc=event.target.contentDocument;
 doc?.addEventListener('keydown',lessonSpace,true);
 loadLocalExam(doc,(port,remaining)=>startVoice(port,remaining,()=>doc===frame.value?.contentDocument));
}
function requestVoice(event){
 if(props.localSrc||event.data?.type!=='physics-exam-voice'||event.source!==frame.value?.contentWindow||
    event.origin!=='null'||!event.ports[0])return;
 const lesson=record,source=event.source;
 startVoice(event.ports[0],event.data.remaining,()=>source===frame.value?.contentWindow&&lesson===record&&active());
}
function startVoice(port,remaining,current){
 endVoice?.();
 endVoice=beginExamVoice(recorder.value,port,remaining,current);
}
function pause(){
 frame.value?.contentWindow?.postMessage({type:props.localSrc?'physics-video-control':'physics-lesson-control',action:'pause'},'*');
}
function dispose(){
 endVoice?.();
 clearTimeout(deadline);
 request?.abort();
 pause();
 request=record=null;
 html.value='';
 height.value=0;
}
function fail(){dispose();failed.value=true;}
async function load(){
 dispose();
 failed.value=false;
 const current=request=new AbortController();
 deadline=setTimeout(()=>{if(request===current)fail();},60000);
 try{
  const lesson=await lookupPhysics({...props,previewConcept:true});
  if(request!==current)return;
  if(!lesson||lesson.unitId!==props.unitId||lesson.nodeId!==props.nodeId)return fail();
  record=lesson;
  const source=await loadPhysics(lesson,'concept',current.signal);
  if(request!==current)return;
  if(!active())return fail();
  // The sandbox has no storage access. Only restore this account's draft for this exact media revision.
  storageKey='physics:end:'+JSON.stringify([lesson.context.studentId,props.unitId,props.nodeId,lesson.id]);
  let draft=null;
  try{draft=sessionStorage.getItem(storageKey);}catch{}
  const init='<script>window.__lessonDraft='+JSON.stringify(draft).replaceAll('<','\\u003c')+';<\/script>';
  html.value=isolatedMediaHtml(withLessonKeys(source.replace('</head>',()=>init+examVoiceScript()+'</head>')));
 }catch{if(request===current)fail();}
}
function message(e){
 const data=e.data;
 if(!frame.value||e.source!==frame.value.contentWindow||e.origin!=='null'||!active()
    ||data?.type!=='physics-lesson'||data.mode!=='concept'||data.nodeId!==props.nodeId
    ||data.contentHash!==record.contentHash||data.unitId&&data.unitId!==props.unitId)return;
 if(data.event==='ready')clearTimeout(deadline);
 if(data.event==='resize'&&Number.isFinite(data.height))height.value=Math.min(1800,Math.max(228,data.height));
 if(data.event==='playing')window.dispatchEvent(new CustomEvent('duck:course-audio-start'));
 if(data.event==='draft'&&typeof data.value==='string'&&data.value.length<=2000000){
  try{sessionStorage.setItem(storageKey,data.value);}catch{}
 }
}
function open(){
 panel.value?.scrollIntoView({block:'center'});
 panel.value?.focus({preventScroll:true});
 if(failed.value)load();
}
defineExpose({open});
onMounted(()=>{
 window.addEventListener('message',requestVoice);
 window.addEventListener('duck:stop-course-audio',pause);
 window.addEventListener('pagehide',pause);
 if(props.localSrc)return;
 window.addEventListener('message',message);
 timer=setInterval(()=>{if(record&&!active())fail();},400);
 load();
});
onBeforeUnmount(()=>{
 window.removeEventListener('message',requestVoice);
 dispose();
 clearInterval(timer);
 window.removeEventListener('message',message);
 window.removeEventListener('duck:stop-course-audio',pause);
 window.removeEventListener('pagehide',pause);
});
</script>

<template>
 <section ref="panel" class="physics-concept" tabindex="-1" aria-label="知识点视频">
  <span hidden><textarea/><component is="recall-voice" ref="recorder"/></span>
  <iframe v-if="localSrc" ref="frame" :title="title+' · 视频讲解'" :src="localSrc"
    @load="localReady"
    allow="microphone; fullscreen" allowfullscreen referrerpolicy="no-referrer"/>
  <iframe v-else-if="html" ref="frame" :title="title+' · 视频讲解'" :srcdoc="html"
    sandbox="allow-scripts" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="no-referrer"
    :style="height?{height:height+'px'}:{}"/>
  <div v-else-if="failed" role="alert">视频暂时无法播放。<Button @click="load">重新加载</Button></div>
  <div v-else role="status">正在加载视频…</div>
 </section>
</template>

<style scoped>
.physics-concept{container-type:inline-size;margin:20px 0;overflow:hidden;border-radius:10px;background:#0b1f36;color:#e8f1ff;scroll-margin:16px}
.physics-concept:focus-visible{outline:3px solid #38745c;outline-offset:3px}
.physics-concept iframe{width:100%;display:block;border:0;height:calc(56.25cqw + 88px)}
.physics-concept div{display:flex;align-items:center;justify-content:center;min-height:180px;gap:12px;flex-wrap:wrap}
.physics-concept button{min-height:44px}
</style>
