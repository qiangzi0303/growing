<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,onMounted,ref,watch} from 'vue';
import {Popup,showImagePreview} from 'vant';
import 'vant/es/popup/style';
import 'vant/es/image-preview/style';
import 'katex/dist/katex.min.css';
import {usePopupFocus} from './popup-focus.js';
import {createUnitChat,prepareImage,type ChatOptions,type Turn} from './unit-chat';
import {chatMarkdown} from './unit-chat-markdown';
import {recallHtml} from './recall-formula';
import './unit-chat.css';
const props=defineProps<{unit:string;title:string;subject:string;context:string;options?:ChatOptions}>();
const emit=defineEmits<{close:[]}>();
const revision=ref(0),historyOpen=ref(false),sidebar=ref(true),uploading=ref(false),uploadError=ref(''),input=ref<HTMLTextAreaElement>(),scroll=ref<HTMLElement>(),fileInput=ref<HTMLInputElement>(),cameraInput=ref<HTMLInputElement>();
const chat=createUnitChat(props.unit,props.options||{storage:window.localStorage,active:()=>true},()=>{revision.value++;});
const state=computed(()=>{revision.value;return {...chat.state,turns:[...chat.state.turns]};});
const formatted=new Map<string,{source:string;html:string}>();
const rendered=computed(()=>state.value.turns.map(turn=>{let item=formatted.get(turn.id);if(!item||item.source!==turn.answer){item={source:turn.answer,html:chatMarkdown(turn.answer)};formatted.set(turn.id,item);}return {...turn,html:item.html};}));
const latest=ref(true),selected=ref(''),announcement=ref(''),popupFocus=usePopupFocus(),root=ref<HTMLElement>();
let stopped=false;const trigger=document.activeElement as HTMLElement|null;
const mobile=ref(window.matchMedia('(max-width:760px)').matches);
const media=window.matchMedia('(max-width:760px)');
const resize=()=>mobile.value=media.matches;
function observeScroll(){const el=scroll.value;if(el)latest.value=el.scrollHeight-el.scrollTop-el.clientHeight<80;}
async function bottom(){await nextTick();scroll.value?.scrollTo({top:scroll.value.scrollHeight,behavior:'instant'});latest.value=true;}
async function send(){uploadError.value='';latest.value=true;const running=chat.send(props.context);bottom();await running;announcement.value=chat.state.notice||'回答已完成';if(latest.value)bottom();}
async function retry(turn:Turn){latest.value=true;await chat.retry(chat.state.turns.find(x=>x.id===turn.id)!);announcement.value=chat.state.notice||'回答已完成';}
async function older(){const el=scroll.value,height=el?.scrollHeight||0;chat.loadMore();await nextTick();if(el)el.scrollTop+=el.scrollHeight-height;}
async function jump(id:string){selected.value=id;historyOpen.value=false;await nextTick();const entry=root.value?.querySelector<HTMLElement>('[data-turn="'+id+'"]'),container=scroll.value;if(entry&&container)container.scrollTop+=entry.getBoundingClientRect().top-container.getBoundingClientRect().top;}
function toggleHistory(){if(mobile.value)historyOpen.value=true;else sidebar.value=!sidebar.value;}
function edit(event:Event){chat.draft((event.target as HTMLTextAreaElement).value);}
async function attach(event:Event){
 const target=event.target as HTMLInputElement,files=Array.from(target.files||[]);target.value='';uploadError.value='';
 if(files.length+state.value.draft.images.length>4){uploadError.value='每次最多添加 4 张图片。';return;}
 uploading.value=true;
 try{const attachments=[];for(const file of files)attachments.push(await prepareImage(file));if(!stopped)chat.draft(state.value.draft.text,[...state.value.draft.images,...attachments]);}
 catch(error){uploadError.value=error instanceof Error?error.message:'图片读取失败。';}finally{uploading.value=false;}
}
function preview(images:{data:string}[],index:number){showImagePreview({images:images.map(x=>x.data),startPosition:index,closeable:true});}
async function copy(text:string){try{await navigator.clipboard.writeText(text);announcement.value='已复制回答';}catch{announcement.value='复制失败，请选择回答文字手动复制。';}}
function keydown(event:KeyboardEvent){
 if(event.key!=='Enter'||event.isComposing||event.keyCode===229)return;
 if(event.ctrlKey||event.metaKey){
  event.preventDefault();if(state.value.busy||state.value.blocked)return;
  const field=event.currentTarget as HTMLTextAreaElement;
  if(field.value.length-(field.selectionEnd-field.selectionStart)>=field.maxLength)return;
  field.setRangeText('\n',field.selectionStart,field.selectionEnd,'end');chat.draft(field.value);return;
 }
 if(event.shiftKey||event.altKey)return;
 event.preventDefault();if(!event.repeat&&!uploading.value&&!state.value.busy&&!state.value.blocked)void send();
}
function escapeHistory(event:KeyboardEvent){if(event.key==='Escape'&&historyOpen.value){event.preventDefault();historyOpen.value=false;}}
// Stream updates follow the tail only while the reader is already there.
watch(()=>state.value.turns.at(-1)?.answer,()=>{if(latest.value)bottom();});
onMounted(()=>{media.addEventListener('change',resize);document.addEventListener('keydown',escapeHistory);input.value?.focus({preventScroll:true});bottom();});
onBeforeUnmount(()=>{stopped=true;media.removeEventListener('change',resize);document.removeEventListener('keydown',escapeHistory);chat.dispose();if(trigger?.isConnected)trigger.focus({preventScroll:true});});
const date=(at:number)=>new Date(at).toLocaleDateString('zh-CN',{month:'long',day:'numeric'});
</script>
<template>
  <section ref="root" class="unit-chat" :class="{'unit-chat-wide':!sidebar||mobile}" aria-label="单元答疑">
   <aside v-if="sidebar&&!mobile" class="uc-sidebar" aria-label="本单元历史">
    <div class="uc-brand">逆流 <span>AI</span></div><p class="uc-subject">{{subject}}</p><h2>{{title}}</h2>
    <h3>本单元历史</h3><p v-if="!state.turns.length" class="uc-muted">还没有提问</p>
    <button v-if="state.hasOlder" class="uc-history" @click="older">加载更早的问题</button>
    <button v-for="turn in state.turns" :key="turn.id" class="uc-history" :class="{'uc-selected':selected===turn.id}" :aria-current="selected===turn.id?'true':undefined" @click="jump(turn.id)"><span>{{turn.question||'图片提问'}}</span><small>{{date(turn.at)}}</small></button>
   </aside>
   <div class="uc-main">
    <header class="uc-header"><div><h2>我有疑问</h2></div><button class="uc-icon uc-history-toggle" aria-label="查看单元历史" :aria-expanded="mobile?historyOpen:sidebar" @click="toggleHistory"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16m4-10h4m-4 4h4"/></svg></button><button class="uc-icon" aria-label="收起答疑" @click="emit('close')">×</button></header>
    <div ref="scroll" class="uc-conversation" @scroll="observeScroll">
     <div class="uc-thread">
      <button v-if="state.hasOlder" class="uc-load" @click="older">加载更早的对话</button>
      <div v-if="!state.turns.length" class="uc-empty"><span class="uc-brand">逆流 AI</span><h2>哪里还没弄明白？</h2><p>写下问题，或拍下题目。我们一步一步来。</p></div>
      <article v-for="turn in rendered" :key="turn.id" :data-turn="turn.id" class="uc-turn">
       <p class="uc-date">{{date(turn.at)}}</p>
       <div class="uc-user"><div v-if="turn.images.length" class="uc-images"><button v-for="(img,i) in turn.images" :key="img.id" :aria-label="'查看图片 '+(i+1)" @click="preview(turn.images,i)"><img :src="img.data" :alt="img.name" loading="lazy"/></button></div><div v-if="turn.question" class="uc-bubble" v-html="recallHtml(turn.question)"/></div>
       <div class="uc-assistant"><p class="uc-assistant-label">逆流 <span>AI</span></p><div v-if="turn.answer" class="uc-answer" v-html="turn.html"/><p v-else class="uc-muted">{{state.busy&&turn.status==='streaming'?'正在思考…':'尚未收到回答'}}</p>
        <p v-if="turn.status!=='done'&&!(state.busy&&turn.status==='streaming')" class="uc-result">{{turn.error||'上次回答未完成，可以重试。'}}</p>
        <div class="uc-answer-actions"><button v-if="turn.answer" @click="copy(turn.answer)" aria-label="复制回答">复制</button><button v-if="!state.busy" :disabled="state.unsaved||state.blocked" @click="retry(turn)">{{turn.status==='done'?'重新生成':'重试回答'}}</button></div>
       </div>
      </article>
     </div>
    </div>
    <button v-if="!latest" class="uc-latest" @click="bottom">回到最新 ↓</button>
    <footer class="uc-composer-region">
     <div class="uc-composer-wrap"><p class="uc-context" :title="context">当前学习：{{context.split('\n')[0]||title}}</p>
      <p v-if="state.notice||uploadError" class="uc-notice" role="status">{{uploadError||state.notice}} <button v-if="state.unsaved" @click="chat.retrySave">重试保存</button></p>
      <form class="uc-composer" @submit.prevent="send">
       <div v-if="state.draft.images.length" class="uc-thumbs"><div v-for="(img,i) in state.draft.images" :key="img.id"><button type="button" :aria-label="'预览附件 '+(i+1)" @click="preview(state.draft.images,i)"><img :src="img.data" :alt="img.name"/></button><button type="button" :aria-label="'移除附件 '+(i+1)" :disabled="state.busy" @click="chat.draft(state.draft.text,state.draft.images.filter(x=>x.id!==img.id))">×</button></div></div>
       <textarea ref="input" aria-label="你的问题" placeholder="写下你的问题…" rows="2" maxlength="8000" :value="state.draft.text" :disabled="state.busy||state.blocked" @input="edit" @keydown="keydown"/>
       <div class="uc-compose-actions"><input ref="fileInput" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden @change="attach"/><input ref="cameraInput" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden @change="attach"/>
        <button type="button" class="uc-icon" aria-label="添加图片" :disabled="state.busy||uploading||state.blocked" @click="fileInput?.click()"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="9" cy="9" r="2"/><path d="m4 18 5-5 3 3 4-5 5 6"/></svg></button>
        <button type="button" class="uc-icon" aria-label="拍照提问" :disabled="state.busy||uploading||state.blocked" @click="cameraInput?.click()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 9 3h6l1 2h3a2 2 0 0 1 2 2v12H3V7a2 2 0 0 1 2-2z"/><circle cx="12" cy="12" r="4"/></svg></button>
        <span class="uc-compose-state">{{uploading?'正在处理图片…':state.busy?'正在回答':''}}</span>
        <button v-if="state.busy" type="button" class="uc-send" aria-label="停止生成" @click="chat.stop"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/></svg></button><button v-else type="submit" class="uc-send" aria-label="发送问题" :disabled="uploading||state.blocked||(!state.draft.text.trim()&&!state.draft.images.length)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 10.5 22 2 16 22 10 14.5 18.5 5.5 7.5 13z"/><path d="m10 16 3 3.5-3 2z"/></svg></button>
       </div>
      </form><p class="uc-footnote">AI 回答仅供学习参考，请结合教材核对。</p>
     </div>
    </footer>
   </div>
   <Popup v-bind="popupFocus('unit-history',()=>historyOpen=false)" v-model:show="historyOpen" position="left" class="uc-history-drawer" aria-label="本单元历史" :style="{width:'min(316px, calc(100vw - 48px))',height:'100%'}">
    <div class="uc-sidebar"><div class="uc-drawer-heading"><h2>本单元历史</h2><button class="uc-icon" aria-label="关闭历史" @click="historyOpen=false">×</button></div><p class="uc-subject">{{title}}</p><p v-if="!state.turns.length">还没有提问</p><button v-if="state.hasOlder" class="uc-history" @click="older">加载更早的问题</button><button v-for="turn in state.turns" :key="turn.id" class="uc-history" @click="jump(turn.id)"><span>{{turn.question||'图片提问'}}</span><small>{{date(turn.at)}}</small></button></div>
   </Popup>
   <span class="uc-sr" role="status" aria-live="polite">{{announcement}}</span>
  </section>
</template>
