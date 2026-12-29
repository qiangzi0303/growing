<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue';
import { quiz, grade } from './linking-quiz.js';
import { reels, reactions } from './linking-script.js';
import { drawStage } from './linking-stage.js';

const props = defineProps({ practice: Object, mediaDir: String });
const id = 'u6-linking';
const saved = props.practice?.read(id);
const empty = () => quiz.map(() => []);
const round = ref(empty().map((_,i) => {
  const arr = saved?.round?.[i];
  if (!Array.isArray(arr) || arr.length > 3 || new Set(arr).size !== arr.length ||
    !arr.every((v,j) => Number.isInteger(v) && v >= 0 && v < 4 && (v !== quiz[i].answer || j === arr.length-1))) return [];
  return arr;
}));
const index = ref(quiz[saved?.index] ? saved.index : 0);
const q = computed(() => quiz[index.value]);
const picks = computed(() => round.value[index.value]);
const result = computed(() => grade(round.value));
const row = computed(() => result.value.rows[index.value]);
const weak = computed(() => result.value.rows.map((r,i) => ({...r,i})).filter(r => r.points < 5).sort((a,b) => a.points-b.points));
const ending = computed(() => result.value.points > 95 ? 0 : result.value.points >= 80 ? 1 : result.value.points >= 60 ? 2 : 3);
const titles = ['系动词大师','顺利毕业','再练一轮','重启时光机'];
const phase = ref('film');
const canvas = ref(null), audio = ref(null), playing = ref(false), muted = ref(false);
const cue = ref(null), fallback = ref(false);
const started = ref(Boolean(saved));
const line = computed(() => cue.value?.text.slice(1));
const letters = 'ABCD';
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let frame, queue, elapsed, offset, stalled, previous, generation = 0;

