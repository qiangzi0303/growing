<script setup>
import { onMounted, onBeforeUnmount, shallowRef } from 'vue';
import { dailyQuote } from './daily-quotes.js';

const quote = shallowRef(dailyQuote());
let timer;
function refresh() {
  clearTimeout(timer);
  const now = new Date();
  quote.value = dailyQuote(now);
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 100);
}
onMounted(() => {
  refresh();
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
});
onBeforeUnmount(() => {
  clearTimeout(timer);
  document.removeEventListener('visibilitychange', refresh);
  window.removeEventListener('pageshow', refresh);
});
</script>

<template>
  <details :key="quote.id" class="daily-quote" :data-quote-id="quote.id">
    <summary>
      <span class="daily-quote-heading">每日一句</span>
      <span class="daily-quote-preview">{{ quote.preview }}</span>
      <span class="daily-quote-toggle"><span class="daily-quote-expand">展开原文</span><span class="daily-quote-collapse">收起</span><span class="daily-quote-arrow" aria-hidden="true">⌄</span></span>
    </summary>
    <div class="daily-quote-text">{{ quote.text }}</div>
  </details>
</template>

<style scoped>
.daily-quote{margin-top:24px;border-top:1px solid #dce4dc;color:#26382f}
.daily-quote summary{display:grid;grid-template-columns:1fr auto;align-items:start;gap:10px 20px;padding:18px 0;cursor:pointer;list-style:none;-webkit-tap-highlight-color:transparent}
.daily-quote summary::-webkit-details-marker{display:none}
.daily-quote summary:focus-visible{outline:2px solid #466d58;outline-offset:4px;border-radius:4px}
.daily-quote-heading{font-size:12px;line-height:20px;font-weight:600;color:#64766b;letter-spacing:1px}
.daily-quote-preview{grid-column:1/-1;grid-row:2;font-size:16px;line-height:1.8;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;white-space:normal}
.daily-quote-toggle{grid-column:2;grid-row:1;display:flex;align-items:center;gap:8px;font-size:12px;line-height:20px;color:#466d58}
.daily-quote-arrow{font-size:18px;line-height:16px}
.daily-quote-collapse,.daily-quote[open] .daily-quote-expand,.daily-quote[open] .daily-quote-preview{display:none}
.daily-quote[open] .daily-quote-collapse{display:inline}
.daily-quote[open] .daily-quote-arrow{transform:rotate(180deg)}
.daily-quote-text{max-width:44em;padding:0 0 20px;font-size:16px;line-height:1.9;white-space:pre-wrap;overflow-wrap:anywhere}
@media(max-width:600px){.daily-quote{margin-top:20px}.daily-quote-preview,.daily-quote-text{font-size:15px}.daily-quote-text{padding-right:48px}}
</style>
