<script setup>
import { onMounted, onBeforeUnmount, shallowRef, ref, nextTick, watch } from 'vue';
import { dailyQuote } from './daily-quotes.js';

const props = defineProps({ storage: { type: Object, required: true } });
const key = 'growing-daily-quote-read-v1';
const quote = shallowRef(dailyQuote()), dialog = ref(), reading = ref(), canConfirm = ref(false), notice = ref('');
let timer, observer, marker = '', remembered = '', opener, alive = true;
function checkEnd() {
  const el = reading.value;
  if (el && el.scrollHeight - el.scrollTop - el.clientHeight <= 8) canConfirm.value = true;
}
async function open() {
  if (dialog.value?.open) return;
  opener = document.activeElement;
  canConfirm.value = false;
  dialog.value.showModal();
  await nextTick();
  if (!alive) return;
  reading.value.scrollTop = 0;
  reading.value.focus();
  checkEnd();
}
function refresh() {
  clearTimeout(timer);
  const now = new Date(), next = dailyQuote(now);
  const today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}:${next.id}`;
  if (marker !== today) {
    marker = today; quote.value = next; canConfirm.value = false;
    if (reading.value) reading.value.scrollTop = 0;
    nextTick(checkEnd);
  }
  let read = remembered === marker;
  try { read ||= props.storage.getItem(key) === marker; } catch { /* Reading remains available when storage is unavailable. */ }
  if (!read && !document.hidden) void open();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 100);
}
function confirm() {
  if (!canConfirm.value) return;
  remembered = marker;
  try { props.storage.setItem(key, marker); notice.value = ''; }
  catch { notice.value = '已阅读；本机暂无法保存，重新打开可能再次提示。'; }
  dialog.value.close();
  if (opener?.isConnected && opener !== document.body) opener.focus();
  else document.querySelector('.daily-quote-reopen')?.focus();
}
watch(() => props.storage, () => { remembered = ''; notice.value = ''; if (dialog.value?.open) dialog.value.close(); refresh(); });
onMounted(() => {
  observer = new ResizeObserver(checkEnd); observer.observe(reading.value);
  refresh();
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
});
onBeforeUnmount(() => {
  alive = false; clearTimeout(timer); observer?.disconnect(); dialog.value?.close();
  document.removeEventListener('visibilitychange', refresh);
  window.removeEventListener('pageshow', refresh);
});
</script>

<template>
  <div class="daily-quote-entry">
    <button type="button" class="daily-quote-reopen" @click="open">每日一句<span>再读一遍 ↗</span></button>
    <p v-if="notice" class="daily-quote-notice" role="status">{{ notice }}</p>
  </div>
  <dialog ref="dialog" class="daily-quote-dialog" aria-labelledby="daily-quote-title" :data-quote-id="quote.id" @cancel.prevent>
    <header><span class="daily-quote-eyebrow">开始今天的学习前</span><h2 id="daily-quote-title">每日一句</h2></header>
    <div ref="reading" class="daily-quote-text" tabindex="0" aria-label="每日一句原文，可向下滚动阅读" @scroll="checkEnd">{{ quote.text }}</div>
    <footer>
      <p v-if="!canConfirm" class="daily-quote-hint" role="status">向下阅读至末尾</p>
      <button type="button" class="daily-quote-confirm" :disabled="!canConfirm" @click="confirm">我已阅读，开始学习</button>
    </footer>
  </dialog>
</template>

<style scoped>
.daily-quote-entry{margin-top:24px;border-top:1px solid #dce4dc}
.daily-quote-entry .daily-quote-reopen{display:flex;align-items:center;justify-content:space-between;gap:16px;width:100%;min-height:48px;padding:16px 0;border:0;background:transparent;color:#466d58;font:inherit;font-size:13px;cursor:pointer}
.daily-quote-reopen span{font-size:12px;color:#64766b}
.daily-quote-dialog{box-sizing:border-box;width:520px;max-width:calc(100vw - 32px);max-height:calc(100dvh - 48px);margin:auto;padding:28px;border:1px solid #dce4dc;border-radius:18px;background:#fffefb;color:#26382f;box-shadow:0 24px 80px #172f2429;font:16px/1.85 system-ui,"Microsoft YaHei",sans-serif;overflow:hidden}
.daily-quote-dialog[open]{display:flex;flex-direction:column;gap:20px}
.daily-quote-dialog::backdrop{background:#14251e80}
.daily-quote-dialog header,.daily-quote-dialog footer{flex-shrink:0}
.daily-quote-eyebrow{font-size:12px;color:#64766b;letter-spacing:1px}
.daily-quote-dialog h2{margin:6px 0 0;font-size:25px;line-height:1.4;font-weight:600}
.daily-quote-text{min-height:0;overflow-y:auto;overscroll-behavior:contain;white-space:pre-wrap;overflow-wrap:anywhere;padding:2px 6px 6px 2px;scrollbar-width:thin}
.daily-quote-dialog .daily-quote-confirm{width:100%;min-height:48px;padding:12px 16px;border:0;border-radius:10px;background:#2f694f;color:white;font:inherit;font-size:15px;font-weight:600;cursor:pointer}
.daily-quote-dialog .daily-quote-confirm:disabled{background:#e4ebe5;color:#6b7b70;cursor:default}
.daily-quote-hint{margin:0 0 10px;color:#64766b;text-align:center;font-size:12px}
.daily-quote-notice{font-size:12px;color:#64766b}
.daily-quote-text:focus-visible,.daily-quote-reopen:focus-visible,.daily-quote-confirm:focus-visible{outline:2px solid #466d58;outline-offset:2px}
@media(max-width:600px){.daily-quote-dialog{padding:22px;max-height:calc(100dvh - 32px);font-size:16px}.daily-quote-dialog[open]{gap:16px}.daily-quote-dialog h2{font-size:23px}}
</style>
