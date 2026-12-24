<script setup>
import {computed,onBeforeUnmount,ref,watch} from 'vue';
import {proofFilms} from './pythagoras-chapter.js';
const props=defineProps({lesson:Object});
const emit=defineEmits(['open']);
const box=ref(),player=ref(),opened=ref(false),selected=ref(props.lesson.models[0]);
const source=computed(()=>'math-lesson-videos/math-8a-03/'+selected.value);
const clip=ref();
// A local asset server may ignore Range. Buffer only the selected short clip
// so native seeking works across the entire timeline even on that server.
watch([opened,source],async ([visible,path],previous,cleanup)=>{
 clip.value=undefined;
 if(!visible)return;
 const request=new AbortController();
 let url;
 cleanup(()=>{
  request.abort();
  if(url)URL.revokeObjectURL(url);
 });
 const file=path+'.mp4';
 try{
  const response=await fetch(file,{signal:request.signal});
  if(!response.ok)throw Error('视频暂不可用');
  const blob=await response.blob();
  if(request.signal.aborted)return;
  url=URL.createObjectURL(blob);
  clip.value=url;
 }catch{
  if(!request.signal.aborted)clip.value=file;
 }
});
function pause(){player.value?.pause();}
function choose(id){
 if(id===selected.value)return;
 pause();
 selected.value=id;
}
function toggle(event){
 opened.value=event.target.open;
 if(opened.value)emit('open');
 else pause();
}
function close(){
 pause();
 if(box.value)box.value.open=false;
}
function hide(){if(document.hidden)pause();}
document.addEventListener('visibilitychange',hide);
onBeforeUnmount(()=>{pause();document.removeEventListener('visibilitychange',hide);});
defineExpose({close});
</script>
<template>
 <details class="models" ref="box" @toggle="toggle">
  <summary>动手推导</summary>
  <template v-if="opened">
   <nav aria-label="选择推导视频">
    <button v-for="id in lesson.models" :key="id" type="button" :aria-pressed="selected===id" @click="choose(id)">{{proofFilms[id]}}</button>
   </nav>
   <video ref="player" :key="selected" :src="clip" :poster="source+'.webp'"
     :aria-label="proofFilms[selected]+'推导视频'" controls playsinline preload="metadata" @play="emit('open')"/>
  </template>
 </details>
</template>
<style scoped>
.models{margin:16px 0;line-height:1.7;color:#183b44;border-block:1px solid #d4e3e5}
summary{font-weight:650;cursor:pointer;padding:13px 0;color:#115c68}
nav{display:flex;gap:4px;margin:0 0 12px}
button{font:inherit;min-height:44px;border:0;padding:6px 12px;border-radius:10px;color:#25505b;background:#edf4f5;cursor:pointer}
button[aria-pressed=true]{background:#116573;color:white}
video{display:block;width:100%;aspect-ratio:16/9;object-fit:contain;background:#1b2129;border-radius:10px;margin-bottom:16px}
@media(max-width:520px){button{flex:1;padding:4px 2px;font-size:14px}}
</style>
