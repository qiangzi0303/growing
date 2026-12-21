<script setup>
import {computed,onBeforeUnmount,ref} from 'vue';
import RecallChat from './RecallChat.vue';
import DuckBoard from './DuckBoard.vue';
import {lessons} from './duck-lessons.js';
import {currentStep,checkDrawing,duckNotebook,duckTask,newLesson,parseReply,duckMessages,recordAnswer,firstProbe} from './teach-duck.js';

const props=defineProps({node:Object,nodes:Array,context:Object});
const id=props.node.id, book=duckNotebook(props.context);
const row=ref(), notes=ref([]), reading=ref(false), risk=ref(false);
const session=computed(()=>row.value.session), step=computed(()=>currentStep(id,session.value));
const busy=ref(false), speaking=ref(false), fallback=ref(false), issue=ref(''), board=ref(false);
const messages=computed(()=>duckMessages(id,session.value));
const titleFor=id=>props.nodes.find(n=>n.id===id)?.title;
let request, timer;
try{row.value=book.load();}catch{issue.value='这页笔记暂时打不开，请重新进入课堂。';}
function save(){
  clearTimeout(timer);timer=null;
  try{book.save(row.value);risk.value=false;return true;}
  catch{risk.value=true;return false;}
}
function edit(text){
  session.value.draft=text;
  issue.value='';fallback.value=false;
  clearTimeout(timer);
  timer=setTimeout(save,300);
}
function flush(){if(timer||risk.value)save();}
function protect(event){
  flush();
  if(risk.value){event.preventDefault();event.returnValue='';}
}
function changePoints(points){
  if(busy.value)return;
  session.value.points=points;
  issue.value='';fallback.value=false;
  save();
}
function openBook(){
  flush();
  if(risk.value)return;
  try{notes.value=book.notes();reading.value=true;}
  catch{issue.value='笔记暂时打不开，请重新进入课堂。';}
}
function respond(result,localHint){
  const current=session.value;
  recordAnswer(id,current,result,localHint);
  if(!step.value)row.value.notes.push({...current,at:Date.now()});
  issue.value='';fallback.value=false;board.value=false;
  save();
}
function cancel(){
  request?.abort();request=null;busy.value=false;
}
async function send(){
  if(busy.value||speaking.value||!step.value||!props.context.active())return;
  const current=session.value;
  issue.value='';fallback.value=false;
  if(!current.draft.trim()||!save())return;
  const probe=firstProbe(id,current);
  if(probe){respond({understood:false},probe);return;}
  if(step.value.drawing&&current.points.length){
    const correction=checkDrawing(id,current.points);
    if(correction){respond({understood:false},correction);return;}
  }
  const job=request=new AbortController();
  const timeout=setTimeout(()=>job.abort(),35000);
  busy.value=true;
  try{
    if(navigator.onLine===false)throw Error('Offline');
    const raw=await window.GrowingCourseAI.request({task:duckTask(props.node,current),format:'json_object',signal:job.signal});
    if(job!==request||!props.context.active())return;
    if(job.signal.aborted)throw Error('Timeout');
    respond(parseReply(raw));
  }catch{
    if(job===request&&props.context.active())fallback.value=true;
  }finally{
    clearTimeout(timeout);
    if(job===request){request=null;busy.value=false;}
  }
}
function restart(){
  if(!save())return;
  row.value.session=newLesson();save();
}
window.addEventListener('beforeunload',protect);
window.addEventListener('pagehide',flush,true);
onBeforeUnmount(()=>{
  cancel();flush();
  window.removeEventListener('beforeunload',protect);
  window.removeEventListener('pagehide',flush,true);
});
</script>

