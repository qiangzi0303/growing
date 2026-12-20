<script setup>
import {computed,nextTick,onBeforeUnmount,onMounted,ref,watch} from 'vue';
import './unit-chat.css';
import 'katex/dist/katex.min.css';
import {recallHtml} from './recall-formula';

const props=defineProps({
  topic:String, prompt:String, draft:{type:String,default:''}, busy:Boolean, spokenMath:Boolean,
  attempts:{type:Array,default:()=>[]}, limit:{type:Number,default:5000},
  minimum:{type:Number,default:5}, message:String, submitLabel:{type:String,default:'AI评分'},
  title:{type:String,default:'费曼复述'}, inputLabel:{type:String,default:'你的复述'},
  placeholder:{type:String,default:'说说你的理解…'}, conversationKey:[String,Number]
});
const emit=defineEmits(['edit','grade','cancel','dictating']);
const interim=ref('');
const answer=computed({get:()=>props.draft+interim.value,set:value=>emit('edit',value)});
const display=text=>recallHtml(text,props.spokenMath);
const history=computed(()=>props.attempts.map(turn=>({
  ...turn,answerHtml:display(turn.answer),feedbackHtml:display(turn.feedback),
  issues:[...(turn.criticalErrors||[]),...(turn.gaps||[])].map(display)
})));
const preview=computed(()=>{
  const html=display(answer.value);
  return html.includes('class="katex"') ? html : '';
});
let confirmed='';
function updateInterim(event){
  const el=field.value;
  if(!el) return;
  // Clear the provisional suffix synchronously before the control appends a final sentence.
  if(!interim.value) confirmed=el.value;
  if(interim.value&&!event.detail) el.value=confirmed;
  interim.value=event.detail.slice(0,Math.max(0,props.limit-confirmed.length));
  el.readOnly=!!interim.value;
}
const active=ref(false), field=ref(), thread=ref(), warning=ref(''), previewBox=ref();
watch(active,value=>emit('dictating',value));
watch(preview,()=>{
  const box=previewBox.value;
  if(box && (active.value || field.value?.selectionEnd===answer.value.length)) box.scrollTop=box.scrollHeight;
},{flush:'post'});
let frame, observer, following=true;
function resize(){
  if(frame==null) frame=requestAnimationFrame(fitField);
}
onBeforeUnmount(()=>{cancelAnimationFrame(frame);observer?.disconnect();});
function fitField(){
  frame=null;
  const el=field.value;
  if (!el) return;
  el.style.height='auto';
  el.style.height=el.scrollHeight+'px';
  if(active.value) el.scrollTop=el.scrollHeight;
}
function tail(){
  const el=thread.value;
  if (!el) return;
  following=true;
  const reply=el.querySelector('.uc-turn:last-child .uc-assistant');
  el.scrollTop=reply ? el.scrollTop+reply.getBoundingClientRect().top-el.getBoundingClientRect().top-12 : el.scrollHeight;
}
onMounted(()=>{
  resize();tail();
  if(props.conversationKey==null||typeof ResizeObserver==='undefined')return;
  const el=thread.value;
  el.addEventListener('scroll',()=>{following=el.scrollHeight-el.clientHeight-el.scrollTop<24;},{passive:true});
  observer=new ResizeObserver(()=>{if(following)tail();});
  observer.observe(el);
});
watch(()=>props.conversationKey,()=>nextTick(tail));
watch(answer,resize,{flush:'post'});
watch(()=>props.draft,()=>{warning.value=''});
watch(()=>[props.attempts.at(-1)?.at,props.busy],([at,busy],[previous,wasBusy])=>{
  if (at!==previous||busy!==wasBusy) nextTick(tail);
});
function send(){
  if (active.value||props.busy) return;
  if (answer.value.trim().length<props.minimum){
    warning.value='请至少写下 '+props.minimum+' 个字再提交。';
    field.value?.focus();
    return;
  }
  warning.value='';
  emit('grade');
}
function onKey(e){
  if(e.key!=='Enter'||e.shiftKey||e.isComposing||e.keyCode===229) return;
  e.preventDefault();
  send();
}
</script>

