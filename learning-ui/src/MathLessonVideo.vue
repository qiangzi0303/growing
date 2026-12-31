<script setup>
import {ref,onBeforeUnmount,onMounted} from 'vue';
import {Button} from 'vant';
import {isolatedMediaHtml} from './question-media-client.js';
import {withLessonKeys} from './lesson-video-keys.js';
import whiteboardControls from './math-whiteboard-controls.html?raw';
import {withWhiteboardControls} from './math-whiteboard.js';
import intro from './math-lesson-intro.html?raw';
const props=defineProps({lesson:{type:Object,required:true},opening:Object,examStorage:Object});
const examKey=()=>['growing-math-exam',props.lesson.unitId,props.lesson.id,props.lesson.examRevision].join(':');
const emit=defineEmits(['playing']);
const panel=ref(),frame=ref(),html=ref(''),error=ref(''),height=ref(0),expanded=ref(false);
let request=null,alive=true,previousOverflow='',whiteboard=false;
function fullscreen(value){
 if(expanded.value===value)return;
 if(value){previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';}
 else document.body.style.overflow=previousOverflow;
 expanded.value=value;
}
function escape(e){if(e.key==='Escape'&&expanded.value){fullscreen(false);frame.value?.contentWindow?.postMessage({type:'math-lesson-control',event:'exit-fullscreen'},'*');}}
function pause(){frame.value?.contentWindow?.postMessage({type:'math-lesson-control',event:'pause'},'*');}
function stop(){fullscreen(false);request?.abort();request=null;html.value='';height.value=0;}
function resume(){if(alive&&!html.value&&!request&&!error.value)load();}
function hidden(){if(document.hidden)pause();}
function focus(){panel.value?.scrollIntoView({block:'start',behavior:'smooth'});panel.value?.focus({preventScroll:true});}
async function load(){
 stop();error.value='';
 const current=new AbortController();request=current;
 const timeout=setTimeout(()=>current.abort(),60000);
 try{
  let text;
  if(props.lesson.mediaId){
   const context=await window.GrowingQuestionAttempts?.context?.();
   if(!alive||request!==current)return;
   if(!context?.mediaFile||context.active?.()===false)throw Error('请登录后观看知识点视频。');
   const blob=await context.mediaFile('/lesson-media/'+props.lesson.mediaId,{signal:current.signal});
   text=await blob.text();
   if(context.active?.()===false)throw Error('学习账号已切换。');
  }else{
   const response=await fetch(new URL(props.lesson.file,document.baseURI),{signal:current.signal});
   if(!response.ok)throw Error('视频暂时无法加载，请重试。');
   text=await response.text();
  }
  if(!alive||request!==current)return;
  if(!text.includes('math-lesson-embed'))throw Error('视频文件不完整，请重试。');
  whiteboard=text.includes('SV.preview(LESSON)')&&text.includes('window.lessonVideo');
  if(whiteboard)text=withWhiteboardControls(text,whiteboardControls);
  if(whiteboard&&props.opening){
   const {section,question,formula,lead,graph}=props.opening;
   const data=JSON.stringify({section,question,formula,lead,graph}).replaceAll('<','\\u003c');
   text=text.replace('</body>',()=>intro.replace('__INTRO_DATA__',()=>data)+'</body>');
  }
  if(props.lesson.examRevision){
   let draft=null;
   try{draft=props.examStorage?.getItem(examKey())||null;}catch{ /* Storage can be disabled. */ }
   text=text.replace('__MATH_EXAM_DRAFT__',()=>JSON.stringify(draft).replaceAll('<','\\u003c'));
  }
  html.value=isolatedMediaHtml(withLessonKeys(text));
 }catch(e){if(alive&&request===current)error.value=e.name==='AbortError'?'视频加载超时。':'视频暂时无法播放。';}
 finally{clearTimeout(timeout);if(request===current)request=null;}
}
function message(e){
 if(e.source!==frame.value?.contentWindow||e.origin!=='null'||e.data?.type!=='math-lesson-embed'||e.data.nodeId!==props.lesson.id||e.data.version!==props.lesson.version)return;
 // The original embed adds 24px of space below its chapter buttons.
 if(e.data.event==='resize'&&Number.isFinite(e.data.height))height.value=Math.max(whiteboard?160:260,Math.min(10000,e.data.height-(whiteboard?24:0)));
 if(e.data.event==='playing'){emit('playing');window.dispatchEvent(new CustomEvent('duck:course-audio-start'));}
 if(e.data.event==='fullscreen'&&typeof e.data.active==='boolean')fullscreen(e.data.active);
 if(e.data.event==='exam-save'&&props.lesson.examRevision&&typeof e.data.draft==='string'&&e.data.draft.length<=65536){
  try{props.examStorage?.setItem(examKey(),e.data.draft);}catch{ /* The frame retains the current attempt. */ }
 }
}
onMounted(()=>{
 window.addEventListener('message',message);window.addEventListener('keydown',escape);
 window.addEventListener('duck:stop-course-audio',pause);document.addEventListener('visibilitychange',hidden);
 window.addEventListener('pagehide',stop);window.addEventListener('pageshow',resume);
 load();
});
onBeforeUnmount(()=>{
 alive=false;stop();
 window.removeEventListener('message',message);window.removeEventListener('keydown',escape);
 window.removeEventListener('duck:stop-course-audio',pause);document.removeEventListener('visibilitychange',hidden);
 window.removeEventListener('pagehide',stop);window.removeEventListener('pageshow',resume);
});
defineExpose({focus,pause});
</script>
<template>
 <section ref="panel" class="math-lesson-video" tabindex="-1" aria-label="知识点视频讲解">
  <iframe v-if="html" ref="frame" :srcdoc="html" :class="{'video-fullscreen':expanded}" sandbox="allow-scripts" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="no-referrer" :style="height?{height:height+'px'}:{}" :title="lesson.title+'视频讲解'"/>
  <div v-else-if="error" role="alert">{{error}} <Button @click="load">重新加载视频</Button></div>
  <div v-else role="status">正在加载视频…</div>
 </section>
</template>
<style scoped>
.math-lesson-video{margin:20px 0;scroll-margin-top:16px}
.math-lesson-video iframe,.math-lesson-video>div{width:100%;border-radius:10px;background:#141518;color:white}
.math-lesson-video iframe{display:block;border:0;height:460px}
.math-lesson-video>div{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:12px;min-height:180px;aspect-ratio:16/9}
.math-lesson-video .van-button{min-height:44px}
.math-lesson-video iframe.video-fullscreen{position:fixed;inset:0;z-index:10000;width:100vw;height:100vh!important;height:100dvh!important;border-radius:0}
</style>
