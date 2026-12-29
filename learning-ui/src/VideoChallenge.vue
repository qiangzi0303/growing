<script setup>
import { computed, nextTick, ref, watch, onBeforeUnmount } from 'vue';
import { verdict, results, submit, solution } from './video-challenge.js';

const props=defineProps({player:Object,store:{type:Object,required:true},lesson:Object,questions:Array});
// Keyed by lesson in the parent so switching videos starts a separate session.
const questions=props.questions;
const initial=()=>({round:[], index:0, draft:'', mode:'watch'});
const state=ref(props.store.read(props.lesson.id) || initial());
const box=ref(null), field=ref(null), warning=ref(''), dirty=ref(false);
const open=computed(()=>state.value.mode!=='watch');
defineExpose({open});
const pos=computed(()=>state.value.index);
const q=computed(()=>questions[pos.value]);
const attempts=computed(()=>state.value.round[pos.value] || []);
const feedback=computed(()=>verdict(q.value,attempts.value));
const sentence=computed(()=>{
  const [before,after]=q.value.stem.split('___');
  return { before, after:feedback.value.done ? after.replace(/^ \([a-z]+\)/,'') : after };
});
const report=computed(()=>results(state.value.round,questions));
const tone=computed(()=>feedback.value.correct?'yay':attempts.value.length?'oops':'ready');

function protect(e){e.preventDefault();e.returnValue=''}
function save(){
  try {
    props.store.save(props.lesson.id,JSON.parse(JSON.stringify(state.value)));
    dirty.value=false;
    window.removeEventListener('beforeunload',protect);
  } catch {
    dirty.value=true;
    window.addEventListener('beforeunload',protect);
  }
}
onBeforeUnmount(()=>window.removeEventListener('beforeunload',protect));
function focusPanel(){
  nextTick(()=>{
    box.value?.focus({preventScroll:true});
    box.value?.scrollIntoView({block:'nearest'});
  });
}
function show(mode){
  const video=props.player;
  video?.pause();
  if(video && document.fullscreenElement===video)document.exitFullscreen().catch(()=>{});
  if(video?.webkitDisplayingFullscreen)video.webkitExitFullscreen?.();
  state.value.mode=mode;
  warning.value='';
  save();
  focusPanel();
}

watch(()=>props.player,(video,prev,cleanup)=>{
  if(!video)return;
  if(pos.value && !report.value.complete)video.currentTime=questions[pos.value-1].at;
  function pauseAtQuestion(){
    if(open.value){video.pause();return}
    if(!report.value.complete && video.currentTime>=q.value.at)show('quiz');
  }
  for(const event of ['play','seeking','timeupdate','ended'])video.addEventListener(event,pauseAtQuestion);
  cleanup(()=>{for(const event of ['play','seeking','timeupdate','ended'])video.removeEventListener(event,pauseAtQuestion)});
},{immediate:true});

function respond(value){
  if(feedback.value.done)return;
  const answers=submit(q.value,attempts.value,value);
  if(answers===attempts.value){
    warning.value='请用英文字母填写空格里的内容。';
    return;
  }
  warning.value='';
  state.value.round[pos.value]=answers;
  save();
  if(feedback.value.done)focusPanel();
  else field.value?.select();
}
function play(time){
  state.value.mode='watch';
  save();
  const video=props.player;
  if(video){
    video.currentTime=time;
    nextTick(()=>{
      video.scrollIntoView({block:'nearest'});
      video.play().catch(()=>{ /* Native controls remain available. */ });
    });
  }
}
function proceed(watchClip){
  const at=q.value.at;
  state.value.index++;
  state.value.draft='';
  if(watchClip)play(at);
  else show('quiz');
}
function restart(){
  state.value=initial();
  show('quiz');
}
</script>