function save(view, shot = 0) {
  props.practice?.save(id, {round:round.value,index:index.value,view,shot});
}
function stop() {
  ++generation;
  playing.value = false;
  cancelAnimationFrame(frame);
  audio.value.pause();
}
function paint() {
  const {mode,text,shot} = cue.value;
  const role = text[0];
  const example = reels[index.value].find(s => s.startsWith('读'))?.slice(1);
  const board = mode === 'explain' && row.value.done ? q.value.options[q.value.answer] :
    mode === 'ending' ? titles[ending.value] : role === '读' || role === '讲' ? example : q.value.topic;
  const time = reduced.matches ? (mode === 'launch' ? 5 : 1.6) : elapsed + offset;
  drawStage(canvas.value.getContext('2d'),index.value,mode,time,role,line.value,board,shot);
}
function silence() {
  fallback.value = true;
  audio.value.pause();
}
function resume() {
  started.value = true;
  const token = ++generation;
  playing.value = true;
  const track = audio.value;
  if (!fallback.value && !track.ended) track.play().catch(() => { if (generation === token) silence(); });
  previous = performance.now();
  frame = requestAnimationFrame(tick);
}
function tick(now) {
  const dt = (now - previous)/1000;
  previous = now;
  const track = audio.value;
  if (!fallback.value && !track.ended) {
    stalled = track.currentTime > elapsed ? 0 : stalled + dt;
    if (track.error || stalled > 5) silence();
  }
  elapsed = fallback.value || track.ended ? elapsed + dt : track.currentTime;
  const {mode} = cue.value;
  const length = fallback.value ? Math.max(2,line.value.length * .24) : track.duration;
  const tail = mode === 'scene' ? 1.4 : .35;
  if ((fallback.value || track.ended) && elapsed >= Math.max(length+tail,mode==='cool'?4.1:0)) {
    nextCue();
    return;
  }
  if (!reduced.matches) paint();
  frame = requestAnimationFrame(tick);
}
function nextCue(autoplay = true) {
  stop();
  if (!queue.length) {
    phase.value = cue.value.mode === 'ending' ? 'report' : 'question';
    save(phase.value);
    return;
  }
  const item = queue.shift();
  offset = item.mode === 'launch' && item.shot > 0 ? offset + elapsed : 0;
  cue.value = item;
  elapsed = stalled = 0;
  fallback.value = false;
  phase.value = 'film';
  audio.value.src = props.mediaDir+'/linking/'+item.file+'-'+item.shot+'.mp3';
  paint();
  if (item.mode === 'scene' && autoplay) save('scene',item.shot);
  if (autoplay) resume();
}
function scene(i, shot = 0, autoplay = true) {
  index.value = i;
  queue = reels[i].map((text,j) => ({text,mode:'scene',file:'scene'+i,shot:j})).slice(shot);
  nextCue(autoplay);
}
function reaction(mode,shot) {
  return {mode,shot,file:mode,text:reactions[mode][shot]};
}
function choose(n) {
  if (phase.value !== 'question' || row.value.done || picks.value.includes(n)) return;
  picks.value.push(n);
  save('question');
  const turn = picks.value.length-1;
  const mode = n === q.value.answer ? ['cool','relief','lucky'][turn] : ['miss','rage','launch'][turn];
  queue = mode === 'launch' ? reactions.launch.map((_,j)=>reaction(mode,j)) :
    [reaction(mode,index.value % reactions[mode].length)];
  if (mode !== 'cool') queue.push({
    mode:'explain',file:'help'+index.value,shot:row.value.done ? 2 : turn,
    text:'讲'+(row.value.done ? q.value.why : q.value.hints[turn])
  });
  nextCue();
}
function skip() {
  queue = [];
  nextCue();
}
function advance() {
  if (!result.value.complete) {
    let i = index.value;
    do { i = (i+1)%quiz.length; } while (result.value.rows[i].done);
    scene(i);
  } else {
    queue = [reaction('ending',ending.value)];
    nextCue();
  }
}
function restart() {
  round.value = empty();
  scene(0);
}
function hide() {
  if (document.hidden) stop();
}
onMounted(() => {
  if (saved?.view === 'report' && result.value.complete) phase.value = 'report';
  else if (saved?.view === 'question') phase.value = 'question';
  else scene(index.value,reels[index.value][saved?.shot] ? saved.shot : 0,false);
  document.addEventListener('visibilitychange',hide);
});
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange',hide);
  stop();
  audio.value.removeAttribute('src');
  audio.value.load();
});
</script>

