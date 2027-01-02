<script setup>
import {computed,ref,onBeforeUnmount,watch} from 'vue';
import {Popup,showImagePreview,showConfirmDialog} from 'vant';
import DailyHandwriting from './DailyHandwriting.vue';
import {browserGrade} from './math-daily-practice.js';
import {courseMathHtml} from './course-math.js';
import {focusRecord,localMark} from './sprint-plan.js';
import {label} from './final-sprint.js';
const props=defineProps({items:Array,title:String,today:Number,records:Object,commit:Function,schedule:Array});
const selected=ref(''),busy=ref(false),error=ref(''),writing=ref(null);
const q=computed(()=>props.items.find(t=>t.id===selected.value));
const record=computed(()=>props.records[selected.value]||{});
const due=computed(()=>props.schedule.find(t=>t.id===selected.value)?.day);
const attempt=computed(()=>q.value?.attempt||record.value.history?.[0]);
const value=computed(()=>record.value.value||'');
const done=computed(()=>props.items.filter(t=>t.done).length);
const enabled=computed(()=>q.value&&!q.value.done&&!busy.value&&(!q.value.retry||q.value.day<=props.today));
const subject=computed(()=>q.value.subject===0?'math':'physics');
const context=computed(()=>({subject:subject.value,unitId:q.value.unitId,nodeId:q.value.topic}));
const html=text=>q.value.subject===2?String(text).replace(/&/g,'&amp;').replace(/</g,'&lt;'):courseMathHtml(text,window.GrowingMathFormat);
const question=computed(()=>({...q.value,questionImages:q.value.images,diagram:(q.value.images||[]).map(src=>'<img alt="原题示意图" src="'+src+'">').join(''),
 points:10,rubric:q.value.type==='solution'?'方法和列式4分，推导与计算4分，结论与单位2分。证明题按论证完整性，多问独立给分。':'结果等价得满分，否则零分。'}));