<template>
  <div v-if="!open" class="checkpoint">
    <span>{{ report.complete ? '本轮得分 '+report.points+' / 100' : '互动闯关 · 第 '+(pos+1)+' / 10 题' }}</span>
    <button type="button" @click="show(report.complete?'report':'quiz')">{{report.complete?'查看成绩':'直接答题'}} ›</button>
  </div>
  <section v-else ref="box" class="challenge" tabindex="-1" :aria-label="lesson.title+'互动闯关'">
    <template v-if="state.mode==='quiz'">
      <header>
        <b>第 {{pos+1}} / 10 题</b>
        <div class="steps" aria-hidden="true">
          <i v-for="(_,i) in questions" :key="i" :class="{past:i<pos,here:i===pos}"></i>
        </div>
        <span>{{q.choices?'选择':'填空'}}</span>
      </header>
      <div class="scene">
        <svg :key="pos+'-'+attempts.length" :class="tone" viewBox="0 0 116 124" aria-hidden="true" fill="none" stroke="#16273e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
          <ellipse cx="54" cy="116" rx="39" ry="5" fill="#0002" stroke="none"/>
          <path d="M54 64V95L36 113H28 M54 95L70 113H78"/>
          <path :d="tone==='yay'?'M17 54L37 79L54 74L72 78L94 53':tone==='oops'?'M16 44L19 81L54 74L84 82L92 47':'M39 92L28 82L54 74L80 84L95 67'"/>
          <path d="M25 35L12 12L42 17L53 5L65 17L87 9L78 32Z" fill="#16273e"/>
          <circle cx="54" cy="43" r="29" fill="#fffdf5"/>
          <path d="M23 32Q54 21 84 32M80 30L100 17M80 30L104 32" stroke="#079fd4" stroke-width="7"/>
          <path v-if="tone==='yay'" d="M38 44Q43 35 48 44M60 44Q65 35 70 44M43 54Q54 70 65 54"/>
          <path v-else-if="tone==='oops'" d="M38 39L48 44L38 48M69 39L59 44L69 48M46 60Q54 51 62 60"/>
          <path v-else d="M43 40V45M65 40V45M48 56Q54 60 62 53"/>
          <path d="M43 72L65 72" stroke="#09a6dd" stroke-width="7"/>
          <path v-if="tone==='yay'" d="M99 38L103 47L113 50L103 54L99 64L95 54L85 50L95 47Z" fill="#ffcd48" stroke-width="2"/>
        </svg>
        <p>{{q.scene}}</p>
      </div>
      <div class="play">
        <p v-if="q.passage" class="passage" lang="en">{{q.passage}}</p>
        <p class="stem">{{sentence.before}}<strong>{{feedback.done?solution(q,feedback.last):'____'}}</strong>{{sentence.after}}</p>
        <template v-if="!feedback.done">
          <div v-if="q.choices" class="options">
            <button type="button" v-for="(answer,i) in q.choices" :key="answer" :disabled="attempts.includes(answer)" @click="respond(answer)">
              <span>{{attempts.includes(answer)?'×':'ABCD'[i]}}</span> {{answer}}
            </button>
          </div>
          <form v-else @submit.prevent="respond(state.draft)">
            <input ref="field" v-model="state.draft" aria-label="填写英文答案" placeholder="填写英文答案" autocomplete="off" autocapitalize="off" :spellcheck="false" maxlength="64" @input="warning='';save()">
            <button type="submit" class="primary" :disabled="!state.draft.trim()">提交</button>
          </form>
        </template>
        <div role="status" aria-live="polite" class="response">
          <template v-if="feedback.done">
            <b :data-judgment="feedback.correct?'correct':'incorrect'">{{feedback.correct?'答对了，得到 '+feedback.points+' 分':'三次都没答对，正确答案是 '+[solution(q),...(q.also || [])].join(' 或 ')}}</b>
            <p>{{q.topic}} · {{q.why}}</p>
          </template>
          <p v-else-if="warning" class="miss">{{warning}}</p>
          <template v-else-if="feedback.error">
            <b data-judgment="incorrect">再想想 · 还有 {{3-attempts.length}} 次机会</b>
            <p data-judgment="incorrect">{{feedback.error}} {{attempts.length===2?q.hint:''}}</p>
          </template>
          <p v-else class="rule">答对可得 10、7 或 4 分。三次答错后看解析。</p>
        </div>
        <div class="actions" v-if="feedback.done">
          <button type="button" v-if="report.complete" class="primary" @click="show('report')">查看综合评分</button>
          <template v-else>
            <button type="button" class="primary" @click="proceed(true)">继续播放</button>
            <button type="button" @click="proceed(false)">下一题</button>
          </template>
        </div>
      </div>
    </template>
    <div v-else class="play summary">
      <h3>综合评分</h3>
      <div class="total"><strong>{{report.points}}</strong> / 100　·　首次答对 {{report.first}} 题</div>
      <p class="rule">每题按第 1、2、3 次答对分别计 10、7、4 分，未答对计 0 分。</p>
      <div class="actions">
        <button type="button" class="primary" @click="play(questions.at(-1).at)">看视频结尾</button>
        <button type="button" @click="restart">再闯一次</button>
      </div>
      <h3>{{report.weak.length?'薄弱点 · 优先复习失分较多的题':'全部一次答对，这轮没有明显薄弱点。'}}</h3>
      <article v-for="row in report.weak" :key="row.i">
        <b>{{row.q.topic}} · {{row.points}} / 10</b>
        <p>首次作答 {{state.round[row.i][0]}}　→　{{solution(row.q,row.last)}}</p>
        <p>{{row.q.why}}</p>
        <button type="button" @click="play(row.q.at)">回看第 {{row.i+1}} 题对应片段 ›</button>
      </article>
    </div>
  </section>
  <p v-if="dirty" role="alert">本轮作答尚未保存，请先别离开。<button type="button" @click="save">再试一次</button></p>
