<script setup>
import { computed, ref, watch } from 'vue';
import { Icon } from 'vant';
import VideoChallenge from './VideoChallenge.vue';
import LinkingFilm from './LinkingFilm.vue';
import { videoQuestions } from './video-challenge.js';
import 'vant/es/icon/style';

const props = defineProps({
  videos: { type: Array, required: true },
  practice: Object,
  mediaDir: { type: String, default: 'english-lesson-videos' }
});
const requested = props.practice && new URLSearchParams(location.search).get('video');
const selected = ref(Math.max(0,props.videos.findIndex(item=>item.id===requested)));
const lesson = computed(() => props.videos[selected.value]);
const questions = computed(() => props.practice && videoQuestions[lesson.value.id]);
watch(selected,()=>{
  if(!props.practice)return;
  const url=new URL(location.href);
  url.searchParams.set('video',lesson.value.id);
  history.replaceState(history.state,'',url);
});
const player = ref(null);
const challenge = ref(null);
const source = ref('');
const failed = ref(false);
const ready = ref(false);
const chapter = ref(0);
const retry = ref(0);
const clock = seconds => [Math.floor(seconds / 60), Math.floor(seconds % 60)]
  .map(n => String(n).padStart(2, '0')).join(':');

watch([lesson, retry], async ([video], _, onCleanup) => {
  const request = new AbortController();
  let blobUrl;
  onCleanup(() => {
    request.abort();
    player.value?.pause();
    if (blobUrl) URL.revokeObjectURL(blobUrl);
  });
  failed.value = ready.value = false;
  source.value = '';
  chapter.value = 0;
  if (video.id === 'u6-linking') return;
  const url = props.mediaDir + '/' + video.id + '.mp4';
  if (location.protocol === 'file:') {
    source.value = url;
    return;
  }
  try {
    // Static previews may return the entire MP4 instead of supporting byte ranges.
    const res = await fetch(url, { headers: { Range: 'bytes=0-0' }, signal: request.signal });
    if (!res.ok) throw new Error('Video unavailable');
    if (res.status === 206) {
      if (!request.signal.aborted) source.value = url;
      return;
    }
    const blob = await res.blob();
    if (!request.signal.aborted) source.value = blobUrl = URL.createObjectURL(blob);
  } catch {
    if (!request.signal.aborted) failed.value = true;
  }
}, { immediate: true });

function seek(event) {
  chapter.value = Number(event.target.value);
  player.value.currentTime = lesson.value.chapters[chapter.value][0];
}
function syncChapter(event) {
  const time = event.target.currentTime;
  chapter.value = Math.max(0, lesson.value.chapters.findLastIndex(([start]) => start <= time));
}
</script>

<template>
  <section class="english-videos" aria-label="视频讲解">
    <div class="screen">
      <h2>{{ lesson.title }}</h2>
      <LinkingFilm v-if="lesson.id === 'u6-linking'" :practice="practice" :media-dir="mediaDir" />
      <template v-else>
      <div v-if="failed && !challenge?.open" class="video-error" role="alert">
        <span>暂时无法播放这节课</span>
        <button type="button" @click="retry++"><Icon name="replay" aria-hidden="true" /> 重新加载</button>
      </div>
      <video v-else-if="source && !failed" v-show="!challenge?.open" ref="player" :key="lesson.id" :src="source"
        :poster="mediaDir + '/' + lesson.id + '.jpg'"
        :aria-label="lesson.title" controls playsinline preload="metadata"
        @loadedmetadata="ready = true" @timeupdate="syncChapter" @error="failed = true"/>
      <img v-else-if="!challenge?.open" class="cover" :src="mediaDir + '/' + lesson.id + '.jpg'" alt="" />
      <VideoChallenge v-if="questions" :key="lesson.id" ref="challenge"
        :questions="questions" :lesson="lesson" :store="practice" :player="ready && !failed ? player : null"/>
      <label v-if="!challenge?.open" class="chapters">
        <span>章节</span>
        <select :value="chapter" :disabled="!ready || failed" @change="seek">
          <option v-for="([start, title], i) in lesson.chapters" :key="start" :value="i">{{ clock(start) }}　{{ title }}</option>
        </select>
      </label>
      </template>
    </div>
    <nav v-if="videos.length > 1" aria-label="本单元视频">
      <h3>本单元视频</h3>
      <button v-for="(item, i) in videos" :key="item.id" type="button"
        :aria-current="i === selected ? 'true' : undefined" @click="selected = i">
        <Icon :name="i === selected ? 'play-circle' : 'play-circle-o'" size="21" aria-hidden="true" />
        <span>{{ item.title }}</span><time :datetime="'PT' + item.seconds + 'S'">{{ clock(item.seconds) }}</time>
      </button>
    </nav>
  </section>
</template>

<style scoped>
.english-videos{display:grid;grid-template-columns:minmax(0,1fr);gap:24px;align-items:start;margin:18px auto 0;color:var(--ui-ink,#192921)}
.screen{min-width:0;width:100%;max-width:900px;justify-self:center}
.english-videos h2,.english-videos h3{font-size:20px;line-height:1.4;margin:0 0 12px;font-weight:650}
.english-videos h3{font-size:17px;margin-bottom:8px}
.english-videos video,.cover,.video-error{display:block;width:100%;aspect-ratio:16/9;background:#101616;border-radius:8px;object-fit:contain}
.chapters{display:flex;align-items:center;gap:12px;margin-top:12px;font-size:15px;font-weight:600}
.chapters select{flex:1;min-width:0;width:100%;height:46px;border-radius:8px;border:1px solid #a0aba6;background:#fff;color:inherit;padding:0 10px;font:inherit;font-weight:400;text-overflow:ellipsis}
.english-videos button{display:flex;align-items:center;min-height:50px;padding:10px 12px;gap:10px;border:0;border-radius:8px;color:inherit;background:transparent;cursor:pointer;font:inherit;text-align:left}
.english-videos nav button{width:100%}
.english-videos time{margin-left:auto;font-size:14px;font-variant-numeric:tabular-nums}
.english-videos button[aria-current],.video-error button{background:#e0eee7;color:#185138;font-weight:600}
.english-videos :focus-visible{outline:3px solid var(--ui-accent,#22634b);outline-offset:2px}
.english-videos .video-error{display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center;color:white}
@media(hover:hover){.english-videos nav button:not([aria-current]):hover{background:#ebeeed}}
@media(min-width:920px){.english-videos:has(nav){grid-template-columns:minmax(0,1fr) 310px}.english-videos h3{line-height:28px;margin-bottom:12px}}
</style>