<template>
 <section class="unit-chat unit-chat-wide recall-chat" :aria-label="title">
  <div class="uc-main">
   <header class="uc-header"><slot name="header"><h2>{{title}}</h2></slot></header>
   <div class="uc-conversation" ref="thread" :aria-label="$slots.conversation?title+'对话':'历史复述记录'">
    <div class="uc-thread">
     <slot name="conversation" :display="display">
     <div v-if="!attempts.length&&!busy" class="uc-empty">
      <span class="uc-brand">逆流 AI</span>
      <h2>用自己的话讲清楚</h2>
      <p>{{prompt}}</p>
     </div>
     <article v-for="(turn,i) in history" :key="turn.at||i" class="uc-turn">
      <p v-if="turn.at" class="uc-date">{{new Date(turn.at).toLocaleString('zh-CN',{month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'})}}</p>
      <div class="uc-user"><div class="uc-bubble" v-html="turn.answerHtml"/></div>
      <div class="uc-assistant">
       <div class="uc-assistant-label">逆流 AI</div>
       <slot v-if="i===attempts.length-1 && $slots.feedback" name="feedback"/>
       <template v-else>
        <strong>{{ turn.score }} / 10</strong>
        <div v-html="turn.feedbackHtml"/>
        <ul v-if="turn.issues.length"><li v-for="(item,j) in turn.issues" :key="j" v-html="item"/></ul>
       </template>
      </div>
     </article>
     <template v-if="busy">
      <div class="uc-user"><div class="uc-bubble" v-html="display(draft)"/></div>
      <p role="status">正在评分…</p>
     </template>
     </slot>
    </div>
   </div>
   <footer class="uc-composer-region">
    <slot name="footer">
    <div class="uc-composer-wrap">
     <p class="uc-context">{{topic}}</p>
     <p v-if="warning||(!busy&&message)" role="status" class="uc-notice">{{warning||message}}</p>
     <form class="uc-composer" @submit.prevent="send">
      <div v-if="preview" ref="previewBox" class="recall-preview" role="region" aria-label="公式预览" v-html="preview"/>
      <textarea id="recall-content" ref="field" v-model="answer" rows="2" :aria-label="inputLabel" :placeholder="placeholder" :disabled="busy" :maxlength="limit" @keydown="onKey"/>
      <component is="recall-voice" :disabled="busy||undefined" :data-limit="limit" @interim.prevent="updateInterim" @dictating="active=$event.detail"/>
      <button v-if="busy" type="button" class="uc-send" aria-label="取消等待" title="取消等待" @click="emit('cancel')">
       <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
      </button>
      <button v-else-if="answer.trim()&&!active" type="submit" class="uc-send" :aria-label="submitLabel" :title="submitLabel">
       <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 10.5 22 2 16 22 10 14.5 18.5 5.5 7.5 13z"/></svg>
      </button>
     </form>
    </div>
    </slot>
   </footer>
  </div>
 </section>
</template>

<style>
.unit-chat.recall-chat{height:clamp(380px,63dvh,680px);margin:16px auto 0;max-width:900px}
.recall-chat .uc-header{min-height:56px;justify-content:center}
.recall-chat .uc-header h2{margin:0;font-size:1.0625rem}
.recall-chat .uc-empty{padding:clamp(10px,6vh,80px) 0 12px}
.recall-chat .uc-empty h2{font-size:1.25rem;margin:10px 0}
.recall-chat .uc-empty p{margin:0 auto;max-width:38em;color:var(--uc-secondary);line-height:1.65}
.recall-chat .uc-assistant{overflow-wrap:anywhere;padding:0}
.recall-chat .uc-bubble{color:var(--uc-ink);max-width:100%}
.recall-chat .uc-composer{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;min-width:0}
.recall-chat .uc-composer textarea{grid-column:1/-1;min-width:0;min-height:54px;margin:0;box-shadow:none;border:0;background:transparent;padding:0 5px;font-size:1rem;line-height:1.5}
.recall-chat .uc-composer recall-voice{min-width:0;margin:0}
.recall-chat .uc-composer .uc-send{grid-column:2;min-width:46px;min-height:46px;background:#24644c}
.recall-chat .uc-composer-region{padding:10px clamp(12px,3vw,26px) 16px}
.recall-chat .uc-context{font-size:.8125rem;margin:0 4px 8px;color:var(--uc-secondary)}
.recall-chat .uc-notice{font-size:.875rem}
.recall-chat .recall-preview{grid-column:1/-1;padding:2px 6px 8px;margin:0 0 6px;border-bottom:1px solid var(--uc-line);max-height:100px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere}
.recall-chat .uc-composer:has(.recall-preview) textarea{max-height:clamp(54px,9dvh,72px)}
.recall-chat .uc-composer:has(.recall-preview) .recall-preview{max-height:clamp(45px,11dvh,100px)}
.unit-chat :is(.uc-bubble,.uc-assistant,.recall-preview) .katex-display{margin:.45em 0;max-width:100%;overflow-x:auto;overflow-y:hidden;padding:4px 0}
.unit-chat :is(.uc-bubble,.uc-assistant,.recall-preview) .katex{white-space:normal;font-size:1.1em}
.unit-chat .uc-bubble{min-width:0;overflow-x:auto}
.recall-chat .uc-assistant{min-width:0;overflow-x:auto}
.recall-chat .uc-composer-region:has(.recall-preview){max-height:65%}
@media(max-height:740px){
  .unit-chat.recall-chat{height:clamp(420px,76dvh,555px)}
  .recall-chat .uc-empty{padding:4px 0}
  .recall-chat .uc-composer-region{padding:6px 10px 10px}
  .recall-chat .uc-composer:has(.recall-preview) .recall-preview{max-height:58px}
}
</style>