<template>
 <p v-if="!row" role="alert">{{issue}}</p>
 <RecallChat v-else class="teach-duck" :class="{'board-open':board&&!reading}" title="教会小鸭"
   :topic="node.title" spoken-math input-label="回答小鸭" placeholder="说给小鸭听…"
   :draft="busy?'':session.draft" :limit="1200" :minimum="1" :busy="busy"
   :submit-label="fallback?'再问小鸭':'发送回答'" :message="issue"
   :conversation-key="reading?'notes':messages.length+'-'+fallback"
   @edit="edit" @grade="send" @cancel="cancel" @dictating="speaking=$event">
  <template #header>
   <svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill="#ffefc6"/>
      <path d="M13 32Q12 15 27 13Q23 8 26 6Q32 6 34 12Q42 7 43 11L41 15Q54 20 51 37Q49 45 32 48Q13 45 13 32" fill="#ffcf4a" stroke="#d99824" stroke-width="1.5"/>
      <g fill="#372c25"><ellipse cx="24" cy="27" rx="2.3" ry="3.2"/><ellipse cx="40" cy="27" rx="2.3" ry="3.2"/></g>
      <path d="M23 35Q32 29 41 35Q32 45 23 35" fill="#ff8e32" stroke="#c26624"/>
      <path d="M11 40Q22 37 32 44Q42 37 53 40V55Q42 53 32 59Q22 53 11 55Z" fill="#21806e" stroke="#145b50" stroke-width="1.5"/>
      <path d="M32 44V58M15 44L26 46M49 44L38 46" stroke="white" stroke-width="2"/>
     </svg>
   <h2>{{reading?'我的笔记':'教会小鸭'}}</h2>
   <button class="duck-link" type="button" :disabled="busy||speaking" @click="reading?reading=false:openBook()">{{reading?'返回对话':'我的笔记'}}</button>
  </template>
  <template #conversation="{display}">
   <template v-if="reading">
    <p v-if="!notes.length">教会小鸭后，你们的对话和配图会留在这里。</p>
    <details v-for="note in notes" :key="note.id+note.at" class="entry">
     <summary>{{titleFor(note.id)}} · {{note.archived?'上次未讲完':new Date(note.at).toLocaleDateString('zh-CN')}}{{note.turns.some(t=>t.self)?' · 含自查':''}}</summary>
     <div v-for="(turn,i) in duckMessages(note.id,note)" :key="i" class="note">
      <div v-if="turn.text" class="uc-user"><div class="uc-bubble" v-html="display(turn.text)"/></div>
      <DuckBoard v-if="turn.points?.length" :id="note.id" :points="turn.points" readonly/>
      <small>{{turn.self?'自查要点':'小鸭'}}</small>
      <div v-if="turn.reply" v-html="display(turn.reply)"/><div v-if="turn.question" v-html="display(turn.question)"/>
     </div>
     <p v-if="note.archived&&note.draft">我的草稿　{{note.draft}}</p>
     <DuckBoard v-if="note.archived&&note.turns.length===1&&note.points.length" :id="note.id" :points="note.points" readonly/>
    </details>
   </template>
   <template v-else>
    <div role="log" aria-label="小鸭和我的对话" aria-relevant="additions">
     <article v-for="(turn,i) in messages" :key="i" class="uc-turn">
      <div v-if="turn.text" class="uc-user">
       <div class="uc-bubble" v-html="display(turn.text)"/>
       <DuckBoard v-if="turn.points?.length" :id="id" :points="turn.points" readonly/>
      </div>
      <div class="uc-assistant">
       <div class="uc-assistant-label">{{turn.self?'自查要点':'小鸭'}}<span v-if="!i">AI</span></div>
       <p v-if="!i" class="duck-goal">今天的目标　{{lessons[id].goal}}</p>
       <div v-if="turn.reply" v-html="display(turn.reply)"/>
       <div v-if="turn.question" class="next-question" v-html="display(turn.question)"/>
      </div>
     </article>
     <template v-if="busy">
      <div class="uc-user"><div class="uc-bubble" v-html="display(session.draft)"/></div>
      <p role="status">小鸭在想…</p>
     </template>
    </div>
    <details v-if="step?.drawing" class="board" :open="board" @toggle="board=$event.target.open">
     <summary>{{board?'收起白板':session.points.length?'查看配图':'画图给小鸭看'}}</summary>
     <DuckBoard :id="id" :points="session.points" :inert="busy||undefined" @change="changePoints"/>
    </details>
    <p v-if="fallback" role="status">小鸭暂时没听到，稍后再发一次吧。</p>
   </template>
  </template>
  <template v-if="reading||!step" #footer>
   <button v-if="!reading" class="duck-link" type="button" @click="restart">再教一次</button>
  </template>
 </RecallChat>
 <p v-if="risk" role="alert">离开可能会丢失刚才的讲解，请先复制内容，检查可用空间或其他打开的课堂。</p>
</template>

<style scoped>
.teach-duck :deep(.uc-header){justify-content:flex-start;gap:10px;padding-block:6px}
.teach-duck :deep(.uc-header h2){margin-right:auto}
.teach-duck :deep(.uc-header svg){flex:none}
.teach-duck :deep(.uc-thread){overflow-wrap:anywhere}
.teach-duck .uc-assistant{margin:14px 0 0;line-height:1.65;white-space:pre-wrap}
.teach-duck .uc-turn:first-child .uc-assistant{margin-top:0}
.teach-duck .uc-assistant-label,.note small{color:var(--uc-accent);font-size:14px;margin-bottom:5px}
.next-question{margin-top:6px}
.teach-duck .duck-goal{margin:0 0 12px;color:var(--uc-secondary);font-size:14px;line-height:1.55}
.teach-duck .duck-link,.teach-duck summary{color:var(--uc-accent);font-size:14px;font-weight:600;cursor:pointer;padding:10px 4px;min-height:44px}
.teach-duck .duck-link{border:0;background:none;font-size:14px;font-weight:600}
.teach-duck .duck-link:disabled{opacity:.6}
.teach-duck .uc-user figure{width:min(100%,210px);margin-top:6px}
.teach-duck .entry{border-bottom:1px solid var(--uc-line)}
.note{margin-bottom:14px}
.teach-duck.board-open{height:clamp(660px,90dvh,850px)}
.teach-duck .board{margin-top:-10px}
.teach-duck summary:focus-visible{outline:2px solid var(--uc-accent)}
</style>