<template>
  <div class="film" :data-phase="phase">
    <audio ref="audio" :muted="muted" preload="auto"></audio>
    <header>
      <select aria-label="回看章节" :value="index" @change="scene(Number($event.target.value))">
        <option v-for="(item,i) in quiz" :key="i" :value="i">第 {{ i+1 }} 关 · {{ item.topic }}</option>
      </select>
      <strong>{{ result.points }} / 100 分</strong>
    </header>
    <div v-show="phase==='film'" :data-mode="cue?.mode">
      <canvas ref="canvas" width="1440" height="810" aria-hidden="true" @click="playing?stop():resume()"></canvas>
      <p class="subtitle" aria-live="polite">{{ line }}</p>
      <div class="controls">
        <button class="go" @click="playing?stop():resume()">{{ playing?'暂停':started?'继续播放':'开始播放' }}</button>
        <button @click="muted=!muted">{{ muted?'开声音':'静音' }}</button>
        <button @click="scene(index)">重播</button>
        <button @click="skip">{{ cue?.mode==='scene'?'去答题':'跳过' }}</button>
      </div>
      <p v-if="fallback" role="status">这段配音暂时无法播放，先看字幕。</p>
      <p class="note">{{ cue?.mode==='scene' ? '第 '+(index+1)+' / 20 关　·　三次机会，依次得 5、3、1 分' : q.topic }}</p>
    </div>
    <section v-if="phase==='question'" class="question" aria-live="polite">
      <strong>{{ row.done ? '本题得 '+row.points+' 分' : '第 '+(picks.length+1)+' 次作答 · 答对得 '+[5,3,1][picks.length]+' 分' }}</strong>
      <p v-if="!row.done && picks.length" class="hint">{{ q.hints[picks.length-1] }}</p>
      <h3>{{ q.stem }}</h3>
      <div class="answers">
        <button v-for="(opt,n) in q.options" :key="n" :disabled="row.done || picks.includes(n)"
          :class="{right:row.done && n===q.answer,wrong:picks.includes(n) && n!==q.answer}" @click="choose(n)">
          <b>{{ letters[n] }}</b> {{ opt }} {{ row.done && n===q.answer?'✓':picks.includes(n)?'✕':'' }}
        </button>
      </div>
      <template v-if="row.done">
        <p><strong>答案 {{ letters[q.answer] }}　</strong>{{ q.why }}</p>
        <small>{{ q.kind }} · 题源 {{ [q.source,...q.related].join(' / ') }}</small>
      </template>
      <div class="controls">
        <button @click="scene(index)">回看本关</button>
        <button v-if="row.done" class="go" @click="advance">{{ result.complete?'查看结局':'下一关' }}</button>
      </div>
    </section>
    <section v-if="phase==='report'" class="report">
      <h3>{{ titles[ending] }} · {{ result.points }} 分</h3>
      <p>首次答对 {{ quiz.length-weak.length }} 题，共 20 题。</p>
      <p>{{ weak.length?'点选薄弱点，回看对应剧情和解析。':'五感、五变、三保持、二像、一是，全过关！' }}</p>
      <div class="answers">
        <button v-for="item in weak" :key="item.i" @click="scene(item.i)">{{ item.i+1 }} · {{ quiz[item.i].topic }}　{{ item.points }} 分</button>
      </div>
      <button class="go" @click="restart">再闯一次</button>
    </section>
  </div>
</template>

<style scoped>
.film {color:#172237; font-size:16px;line-height:1.55;container-type:inline-size}
.film header,.controls {display:flex;align-items:center;gap:8px;justify-content:space-between;flex-wrap:wrap;margin:10px 0}
.film header strong {font-variant-numeric:tabular-nums;font-size:15px}
.film canvas {display:block;width:100%;border-radius:12px;cursor:pointer}
.film button,.film select {min-height:46px;border:1px solid #c6d3cc;border-radius:10px;background:white;color:inherit;padding:8px 12px;cursor:pointer;font:inherit}
.film select {width:60%;max-width:290px;font-weight:600;text-overflow:ellipsis}
.film .go {background:#18583f;border-color:#18583f;color:#fff;font-weight:650;min-width:30%}
.film :focus-visible {outline:3px solid #246cce;outline-offset:2px}
.film .note,.film small {color:#53615c;font-size:14px;overflow-wrap:anywhere}
.film p {margin:12px 0}
.question,.report {background:#fff;padding:18px;border-radius:12px;border:1px solid #d9e1da}
.film h3 {margin:12px 0;font-size:20px;line-height:1.55}
.answers {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:16px 0}
.answers button {text-align:left;overflow-wrap:anywhere}
.answers b {margin-right:6px}
.answers .right {background:#e0f7eb;color:var(--judgment-correct);border-color:#257456}
.answers .wrong {background:#fff1ec;color:var(--judgment-incorrect);border-color:#d79283}
.answers :disabled {cursor:default;opacity:1}
.hint {color:#654012;background:#fff5d4;padding:12px;border-radius:8px}
@media(hover:hover){.film button:enabled:hover{border-color:#18583f;box-shadow:inset 0 0 0 1px #18583f}}
@container(min-width:620px){.subtitle{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}}
@container(max-width:619px){
  .answers{grid-template-columns:1fr;gap:8px}
  .film button,.film select{padding:7px 8px;font-size:15px}
  .film h3{font-size:17px}
  .film .controls{gap:4px}
  .question,.report{padding:12px}
  .film .subtitle{min-height:3.1em}
}
</style>
