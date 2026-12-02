<script setup>
import { onMounted, onBeforeUnmount, shallowRef, ref, nextTick, watch } from 'vue';
import { dailyQuote, fetchDailyQuotes, quoteCacheKey, validateQuoteData } from './daily-quotes.js';
import { DailyQuoteContent } from './daily-quote-rich-text.js';

const props = defineProps({ storage: { type: Object, required: true } });
const key = 'growing-daily-quote-read-v1';
const quote = shallowRef(null), dialog = ref(), reading = ref(), canConfirm = ref(false), notice = ref(''), loading = ref(false);
let timer, observer, marker = '', remembered = '', opener, alive = true;
let loadId = 0, controller, loadedDay = '';
let scrollFrame, scrollStarted = 0, scrollLast = 0, scrollPosition = 0;
const scrollPaused = ref(false);
function stopScroll() { cancelAnimationFrame(scrollFrame); scrollFrame = undefined; }
function pauseScroll() { scrollPaused.value = true; }
function startScroll() {
  stopScroll(); scrollPaused.value = false; scrollStarted = 0; scrollLast = 0;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  function step(time) {
    const el = reading.value;
    if (!alive || !dialog.value?.open || !el) return;
    if (!scrollStarted) scrollStarted = time;
    if (scrollPaused.value || document.hidden || time - scrollStarted < 1800) scrollPosition = el.scrollTop;
    else {
      scrollPosition += Math.min(time - (scrollLast || time), 50) * .012;
      el.scrollTop = scrollPosition;
      checkEnd();
      if (el.scrollHeight - el.scrollTop - el.clientHeight <= 1) return;
    }
    scrollLast = time; scrollFrame = requestAnimationFrame(step);
  }
  scrollPosition = 0; scrollFrame = requestAnimationFrame(step);
}
function checkEnd() {
  const el = reading.value;
  if (el && el.scrollHeight - el.scrollTop - el.clientHeight <= 8) canConfirm.value = true;
}
async function open() {
  if (!quote.value) { await refresh(true); return; }
  if (dialog.value?.open) return;
  opener = document.activeElement;
  canConfirm.value = false;
  dialog.value.showModal();
  await nextTick();
  if (!alive) return;
  reading.value.scrollTop = 0;
  dialog.value.focus();
  checkEnd();
  startScroll();
}
async function refresh(force = false) {
  clearTimeout(timer);
  const now = new Date(), day = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 100);
  // Keep an ongoing read stable when visibility events arrive.
  if (force !== true && dialog.value?.open && loadedDay === day) return;
  const request = ++loadId, storage = props.storage;
  controller?.abort(); controller = new AbortController();
  const currentController = controller, timeout = setTimeout(() => currentController.abort(), 8000);
  loading.value = true;
  let data, offline = false;
  try {
    data = await fetchDailyQuotes(currentController.signal);
    if (!alive || request !== loadId || storage !== props.storage) return;
    try { storage.setItem(quoteCacheKey, JSON.stringify(data)); } catch { /* Reading can proceed without caching. */ }
  } catch {
    if (!alive || request !== loadId || storage !== props.storage) return;
    try { data = validateQuoteData(JSON.parse(storage.getItem(quoteCacheKey))); offline = true; } catch { /* No trusted backend cache. */ }
  } finally { clearTimeout(timeout); if (alive && request === loadId) loading.value = false; }
  if (!data) { notice.value = '暂时无法读取每日一句，请点击重试。'; return; }
  notice.value = offline ? '当前离线，显示上次保存的内容。' : '';
  const next = dailyQuote(data, now); loadedDay = day;
  if (!next) { quote.value = null; marker = ''; stopScroll(); dialog.value?.close(); return; }
  const today = `${day}:${next.id}:${data.revision}`;
  if (marker !== today) {
    marker = today; quote.value = next; canConfirm.value = false;
    if (reading.value) reading.value.scrollTop = 0;
    nextTick(() => { checkEnd(); if (dialog.value?.open) startScroll(); });
  }
  let read = remembered === marker;
  try { read ||= props.storage.getItem(key) === marker; } catch { /* Reading remains available when storage is unavailable. */ }
  if (!read && !document.hidden) void open();
}
function confirm() {
  if (!canConfirm.value) return;
  remembered = marker;
  try { props.storage.setItem(key, marker); notice.value = ''; }
  catch { notice.value = '已阅读；本机暂无法保存，重新打开可能再次提示。'; }
  stopScroll();
  dialog.value.close();
  if (opener?.isConnected && opener !== document.body) opener.focus();
  else document.querySelector('.daily-quote-reopen')?.focus();
}
watch(() => props.storage, () => { ++loadId; controller?.abort(); stopScroll(); quote.value = null; marker = ''; loadedDay = ''; remembered = ''; notice.value = ''; if (dialog.value?.open) dialog.value.close(); refresh(); });
onMounted(() => {
  observer = new ResizeObserver(checkEnd); observer.observe(reading.value);
  refresh();
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
});
onBeforeUnmount(() => {
  alive = false; ++loadId; controller?.abort(); stopScroll(); clearTimeout(timer); observer?.disconnect(); dialog.value?.close();
  document.removeEventListener('visibilitychange', refresh);
  window.removeEventListener('pageshow', refresh);
});
</script>

