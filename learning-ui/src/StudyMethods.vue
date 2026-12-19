<script setup>
import { ref, onBeforeUnmount } from 'vue';

const lessons = [
  { title: '明明看懂了，为什么考试还会错？', duration: '01:54', cover: 'study-methods/recall.webp', src: 'study-methods/recall.mp4' },
  { title: '为什么越催，我越不想写作业？', duration: '01:48', cover: 'study-methods/drive.webp', src: 'study-methods/drive.mp4' },
  { title: '如何借助AI让学习效率提高10倍', duration: '02:11', cover: 'study-methods/ai-study.webp', src: 'study-methods/ai-study.mp4' },
];
const selected = ref(null);
const dialog = ref(null), player = ref(null), failed = ref(false);

function play(lesson) {
  selected.value = lesson;
  failed.value = false;
  if (!dialog.value.open) dialog.value.showModal();
  const video = player.value;
  video.src = lesson.src;
  video.play().catch(error => {
    // If autoplay is restricted, the native controls are still available.
    if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') failed.value = true;
  });
}

function stop() {
  const video = player.value;
  video.pause();
  video.removeAttribute('src');
  video.load();
}
onBeforeUnmount(stop);
</script>

<template>
  <section class="methods" aria-labelledby="methods-title">
    <a class="return-home" href="index.html">← 返回首页</a>
    <h1 id="methods-title">学习方法</h1>
    <button v-for="lesson in lessons" :key="lesson.src" type="button" class="lesson" aria-haspopup="dialog" @click="play(lesson)">
      <img :src="lesson.cover" width="72" height="72" alt="">
      <span><span v-for="part in lesson.title.split(/(?<=，|AI)(?=.)/)" :key="part" class="phrase">{{ part }}</span><small>{{ lesson.duration }}</small></span>
      <svg viewBox="0 0 44 44" width="44" height="44" aria-label="播放" role="img">
        <circle cx="22" cy="22" r="21" fill="currentColor"/>
        <path d="M18 14.5 30 22 18 29.5Z" stroke="white" stroke-width="2" stroke-linejoin="round" fill="white"/>
      </svg>
    </button>
    <dialog ref="dialog" :aria-label="selected?.title" @close="stop" @click.self="dialog.close()">
      <header>
        <span>学习方法</span>
        <button type="button" autofocus aria-label="关闭视频" @click="dialog.close()">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m5 5 14 14M19 5 5 19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </button>
      </header>
      <video v-show="!failed" ref="player" controls playsinline preload="none" :aria-label="selected?.title" @error="failed = true"></video>
      <div v-if="failed" class="unavailable" role="alert">
        <p>视频暂时无法播放</p>
        <button type="button" @click="play(selected)">重新播放</button>
      </div>
    </dialog>
  </section>
</template>

<style scoped>
.methods { color: var(--ui-ink,#26382f); }
.return-home { display: inline-flex; align-items: center; min-height: 44px; font-size: 15px; color: #466d58; text-decoration: none; }
.methods h1 { margin: 16px 0 20px; font-size: 26px; font-weight: 600; line-height: 1.4; }
.lesson + .lesson { margin-top: 14px; }
button { border: 0; padding: 0; color: inherit; font: inherit; background: transparent; cursor: pointer; }
button:focus-visible { outline: 3px solid #39896d; outline-offset: 2px; }
.lesson { display: flex; align-items: center; width: 100%; padding: 16px 22px; gap: 18px; text-align: left;
  background: var(--ui-surface,#fff); border: 1px solid var(--ui-line,#dce4dc); border-radius: 16px; }
.lesson img { border-radius: 12px; }
.lesson > span { flex: 1; font-size: 17px; font-weight: 600; line-height: 1.5; }
.phrase { display: inline-block; max-width: 100%; }
.lesson small { display: block; margin-top: 4px; font-size: 14px; color: #53665c; font-weight: 400; }
.lesson svg { color: #24654d; flex: none; }
.lesson:active { background: #edf5ef; }
dialog { width: min(94vw, 465px, calc((100dvh - 88px) * .5625)); max-width: none; max-height: calc(100dvh - 20px);
  border: 0; border-radius: 14px; padding: 0; margin: auto; background: #101513; color: white; }
dialog::backdrop { background: #081510bf; }
header { display: flex; align-items: center; justify-content: space-between; padding: 4px 6px 4px 16px; font-size: 16px; }
header button { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; }
dialog button:active { background: #ffffff29; }
video { display: block; width: 100%; aspect-ratio: 9/16; object-fit: contain; background: black; }
.unavailable { padding: 20px 8px; text-align: center; }
.unavailable button { min-height: 44px; padding: 0 16px; border: 1px solid currentColor; border-radius: 12px; }
@media (max-width: 600px) {
  .lesson { padding: 14px; gap: 12px; border-radius: 14px; }
  .lesson img { width: 60px; height: 60px; }
  .lesson > span { font-size: 16px; }
}
@media (max-width: 355px) {
  .lesson { padding: 12px; gap: 8px; }
  .lesson img { width: 48px; height: 48px; }
}
</style>