const doc=computed(()=>record.value.doc);
const hasWork=computed(()=>doc.value?.photos?.length||doc.value?.pages.some(p=>p.some(s=>s.tool==='pen'&&s.points.length))||value.value.trim());
const verdict=t=>t.done?(t.attempt||props.records[t.id]?.history?.[0])?.rows[0].correct:null;
const tone=t=>verdict(t)==null?undefined:verdict(t)?'correct':'incorrect';
let controller;
onBeforeUnmount(()=>controller?.abort());
watch(selected,()=>{error.value='';writing.value=null;});
function pick(t){if(!busy.value)selected.value=t?.id||'';}
function change(patch){
 const t=q.value,r=record.value;
 if(!props.commit(t,r,{...r,optional:r.optional??t.optional,wordList:r.wordList||t.wordList,...patch})){
  error.value='本次作答未能保留，请不要关闭本页。';return false;
 }
 error.value='';return true;
}
function ink(d){change({doc:JSON.parse(JSON.stringify(d)),value:''});}
async function clearOriginal(){
 const id=selected.value;
 try{await showConfirmDialog({title:'清除本次原稿？',message:'清除后需要重新作答。',confirmButtonText:'清除'});}
 catch{return;}
 if(selected.value===id&&enabled.value)change({doc:undefined});
}
async function photo(event){
 const file=event.target.files?.[0];if(!file||!enabled.value)return;
 const url=URL.createObjectURL(file),t=q.value;
 busy.value=true;
 try{
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>20*1024*1024)throw Error();
  const img=new Image();img.src=url;await img.decode();
  if(q.value?.id!==t.id)return;
  const C=window.GrowingHandwriting,canvas=document.createElement('canvas');
  canvas.width=C.WIDTH;canvas.height=C.HEIGHT;
  const ctx=canvas.getContext('2d'),scale=Math.min(C.WIDTH/img.width,C.HEIGHT/img.height);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,C.WIDTH,C.HEIGHT);
  ctx.drawImage(img,(C.WIDTH-img.width*scale)/2,(C.HEIGHT-img.height*scale)/2,img.width*scale,img.height*scale);
  const d=C.create(subject.value,t.unitId,t.prompt);
  d.photos=[canvas.toDataURL('image/jpeg',0.76)];
  if(!C.validate(d))throw Error();
  ink(d);
 }catch{error.value='照片不清晰或过大，请重新选择单页照片。';}
 finally{busy.value=false;URL.revokeObjectURL(url);event.target.value='';}
}
async function submit(){
 if(!enabled.value||!hasWork.value)return;
 const t=q.value,r=record.value,a=value.value;
 let correct=t.type==='solution'?null:localMark(t,a),feedback,score;
 controller=new AbortController();busy.value=true;error.value='';
 try{
  if(correct==null){
   const result=await browserGrade(window,context.value)(question.value,{doc:doc.value,value:a},controller.signal);
   if(controller.signal.aborted)return;
   if(result.needsReview||!Number.isFinite(result.score)||result.score<0||result.score>100)throw Error();
   if(result.feedback==='未留下可见的手写答案。'){error.value='请先写下解答过程。';return;}
   score=result.score;feedback=result.feedback;
   correct=t.type==='solution'?score>=80&&(!result.knowledge||result.knowledge.every(k=>k.score>=80)):score===100;
  }
  const next=focusRecord(t,r,a,{correct,feedback,score},props.today);
  if(!props.commit(t,r,next))error.value='本次结果未能记下，请保留本页并重试。';
 }catch{if(!controller.signal.aborted)error.value='批改未完成，原答案已保留，请稍后重新批改。';}
 finally{busy.value=false;}
}
function help(){
 if(!q.value.done&&!change({helped:true}))return;
 location.href=q.value.lesson;
}
</script>
<template>
 <div class="practice">
  <button class="section" :aria-expanded="!!q" :disabled="busy" @click="pick(q?null:items.find(t=>!t.done)||items[0])">
   <span>{{title}}</span><span>{{done}} / {{items.length}}　{{q?'收起':'展开'}}</span>
  </button>
  <template v-if="q">
   <div class="numbers" :aria-label="title" role="group">
    <button v-for="(t,i) in items" :key="t.id" :aria-pressed="q.id===t.id" :aria-label="(i+1)+' '+t.label+(t.done?(verdict(t)?' 正确':' 错误'):'')" :data-judgment="tone(t)" :disabled="busy" @click="pick(t)">{{i+1}}{{t.done?(verdict(t)?'✓':'×'):''}}</button>
   </div>
   <section class="exercise" :key="q.id">
    <b>{{q.label}} · 约 {{q.minutes<1?'40 秒':Math.round(q.minutes*2)/2+' 分钟'}}</b>
    <p v-if="q.passage" lang="en">{{q.passage}}</p>
    <p class="problem" v-html="html(q.prompt)"/>
    <button v-for="(src,i) in q.images" :key="src" class="figure" @click="showImagePreview({images:q.images,startPosition:i,closeable:true})"><img :src="src" alt="查看原题示意图"></button>
    <template v-if="q.type==='choice'">
     <button v-for="(opt,i) in q.options" :key="i" class="option" :disabled="!enabled"
      :aria-pressed="(q.done?attempt.rows[0].answer:value)==='ABCD'[i]" @click="change({value:value==='ABCD'[i]?'':'ABCD'[i]})">
      {{'ABCD'[i]}}. <span v-html="html(opt)"/>
     </button>
    </template>
    <template v-if="q.done">
     <p role="status"><strong :data-judgment="tone(q)">{{verdict(q)?'✓ 正确':'× 错误'}}{{attempt.rows[0].score!=null?' · '+attempt.rows[0].score+' 分':''}}</strong>
      <span v-if="attempt.weak"> · {{record.pass?'复测已通过':due!=null?label(due)+' 复测':'考前回顾'}}</span>
     </p>
     <details v-for="(h,i) in record.history.slice().reverse()" :key="i" :open="h.day===attempt.day">
      <summary>{{h.date}} · {{h.retry?'独立复测':'首次作答'}} <strong :data-judgment="h.rows[0].correct?'correct':'incorrect'">{{h.rows[0].correct?'正确':'错误'}}</strong></summary>
      <img v-if="h.doc?.photos" :src="h.doc.photos[0]" alt="作答照片">
      <button v-else-if="h.doc" @click="writing={doc:h.doc,readonly:true}">查看手写原稿</button>
      <p v-else>我的答案　{{h.rows[0].answer}}</p>
      <p v-if="h.rows[0].score!=null">{{h.rows[0].reason}}</p>
     </details>
     <p>参考答案　<span v-html="html(attempt.rows[0].expected)"/></p>
     <p v-if="q.explanation&&q.explanation!==q.answer" v-html="html(q.explanation)"/>
    </template>
    <template v-else-if="q.retry&&q.day>today"><p>{{label(q.day)}} 开放独立复测</p></template>
    <template v-else>
     <input v-if="q.type==='fill'" aria-label="填写答案" autocomplete="off" autocapitalize="off" spellcheck="false" :value="value" maxlength="400" :disabled="busy" @input="change({value:$event.target.value})">
     <template v-if="q.type==='solution'">
      <textarea v-if="q.subject===1&&!doc" rows="3" aria-label="写下解答过程" placeholder="写下解答过程" :disabled="busy" :value="value" maxlength="1800" @input="change({value:$event.target.value})"/>
      <img v-if="doc?.photos" :src="doc.photos[0]" alt="作答照片">
      <div v-if="!value.trim()" class="tools">
       <button v-if="!doc?.photos" :disabled="busy" @click="writing={doc}">{{doc?'继续手写':'手写答案'}}</button>
       <label v-if="!doc" class="photo">拍照或选图<input type="file" accept="image/png,image/jpeg,image/webp" :disabled="busy" @change="photo"></label>
       <button v-if="doc" :disabled="busy" @click="clearOriginal">清除原稿</button>
      </div>
     </template>
    </template>
    <p v-if="error" role="alert">{{error}}</p>
    <div class="tools">
     <button v-if="!q.done&&(!q.retry||q.day<=today)" class="primary" :disabled="busy||!hasWork" @click="submit">{{busy?'正在批改…':error?'重新批改':'提交批改'}}</button>
     <button v-if="q.lesson&&(enabled||q.done)" :disabled="busy" @click="help">三维讲解</button>
     <button v-if="q.done&&items.some(t=>!t.done)" class="primary" @click="pick(items.find(t=>!t.done))">下一题</button>
    </div>
   </section>
   <Popup v-if="writing" :show="true" position="bottom" teleport="body" round :style="{height:'95%'}" :close-on-click-overlay="false">
    <DailyHandwriting :question="question" :context="context" :document="writing.doc" :readonly="writing.readonly" @change="ink" @save="!error&&(writing=null)" @close="writing=null"/>
    <p v-if="error" role="alert">{{error}}</p>
   </Popup>
  </template>
 </div>
