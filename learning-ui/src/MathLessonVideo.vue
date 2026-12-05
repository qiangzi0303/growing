<script setup>
import {ref,onBeforeUnmount,onMounted} from 'vue';
import {Button} from 'vant';
import {isolatedMediaHtml} from './question-media-client.js';
const props=defineProps({lesson:{type:Object,required:true}});
const panel=ref(),frame=ref(),html=ref(''),loading=ref(false),error=ref(''),height=ref(460);
let request=null,alive=true;
function pause(){frame.value?.contentWindow?.postMessage({type:'math-lesson-control',event:'pause'},'*');}
function stop(){request?.abort();request=null;loading.value=false;html.value='';}
function hidden(){if(document.hidden)pause();}
function focus(){panel.value?.scrollIntoView({block:'start',behavior:'smooth'});panel.value?.focus({preventScroll:true});}
async function load(){
 stop();error.value='';loading.value=true;
 const current=new AbortController();request=current;
 const timeout=setTimeout(()=>current.abort(),60000);
 try{
  const response=await fetch(new URL(props.lesson.file,document.baseURI),{signal:current.signal});
  if(!response.ok)throw Error('视频暂时无法加载，请重试。');
  const text=await response.text();
  if(!alive||request!==current)return;
  if(!text.includes('math-lesson-embed'))throw Error('视频文件不完整，请重试。');
  html.value=isolatedMediaHtml(text);
 }catch(e){if(alive&&request===current)error.value=e.name==='AbortError'?'加载超时，请重试。':e.message;}
 finally{clearTimeout(timeout);if(request===current)loading.value=false;}
}
function message(e){
 if(e.source!==frame.value?.contentWindow||e.origin!=='null'||e.data?.type!=='math-lesson-embed'||e.data.nodeId!==props.lesson.id||e.data.version!==props.lesson.version)return;
 if(e.data.event==='resize'&&Number.isFinite(e.data.height))height.value=Math.max(260,Math.min(1400,e.data.height));
 if(e.data.event==='playing')window.dispatchEvent(new CustomEvent('duck:course-audio-start'));
}
onMounted(()=>{window.addEventListener('message',message);window.addEventListener('duck:stop-course-audio',pause);window.addEventListener('pagehide',stop);document.addEventListener('visibilitychange',hidden);});
onBeforeUnmount(()=>{alive=false;stop();window.removeEventListener('message',message);window.removeEventListener('duck:stop-course-audio',pause);window.removeEventListener('pagehide',stop);document.removeEventListener('visibilitychange',hidden);});
defineExpose({focus});
</script>
<template>
 <section ref="panel" class="math-lesson-video" tabindex="-1" aria-label="知识点视频讲解">
  <div v-if="!html" class="video-start">
   <span class="video-duration">{{Math.floor(lesson.duration/60)}}分{{Math.round(lesson.duration%60)}}秒 · 中文讲解</span>
   <Button type="primary" :loading="loading" loading-text="正在加载视频…" @click="load">{{error?'重新加载视频':'打开视频讲解'}}</Button>
  </div>
  <p v-if="error" role="alert">{{error}} 也可以先查看下方知识要点。</p>
  <iframe v-if="html" ref="frame" :srcdoc="html" sandbox="allow-scripts" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="no-referrer" :style="{height:height+'px'}" :title="lesson.title+'视频讲解'"/>
 </section>
</template>
<style scoped>
.math-lesson-video{margin:12px 0 20px;scroll-margin-top:16px}.video-start{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;min-height:220px;padding:24px;background:#f4f7fa;border:1px solid #dce4eb;border-radius:12px}.video-duration{color:#526578;font-size:14px}.math-lesson-video iframe{display:block;border:0;width:100%;border-radius:10px;background:#171b20}.math-lesson-video p{line-height:1.7}.math-lesson-video .van-button{min-height:44px}
</style>