</template>

<style scoped>
.checkpoint,.challenge{font-size:16px;color:#172e29;line-height:1.55}
.checkpoint,.challenge header,.actions,form,.scene{display:flex;align-items:center;gap:12px}
.checkpoint,.challenge header{justify-content:space-between}
.checkpoint{margin:8px 0;border-bottom:1px solid #d7dfdb;padding-bottom:6px;font-weight:600}
.challenge{border:1px solid #cbd9d2;border-radius:15px;overflow:hidden;background:white;scroll-margin:14px}
.challenge:focus{outline:none}
.challenge header{padding:16px 5%;background:#ffefbf}
.steps{display:flex;gap:4px;flex:1;max-width:270px}
.steps i{flex:1;height:6px;border-radius:5px;background:#ddcb9b}
.steps .past{background:#217355}
.steps .here{background:#163446}
.scene{padding:2px 5% 14px;background:linear-gradient(#ffefbf,#fff7df);font-size:clamp(17px,2vw,21px);font-weight:600}
.scene svg{flex:none;width:clamp(68px,11vw,112px);overflow:visible}
.challenge p{margin:0;overflow-wrap:anywhere}
.play .passage{white-space:pre-line;border-left:3px solid #4d8b74;padding-left:14px;margin-bottom:16px;font-size:clamp(17px,1.8vw,21px);line-height:1.5}
.play{padding:clamp(16px,3vw,30px) 5%}
.play .stem{font-size:clamp(21px,2.5vw,29px);font-weight:600;line-height:1.45;margin-bottom:20px}
.stem strong,.response b,.total strong{color:#146844}
.options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.options button{overflow-wrap:anywhere}
.challenge button,.checkpoint button,.challenge input{box-sizing:border-box;min-height:46px;border-radius:10px;padding:10px 16px;border:1px solid #acbeb6;color:#164e39;background:white;font:inherit;cursor:pointer}
.challenge button,.checkpoint button{font-weight:600}
.challenge .options button{text-align:left;color:#162c28;display:flex;align-items:center;gap:10px}
.options span{font-size:14px;color:#436456}
.challenge .options button:disabled{opacity:1;color:#91391d;border-color:#e8c4b8;background:#fff6ef;cursor:default}
.challenge .primary{background:#15583f;color:white;border-color:transparent}
.challenge .primary:disabled{opacity:.5}
.challenge input{flex:1;width:0;min-width:0;cursor:text;padding:10px}
.response{margin-top:18px}
.response .miss{color:#9d3816}

.play .rule{font-size:14px;color:#55665f}
.actions{margin-top:18px;flex-wrap:wrap}
.summary .actions{margin-bottom:22px}
.checkpoint button,.summary article button{border:none;background:#e3f1e9;padding:9px 12px}
.summary article{padding:16px 0;border-top:1px solid #dde4e1}
.summary article p{margin:6px 0}
.total strong{font-size:44px;line-height:1.35}
.challenge :focus-visible,.checkpoint button:focus-visible{outline:3px solid #207958;outline-offset:2px}
@media(max-width:480px){.challenge .options button{padding:9px;gap:6px}.checkpoint{font-size:15px;gap:4px}.steps{gap:2px}}
@media(hover:hover){.options button:enabled:hover{border-color:#19724f;background:#eff8f3}}
@media(prefers-reduced-motion:no-preference){
.ready{animation:float 2.6s ease-in-out infinite}
.yay{animation:jump .55s ease-out}
.oops{animation:shake .45s ease-out}
}
@keyframes float{50%{transform:translateY(-4px) rotate(-3deg)}}
@keyframes jump{40%{transform:translateY(-16px) rotate(9deg)}70%{transform:translateY(1px) scale(1.06,.94)}}
@keyframes shake{25%,75%{transform:translateX(-6px) rotate(-5deg)}50%{transform:translateX(6px) rotate(5deg)}}
</style>