</template>
<style scoped>
.practice{border-top:1px solid var(--rule);padding:5px 0}
.practice button{display:inline-flex;align-items:center;min-width:44px;min-height:44px;border:0;background:none;color:var(--blue);padding:4px 0;font:inherit;text-align:left;cursor:pointer}
.practice button:disabled{cursor:default}
.practice button.primary:disabled{background:#edf0f5;color:#58667d}
.practice button:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.practice .section{width:100%;justify-content:space-between;font-weight:600;color:var(--ink)}
.section span+span{font-size:.88rem;color:var(--blue);font-weight:500}
.numbers,.tools{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:10px 0}
.practice .numbers button,.practice .tools button,.photo,.practice .option{justify-content:center;border-radius:10px;padding:7px 10px;background:#f2f5fb}
.practice .option{display:flex;justify-content:start;width:100%;gap:8px;margin:6px 0;color:var(--ink)}
.practice button[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--blue);background:#eaf0ff}
.practice .tools button.primary:enabled{color:white;background:var(--blue)}
.photo,summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px;color:var(--blue)}
.photo{position:relative;overflow:hidden}.photo input{position:absolute;inset:0;opacity:0;cursor:pointer}.photo:focus-within{outline:2px solid var(--blue)}
.exercise{margin:14px 0;overflow-wrap:anywhere;color:var(--ink)}
.exercise summary{border-bottom:1px solid var(--rule);font-size:.94rem}
.exercise summary:before{content:'+'}details[open] summary:before{content:'−'}
.exercise>input,textarea{box-sizing:border-box;width:100%;min-height:46px;padding:10px;border:1px solid #94a4bd;border-radius:10px;font:inherit}
.exercise p{white-space:pre-line;line-height:1.75;margin:12px 0}
.exercise :deep(.katex-display){overflow-x:auto}
.practice .figure{display:block;max-width:100%;margin:auto}
img{display:block;max-width:100%;max-height:300px;object-fit:contain;margin:auto}
.exercise strong[data-judgment=correct]{color:#166534}.exercise strong[data-judgment=incorrect]{color:#b42318}
</style>
