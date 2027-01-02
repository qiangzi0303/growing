<script setup>
import {computed,onBeforeUnmount,onMounted,ref} from 'vue';
import RecallChat from './RecallChat.vue';
import {courseTopic,dimensions,weights,voiceGuide,voiceTurn,keyboardTask,parseTurn,recordTurn,reviewed,startExam,summary} from './oral-assessment';
import {oralVoice} from './oral-voice';
import {restorePhysicsQuestion} from './physics-oral';

const props=defineProps({subject:String,unit:String,node:Object,point:Object,ready:Boolean,daily:Boolean,account:Object});
defineEmits(['recall','daily']);
const topic=courseTopic(props.subject,props.unit,props.node,props.point);
const sessions=ref([]),exam=computed(()=>sessions.value.at(-1)),report=ref(null),review=ref(null);
const stats=computed(()=>summary(exam.value)),busy=ref(false),speaking=ref(false),notice=ref(''),pending=ref('');
const unavailable=ref(false),risk=ref(false);
let alive=true,raw,request,timer;
function active(){
 try{return alive&&props.account.active()!==false}catch{return false}
}
function load(){
 if(!active())return;
 try{
  raw=props.account.storage.getItem(topic.key);
  if(raw!==null){
   const data=JSON.parse(raw);
   if(data.version!==1||!Array.isArray(data.sessions)||data.sessions.some(s=>s.rows?.length!==10||!s.log?.length||typeof s.draft!=='string'))throw Error();
   sessions.value=data.sessions;
  }
  if(!exam.value)sessions.value.push(startExam(topic));
  else if(!stats.value.passed)restorePhysicsQuestion(topic,exam.value);
 }catch{unavailable.value=true}
}
function save(){
 if(!active()||!props.ready||unavailable.value||!exam.value)return;
 try{
  const storage=props.account.storage;
  if(storage.getItem(topic.key)!==raw)throw Error();
  const updated=JSON.stringify({version:1,sessions:sessions.value});
  storage.setItem(topic.key,updated);
  if(storage.getItem(topic.key)!==updated)throw Error();
  raw=updated;risk.value=false;
 }catch{risk.value=true}
}
load();
const clock=n=>[Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':');
const localTime=t=>new Date(t).toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'});
function commit(answer,reply,typed=false){
 const s=exam.value;
 if(!active()||s.paused||stats.value.passed)return false;
 const turn=typed?parseTurn(s,reply,topic.subject==='physics'?topic:undefined,answer):voiceTurn(topic,s,answer,reply);
 if(!turn)return false;
 if(typed)s.draft='';
 pending.value='';
 recordTurn(s,answer,turn);
 save();return turn;
}
const voice=oralVoice({
 guide:()=>(window.GrowingCourseAI?.studyInstructions?.()||'')+voiceGuide(topic,exam.value),
 change:msg=>{speaking.value=voice.active;notice.value=msg;if(!voice.active)keepAnswer()},
 ready:()=>exam.value.question,
 heard:text=>{pending.value=text},active,finished:()=>stats.value.passed,commit
});
function keepAnswer(){
 if(pending.value){
  exam.value.draft=[exam.value.draft,pending.value].filter(Boolean).join('\n');
  pending.value='';save();
 }
}
function stop(){
 request?.abort();request=null;busy.value=false;
 voice.stop();
}
function talk(mic){
 if(voice.active){stop();return}
 if(active()&&!busy.value)voice.start(mic);
}
async function send(){
 const s=exam.value;
 if(!s.draft.trim()||!active()||busy.value||stats.value.passed||s.paused)return;
 const text=s.draft.trim();
 if(voice.active){
  if(!voice.submit(text)){notice.value='请等小鸭听完这句再发送。';return}
  s.draft='';save();return;
 }
 notice.value='';
 const task=keyboardTask(topic,s,text),controller=request=new AbortController();
 busy.value=true;
 try{
  const reply=await window.GrowingCourseAI.request({task,format:'json_object',signal:controller.signal});
  if(request!==controller||!active())return;
  const data=JSON.parse(reply.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
  if(!commit(text,data.reply,true))throw Error();
 }catch{
  if(request===controller&&active())notice.value='这句没评完，原回答已保留，请再试一次。';
 }finally{if(request===controller){busy.value=false;request=null}}
}
function enter(e){
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();send()}
}
function pause(){
 stop();exam.value.paused=!exam.value.paused;save();
}
function showReport(){stop();report.value=exam.value;save()}
function retry(){stop();sessions.value.push(startExam(topic));report.value=null;save()}
function look(index){stop();review.value=index;save()}
function back(){
 reviewed(topic,exam.value,review.value);review.value=null;save();
}
function leave(){stop();if(exam.value?.seconds||risk.value)save()}
function visibility(){if(document.hidden)leave()}
function protect(e){if(risk.value){e.preventDefault();e.returnValue=''}}
onMounted(()=>{
 timer=setInterval(()=>{
  try{
   if(!active())throw Error();
   props.account.storage.getItem(topic.key);
  }catch{
   alive=false;stop();clearInterval(timer);unavailable.value=true;return;
  }
  if(!props.ready||!exam.value||document.hidden||exam.value.paused||review.value!==null||report.value||stats.value.passed)return;
  if(++exam.value.seconds%15===0)save();
 },1000);
 document.addEventListener('visibilitychange',visibility);
 window.addEventListener('duck:stop-course-audio',stop);
 window.addEventListener('pagehide',leave);
 window.addEventListener('beforeunload',protect);
});
onBeforeUnmount(()=>{
 clearInterval(timer);leave();alive=false;
 document.removeEventListener('visibilitychange',visibility);
 window.removeEventListener('duck:stop-course-audio',stop);
 window.removeEventListener('pagehide',leave);
 window.removeEventListener('beforeunload',protect);
});
</script>
<template>
 <section class="oral" aria-label="AI 口试">
  <p v-if="risk" role="alert">离开可能丢失本次回答，请先复制保留。<button @click="save">重新保存</button></p>
  <div v-if="!ready" class="oral-info">
   <h2>{{topic.title}}</h2><p>先完成一次闭卷复述，就可以和小鸭开始口试。</p>
   <button class="oral-action" @click="$emit('recall')">去闭卷复述</button>
  </div>
  <p v-else-if="unavailable||!exam">暂时无法打开这次口试，请重新进入课程。</p>
  <div v-else-if="review!==null" class="oral-info">
   <button class="oral-action" @click="back">返回口试，换题再答</button>
   <h2>{{topic.title}}</h2><slot name="material"/>
   <p v-for="line in topic.content" :key="line">{{line}}</p>
  </div>
  <div v-else-if="report" class="oral-info">
   <button class="oral-action" @click="report=null">返回口试</button>
   <h2>{{topic.title}} · 口试报告</h2>
   <select v-model="report" aria-label="口试历史">
    <option v-for="item in sessions" :key="item.at" :value="item">{{new Date(item.at).toLocaleString('zh-CN')}}</option>
   </select>
   <p>已独立掌握 {{summary(report).mastered}} / 10 项 · {{clock(report.seconds)}}</p>
   <p>首次独立答对 {{report.rows.filter(r=>r.first===100).length}} 项 · 首轮 {{summary(report).first??'未完成'}} · 综合 {{summary(report).total??'未完成'}}</p>
   <strong v-if="summary(report).passed" class="oral-good">✓ 口试通过</strong>
   <p v-else>每项都要独立答对，综合达到 95 分即可通过。还需{{summary(report).mastered===10?'换题提分':'完成其余项目或复测'}}。</p>
   <div v-for="(title,d) in dimensions" :key="title">
    <h3>{{title}} · {{weights[d]}}%</h3>
    <details v-for="i in [2*d,2*d+1]" :key="i">
     <summary>第 {{i+1}} 项 · {{report.rows[i].score??'待完成'}} <span v-if="report.rows[i].independent" class="oral-good">✓ 已独立答对</span><span v-else-if="report.rows[i].score!=null">待复测</span></summary>
     <template v-for="(msg,j) in report.log" :key="j">
      <p v-if="msg.index===i">{{new Date(msg.at).toLocaleString('zh-CN')}}<br>
       <template v-if="msg.user">{{msg.prompt}}<br>我说　{{msg.body}}</template>
       <template v-else><strong :class="'oral-'+msg.kind">{{msg.label||(msg.kind==='review'?'回看后换题':'小鸭')}}</strong> {{msg.score!=null?msg.score+' 分':''}} {{msg.body}}</template>
      </p>
     </template>
    </details>
   </div>
  </div>
  <RecallChat v-else title="AI 口试" :spoken-math="subject!=='english'" :conversation-key="exam.log.length">
   <template #header>
    <div class="oral-heading"><h2>{{topic.title}}</h2><p>掌握 {{stats.mastered}} / 10 项　{{clock(exam.seconds)}}</p></div>
    <button v-if="!stats.passed" @click="pause">{{exam.paused?'继续':'暂停'}}</button>
    <button v-if="!exam.paused&&!stats.passed" :disabled="busy||speaking" @click="talk(false)">重听</button>
    <button @click="showReport">报告</button>
   </template>
   <template #conversation="{display}">
    <div role="log" aria-label="口试对话">
     <article v-for="(msg,i) in exam.log" :key="i" :class="['oral-line',{mine:msg.user}]">
      <span v-if="msg.user" class="oral-avatar">我</span>
      <img v-else class="oral-avatar" :src="'companion-duck/launcher.png'" alt="小鸭">
      <div><time :title="new Date(msg.at).toLocaleString('zh-CN')">{{localTime(msg.at)}}</time>
       <div class="uc-bubble">
        <strong v-if="msg.label" :class="'oral-'+msg.kind">{{msg.kind==='good'?'✓ ':msg.kind==='bad'?'✗ ':''}}{{msg.label}}</strong>
        <span v-html="display(msg.body)"/>
       </div>
       <button v-if="msg.kind==='bad'&&!stats.passed&&!exam.paused&&(!exam.resume||exam.index===msg.index)" :disabled="busy" @click="look(msg.index)">回看知识点</button>
      </div>
     </article>
    </div>
   </template>
   <template #footer>
    <div class="uc-composer-wrap">
     <p v-if="pending" class="uc-notice">我说　{{pending}}</p>
     <p v-if="notice||busy" role="status" class="uc-notice">{{busy?'小鸭在想…':notice}}</p>
     <div v-if="stats.passed" class="oral-end"><button @click="showReport">查看报告 · {{stats.total}} 分</button><button @click="retry">再挑战</button><button v-if="daily" class="oral-action" @click="$emit('daily')">每日一练</button></div>
     <button v-else-if="exam.paused" @click="pause">已暂停，继续口试</button>
     <form v-else class="uc-composer" @submit.prevent="send">
      <textarea v-model="exam.draft" rows="2" maxlength="3000" :disabled="busy" aria-label="口试回答" placeholder="说说你的想法…" @input="save" @keydown="enter"/>
      <div class="uc-compose-actions">
       <button type="button" class="uc-icon oral-mic" :aria-pressed="speaking" :disabled="busy" :aria-label="speaking?'结束语音':'开启连续语音'" @click="talk(true)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect v-if="speaking" x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>
         <path v-else d="M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 10a7 7 0 0 0 14 0 M12 17v5 M9 22h6"/></svg>
       </button>
       <span v-if="speaking">结束语音</span>
      </div>
      <button v-if="busy" type="button" @click="stop">取消</button>
      <button v-else-if="exam.draft.trim()" type="submit" class="uc-send">发送</button>
     </form>
    </div>
   </template>
  </RecallChat>
 </section>
