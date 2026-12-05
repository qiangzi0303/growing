<script setup>
import {onMounted,onBeforeUnmount,ref,watch} from 'vue';
import {Button,Popup} from 'vant';
import {usePopupFocus} from './popup-focus.js';
import {isolatedMediaHtml,mediaLabel,questionMediaClient} from './question-media-client.js';
const props=defineProps({record:Object,context:{type:String,default:'bank'},scope:{type:String,default:''}});
const busy=ref(false),error=ref(''),selected=ref(null),url=ref(''),html=ref('');
const popupFocus=usePopupFocus();
let request=null,sequence=0;
function close(){sequence++;request?.abort();request=null;busy.value=false;selected.value=null;error.value='';html.value='';if(url.value)URL.revokeObjectURL(url.value);url.value='';}
async function play(resource){
 if(!resource)return;
 close();error.value='';selected.value=resource;busy.value=true;
 const token=sequence;request=new AbortController();const controller=request,timeout=setTimeout(()=>controller.abort(),120000);
 try{
  const blob=await questionMediaClient.load(props.record,resource,{context:props.context,scope:props.scope,signal:request.signal});
  if(sequence!==token)return;
  if(resource.mime==='text/html'){
   const text=await blob.text();if(sequence!==token)return;if(props.record?.physics)window.dispatchEvent(new CustomEvent('duck:course-audio-start'));html.value=isolatedMediaHtml(text);
  }else url.value=URL.createObjectURL(blob);
 }catch(e){if(sequence===token)error.value=e.name==='AbortError'?'加载超时，请重试。':e.message||'讲解加载失败，请重试。';}
 finally{clearTimeout(timeout);if(sequence===token){busy.value=false;request=null;}}
}
watch(()=>props.record,()=>{close();error.value='';});
function stopPhysics(){if(props.record?.physics)close();}
function hidden(){if(document.hidden)stopPhysics();}
onMounted(()=>{window.addEventListener('duck:stop-course-audio',stopPhysics);window.addEventListener('pagehide',stopPhysics);document.addEventListener('visibilitychange',hidden);});
onBeforeUnmount(()=>{window.removeEventListener('duck:stop-course-audio',stopPhysics);window.removeEventListener('pagehide',stopPhysics);document.removeEventListener('visibilitychange',hidden);});
onBeforeUnmount(close);
</script>
<template>
 <div class="question-media">
  <div class="question-media-actions"><Button v-for="resource in record?.resources||[]" :key="resource.id" size="small" :loading="busy&&selected?.id===resource.id" @click="play(resource)">{{mediaLabel(resource.mode)}}</Button></div>
  <Popup v-bind="popupFocus('question-media',close)" :show="!!selected" @update:show="close" teleport="body" round class="question-media-player" role="dialog" aria-modal="true" aria-label="强化讲解">
   <div class="question-media-toolbar"><strong>{{selected?mediaLabel(selected.mode):'强化讲解'}}</strong><Button size="small" aria-label="关闭强化讲解" @click="close">关闭</Button></div>
   <p v-if="error" class="question-media-error" role="alert">{{error}} <Button size="small" @click="play(selected)">重试</Button></p>
   <p v-if="busy" role="status">正在加载讲解…</p>
   <video v-if="url" :src="url" controls playsinline preload="none" @error="error='视频暂时无法播放，请重试。'"/>
   <iframe v-if="html" :srcdoc="html" sandbox="allow-scripts" referrerpolicy="no-referrer" :title="mediaLabel(selected.mode)" allow="autoplay"/>
  </Popup>
 </div>
</template>
<style scoped>
.question-media{margin-top:16px}.question-media-actions{display:flex;gap:8px;flex-wrap:wrap}.question-media-actions .van-button,.question-media-toolbar .van-button{min-height:44px;color:#245a91}.question-media-player{display:flex;flex-direction:column;width:min(1200px,96vw);height:90vh;height:90dvh;max-height:none;overflow:hidden;background:#fff}.question-media-toolbar{display:flex;flex-shrink:0;align-items:center;justify-content:space-between;gap:12px;min-height:44px;padding:8px 16px;border-bottom:1px solid #dde5df}.question-media-player video{display:block;width:100%;flex:1;min-height:0;background:#111;object-fit:contain}.question-media-player iframe{display:block;width:100%;flex:1;min-height:0;border:0;background:#fff}.question-media-player>p{padding:0 16px}.question-media-error{color:#b42318;margin-top:12px;line-height:1.7}.question-media-error .van-button{margin-left:6px}@media(max-width:600px){.question-media-player{width:100vw;border-radius:12px 12px 0 0}}
</style>
