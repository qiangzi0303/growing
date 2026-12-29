<script setup>
import {computed,ref,shallowRef,watch,nextTick,onBeforeUnmount,onMounted} from 'vue';
import {Button} from 'vant';
import {hasPhysicsLesson,lookupPhysics,refreshPhysicsState,submitPhysics,loadPhysics} from './physics-media-client.js';
import {isolatedMediaHtml} from './question-media-client.js';
const props=defineProps({unitId:String,nodeId:String,question:Object,solutionOnly:Boolean});
const emit=defineEmits(['ready','recall']);
const record=shallowRef(null),error=ref(''),loading=ref(false),busy=ref(false),html=ref(''),mode=ref('concept'),answer=ref(null),feedback=ref(''),judgment=ref(),frame=ref(),panel=ref(),height=ref(480);
const discovering=ref(false);
const lessonAvailable=computed(()=>!props.question&&hasPhysicsLesson(props.unitId,props.nodeId));
let sequence=0,controller=null,alive=true,timer,pending=null,focusPending=false,discovery=null,openSequence=0;
const valid=r=>alive&&r?.context.active?.()!==false;
function destroyPlayer(){controller?.abort();controller=null;html.value='';loading.value=false;}
function discover(){
 const request=discoverRecord();discovery=request;
 request.finally(()=>{if(discovery===request)discovery=null;});
 return request;
}
async function discoverRecord(){
 const token=++sequence;destroyPlayer();record.value=null;judgment.value=undefined;feedback.value='';answer.value=null;error.value='';emit('ready',false);
 discovering.value=true;let timeout;
 try{
  const r=await Promise.race([lookupPhysics(props),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('视频服务连接超时，请重试。')),20000);})]);
  if(!alive||token!==sequence)return;
  record.value=r;emit('ready',!!r);
  if(!r)error.value='当前学习身份未取得本知识点的视频资源，请重试。';
  if(r?.state.lastAnswer!=null)answer.value=r.question.type==='choice'?Number(r.state.lastAnswer):r.state.lastAnswer;
  if(r&&lessonAvailable.value){
   const current=()=>valid(r)&&token===sequence&&record.value===r&&!busy.value;
   refreshPhysicsState(r,current).then(next=>{
    if(!next||!current())return;
    record.value=next;
    if(answer.value===null&&next.state.lastAnswer!=null)answer.value=next.question.type==='choice'?Number(next.state.lastAnswer):next.state.lastAnswer;
   }).catch(e=>console.warn('Physics practice state unavailable',e.name));
  }
  if(focusPending){await nextTick();focus();}
 }
 catch(e){if(alive&&token===sequence)error.value=e.message;}
 finally{clearTimeout(timeout);if(alive&&token===sequence)discovering.value=false;}
}
async function play(next){
 const r=record.value;if(!r||!valid(r)||next==='solution'&&!r.state.unlocked)return;
 destroyPlayer();mode.value=next;error.value='';loading.value=true;controller=new AbortController();const request=controller,token=sequence;
 const timeout=setTimeout(()=>request.abort(),120000);
 try{const text=await loadPhysics(r,next,request.signal);if(!valid(r)||token!==sequence||controller!==request)return;window.dispatchEvent(new CustomEvent('duck:course-audio-start'));html.value=isolatedMediaHtml(text);}
 catch(e){if(valid(r)&&controller===request)error.value=e.name==='AbortError'?'加载超时，请重试。':e.message;}
 finally{clearTimeout(timeout);if(controller===request)loading.value=false;}
}
async function submit(){
 if(busy.value||!record.value)return;
 if(answer.value===null||String(answer.value).trim()===''){judgment.value=undefined;feedback.value='请先作答，再提交。';return;}
 const r=record.value,token=sequence;busy.value=true;error.value='';destroyPlayer();
 if(!pending||pending.answer!==answer.value)pending={id:crypto.randomUUID(),answer:answer.value};
 try{const updated=await submitPhysics(r,pending.answer,pending.id);if(!valid(r)||token!==sequence)return;record.value=updated;pending=null;judgment.value=updated.submitted?updated.verdict:undefined;feedback.value=!updated.submitted?'这份答案已提交，未重复计次。':updated.verdict==='correct'?'答对了，精讲已解锁。':updated.state.unlocked?'本次答错，精讲已解锁。':'本次答错，请再检查变化前后的状态和题目条件。';}
 catch(e){if(valid(r)&&token===sequence)error.value=e.message;}
 finally{if(token===sequence)busy.value=false;}
}
function focus(){focusPending=!panel.value;panel.value?.scrollIntoView({block:'start',behavior:'smooth'});panel.value?.focus({preventScroll:true});}
async function open(){
 const ticket=++openSequence;focus();
 if(!record.value)await(discovery||discover());
 if(!alive||ticket!==openSequence)return;
 await nextTick();focus();
 if(record.value&&!props.solutionOnly&&!(html.value&&mode.value==='concept'))await play('concept');
}
defineExpose({focus,open,ready:()=>!!record.value});
function stop(){openSequence++;destroyPlayer();}
function hidden(){if(document.hidden)stop();}
function message(e){const r=record.value;if(e.source!==frame.value?.contentWindow||e.origin!=='null'||!r||e.data?.type!=='physics-lesson'||e.data.nodeId!==r.nodeId||e.data.contentHash!==r.contentHash||e.data.mode!==mode.value)return;
 if(e.data.event==='resize'&&Number.isFinite(e.data.height))height.value=Math.max(320,Math.min(1800,e.data.height));
 if(e.data.event==='playing')window.dispatchEvent(new CustomEvent('duck:course-audio-start'));
}
watch(()=>[props.unitId,props.nodeId,props.question?.id,props.question?.prompt],()=>{pending=null;busy.value=false;discover();},{immediate:true});
onMounted(()=>{timer=setInterval(()=>{if(record.value&&!valid(record.value)){sequence++;stop();record.value=null;emit('ready',false);}},400);window.addEventListener('duck:stop-course-audio',stop);document.addEventListener('visibilitychange',hidden);window.addEventListener('message',message);window.addEventListener('pagehide',stop);});
onBeforeUnmount(()=>{alive=false;sequence++;clearInterval(timer);stop();window.removeEventListener('duck:stop-course-audio',stop);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('message',message);window.removeEventListener('pagehide',stop);});
</script>
<template>
 <section v-if="record||lessonAvailable" ref="panel" tabindex="-1" class="physics-lesson-media" aria-label="知识点视频讲练" :aria-busy="discovering||loading">
  <template v-if="!record">
   <h3>概念视频</h3>
   <p v-if="discovering" role="status">正在连接视频服务…</p>
   <p v-else role="alert">{{error||'视频暂未读取，请重试。'}} <Button size="small" @click="open">重试</Button></p>
  </template>
  <template v-else>
  <nav aria-label="视频讲练步骤"><Button v-if="!solutionOnly" @click="play('concept')">概念视频</Button><Button v-if="!solutionOnly" @click="destroyPlayer();mode='question'">做一道题</Button><Button :disabled="!record.state.unlocked" @click="play('solution')">{{record.state.unlocked?'观看精讲':'精讲待解锁'}}</Button><Button v-if="!solutionOnly" @click="destroyPlayer();emit('recall')">自己复述</Button></nav>
  <p v-if="!html&&!loading&&mode==='concept'&&!solutionOnly">先看概念，再用一道题检验理解。</p>
  <p v-if="loading" role="status">正在加载讲解…</p>
  <iframe v-if="html" ref="frame" :srcdoc="html" sandbox="allow-scripts" allow="autoplay; fullscreen" referrerpolicy="no-referrer" :style="{height:height+'px'}" :title="mode==='concept'?'概念视频':'题目精讲'"/>
  <form v-if="mode==='question'&&!solutionOnly" @submit.prevent="submit">
   <p class="question">{{record.question.prompt}}</p><div v-if="record.question.diagram" class="figure" v-html="record.question.diagram"/>
   <fieldset v-if="record.question.type==='choice'"><legend>选择答案</legend><label v-for="(option,i) in record.question.options" :key="i"><input v-model="answer" type="radio" :name="record.id" :value="i" :disabled="busy">{{'ABCDEFGH'[i]}}. {{option}}</label></fieldset>
   <label v-else class="fill">按顺序填写，各空用分号分隔<input v-model="answer" :disabled="busy" maxlength="2000" autocomplete="off"></label>
   <Button native-type="submit" type="primary" :loading="busy">提交答案</Button><p role="status" :data-judgment="judgment">{{feedback}}</p>
   <p>有效错误 {{record.state.wrongCount}} 次。答对或第二次有效错误后，可观看精讲。</p>
   <p v-if="record.state.unlocked">答案：{{record.question.type==='choice'?'ABCDEFGH'[record.answer]:record.answer}}</p>
  </form>
  <p v-if="solutionOnly&&!record.state.unlocked">精讲尚未解锁，请完成当前题目的有效提交。<Button size="small" @click="discover">刷新状态</Button></p>
  <p v-if="error" role="alert">{{error}} <Button size="small" @click="play(mode==='solution'?'solution':'concept')">重试加载</Button></p>
  </template>
 </section>
 <template v-else><slot/><p v-if="error" class="media-retry" role="status">视频暂未读取。<Button size="small" @click="discover">重试</Button></p></template>
</template>
<style scoped>
.physics-lesson-media{margin:20px 0;padding:16px;border:1px solid #d6e1e8;border-radius:10px;background:#f7fafc;color:#213c50;scroll-margin-top:16px}.physics-lesson-media nav{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.physics-lesson-media .van-button{min-height:44px}.physics-lesson-media iframe{display:block;width:100%;border:0;background:#0b1f36;border-radius:6px}.question{white-space:pre-wrap;line-height:1.9}.figure :deep(img){max-width:100%;height:auto}.physics-lesson-media fieldset{border:0;margin:0 0 16px;padding:0}.physics-lesson-media fieldset label{display:flex;gap:10px;align-items:flex-start;min-height:44px;padding:12px 4px;line-height:1.7}.physics-lesson-media input[type=radio]{margin-top:6px;flex:none}.fill{display:grid;gap:8px;margin-bottom:16px}.fill input{min-height:44px;border:1px solid #9daebc;border-radius:6px;padding:8px;min-width:0;width:100%;box-sizing:border-box;font:inherit}.physics-lesson-media p{line-height:1.8}.media-retry{font-size:13px;color:#576772}@media(max-width:600px){.physics-lesson-media{padding:10px;margin:16px 0}}
</style>