<template>
  <div v-if="quote || loading || notice" class="daily-quote-entry">
    <button type="button" class="daily-quote-reopen" :disabled="loading" @click="open">每日一句<span>{{ loading ? '正在读取…' : quote ? '再读一遍 ↗' : '重试' }}</span></button>
    <p v-if="notice" class="daily-quote-notice" role="status">{{ notice }}</p>
  </div>
  <dialog ref="dialog" class="daily-quote-dialog" tabindex="-1" aria-label="每日一句阅读" :data-quote-id="quote?.id" @cancel.prevent>
    <div ref="reading" class="daily-quote-text" tabindex="0" aria-label="每日一句原文，可上下滚动阅读" @scroll="checkEnd" @mouseenter="pauseScroll" @mouseleave="scrollPaused=false" @pointerdown="pauseScroll" @wheel.passive="pauseScroll" @touchstart.passive="pauseScroll" @keydown="pauseScroll"><DailyQuoteContent v-if="quote?.content" :content="quote.content" /><template v-else>{{ quote?.text }}</template></div>
    <footer>
      <p v-if="!canConfirm" class="daily-quote-hint" role="status">向下阅读至末尾</p>
      <button type="button" class="daily-quote-confirm" :disabled="!canConfirm" @click="confirm">开始</button>
    </footer>
  </dialog>
</template>

<style scoped>
.daily-quote-entry{margin-top:24px;border-top:1px solid #dce4dc}
.daily-quote-entry .daily-quote-reopen{display:flex;align-items:center;justify-content:space-between;gap:16px;width:100%;min-height:48px;padding:16px 0;border:0;background:transparent;color:#466d58;font:inherit;font-size:13px;cursor:pointer}
.daily-quote-reopen span{font-size:12px;color:#64766b}
.daily-quote-dialog{box-sizing:border-box;width:480px;max-width:calc(100vw - 32px);max-height:calc(100dvh - 32px);margin:auto;padding:24px;border:1px solid #dce4dc;border-radius:16px;background:#fffefb;color:#26382f;box-shadow:0 24px 80px #172f2429;font:17px/1.9 system-ui,"Microsoft YaHei",sans-serif;overflow:hidden}
.daily-quote-dialog[open]{display:flex;flex-direction:column;gap:16px}
.daily-quote-dialog:focus{outline:none}
.daily-quote-dialog::backdrop{background:#14251e80}
.daily-quote-dialog footer{flex-shrink:0}
.daily-quote-text{min-height:0;max-height:min(200px,36dvh);overflow-y:auto;overscroll-behavior:contain;white-space:pre-wrap;overflow-wrap:anywhere;padding:0 10px 0 0;scrollbar-width:thin;scrollbar-color:#b9cabb transparent}
.daily-quote-text :deep(.daily-quote-rich){white-space:normal}
.daily-quote-text :deep(p){margin:0 0 .8em;white-space:pre-wrap;min-height:1em}
.daily-quote-text :deep(h2),.daily-quote-text :deep(h3){margin:.8em 0 .4em;font-weight:650;line-height:1.5}
.daily-quote-text :deep(h2){font-size:1.2em}.daily-quote-text :deep(h3){font-size:1.08em}
.daily-quote-text :deep(ul),.daily-quote-text :deep(ol){margin:.6em 0;padding-left:1.6em}
.daily-quote-text :deep(ul){list-style:disc}.daily-quote-text :deep(ol){list-style:decimal}
.daily-quote-text :deep(li > p){margin-bottom:.25em}
.daily-quote-text :deep(blockquote){margin:.8em 0;padding-left:1em;border-left:3px solid #9cb4a2;color:#4b6254}
.daily-quote-text :deep(hr){margin:1em 0;border:0;border-top:1px solid #dce4dc}
.daily-quote-text :deep(.daily-quote-rich > :first-child){margin-top:0}.daily-quote-text :deep(.daily-quote-rich > :last-child){margin-bottom:0}
.daily-quote-dialog footer{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding-top:12px;border-top:1px solid #e6ebe4}
.daily-quote-dialog .daily-quote-confirm{width:100px;flex-shrink:0;min-height:44px;padding:8px 20px;border:0;border-radius:8px;background:#2f694f;color:white;font:inherit;font-size:15px;font-weight:600;cursor:pointer}
.daily-quote-dialog .daily-quote-confirm:disabled{background:#e4ebe5;color:#6b7b70;cursor:default}
.daily-quote-hint{margin:0;color:#64766b;font-size:12px}
.daily-quote-notice{font-size:12px;color:#64766b}
.daily-quote-text:focus-visible,.daily-quote-reopen:focus-visible,.daily-quote-confirm:focus-visible{outline:2px solid #466d58;outline-offset:2px}
@media(max-width:600px){.daily-quote-dialog{padding:20px;font-size:16px}.daily-quote-text{max-height:min(240px,40dvh)}}
</style>