</template>
<style scoped>
.oral{min-width:0;overflow-wrap:anywhere}
.oral-info{margin:20px auto;max-width:820px;line-height:1.65}
.oral button,.oral select,.oral summary{font:inherit;min-height:44px;min-width:44px;cursor:pointer}
.oral button{border:0;border-radius:12px;padding:6px 10px}
.oral .oral-action,.oral .oral-mic,.oral .uc-send{background:#24644c!important;color:white!important}
.oral .oral-mic,.oral .uc-send{border-radius:50%;padding:0}
.oral .oral-mic[aria-pressed=true]{box-shadow:0 0 0 3px #65bd93}
.oral :deep(.uc-header){gap:4px;padding:10px 16px;flex-wrap:wrap}
.oral-heading{flex:1;min-width:115px}
.oral-line{display:flex;align-items:flex-start;gap:10px;margin-bottom:18px}
.oral-line>div{min-width:0;max-width:85%}
.oral-avatar{display:grid;place-items:center;border-radius:50%;width:34px;height:34px;flex:none;background:var(--uc-bubble)}
.oral-line time{display:block;font-size:.78rem;color:var(--uc-secondary)}
.oral-line.mine{flex-direction:row-reverse}
.mine time{text-align:right}
.oral-line .uc-bubble{margin-top:4px;line-height:1.6;font-size:1rem}
.oral-line:not(.mine) .uc-bubble{background:var(--uc-sidebar)}
.oral-line button{text-decoration:underline;color:var(--uc-accent)}
.oral .oral-good{color:#166534}
.oral .oral-bad{color:#B42318}
.oral .uc-notice{max-height:4.8em;overflow:auto}
.oral-end{display:flex;flex-wrap:wrap;justify-content:space-between}
@media(prefers-color-scheme:dark){.oral .unit-chat .oral-good{color:#86efac}.oral .unit-chat .oral-bad{color:#fda49a}}
@media(max-width:540px){.oral :deep(.uc-header){padding:8px}.oral :deep(.uc-header button){padding:4px;font-size:.9rem}.oral :deep(.uc-thread){padding:14px 10px}}
</style>
