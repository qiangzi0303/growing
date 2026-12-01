<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { NAlert, NButton, NCard, NEmpty, NInput, NSwitch } from 'naive-ui';
import { loadDailyQuotes, saveDailyQuotes } from '@/features/daily-quotes/api';
import type { DailyQuote, DailyQuoteConfig } from '@/features/daily-quotes/api';
import { useAuthStore } from '@/store/modules/auth';

const auth = useAuthStore();
const rows = ref<DailyQuote[]>([]);
const revision = ref(0);
const baseline = ref('[]');
const loaded = ref(false);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const message = ref('');
const dirty = computed(() => JSON.stringify(rows.value) !== baseline.value);
const busy = computed(() => loading.value || saving.value);
let controller = new AbortController();
let generation = 0;

function clear() {
  generation++; controller.abort(); controller = new AbortController();
  rows.value = []; revision.value = 0; baseline.value = '[]';
  loaded.value = false; loading.value = false; saving.value = false; error.value = ''; message.value = '';
}
function accept(config: DailyQuoteConfig) {
  rows.value = config.quotes.map(row => ({ ...row }));
  revision.value = config.revision; baseline.value = JSON.stringify(rows.value); loaded.value = true;
}
async function load() {
  if (busy.value || auth.profile?.role !== 'Admin') return;
  if (dirty.value && !window.confirm('重新加载会放弃未保存的修改，是否继续？')) return;
  const current = generation; loading.value = true; error.value = ''; message.value = '';
  try { const result = await loadDailyQuotes(controller.signal); if (current === generation) accept(result); }
  catch (cause) { if (current === generation) error.value = cause instanceof Error ? cause.message : '内容加载失败，请重试。'; }
  finally { if (current === generation) loading.value = false; }
}
function add() {
  if (!loaded.value || busy.value || rows.value.length >= 60 || auth.profile?.role !== 'Admin') return;
  rows.value = [...rows.value, { id: crypto.randomUUID(), text: '', enabled: true }]; message.value = '';
}
function remove(id: string) {
  if (busy.value || auth.profile?.role !== 'Admin') return;
  rows.value = rows.value.filter(row => row.id !== id); message.value = '';
}
function move(index: number, direction: number) {
  const target = index + direction;
  if (busy.value || auth.profile?.role !== 'Admin' || target < 0 || target >= rows.value.length) return;
  const next = [...rows.value]; [next[index], next[target]] = [next[target], next[index]]; rows.value = next; message.value = '';
}
async function save() {
  if (!loaded.value || busy.value || !dirty.value || auth.profile?.role !== 'Admin') return;
  error.value = ''; message.value = '';
  const invalid = rows.value.findIndex(row => !row.text.trim() || row.text.length > 8000);
  if (invalid >= 0) { error.value = `第 ${invalid + 1} 条正文须填写 1—8000 个字符。`; return; }
  if (rows.value.length > 60) { error.value = '最多保存 60 条内容。'; return; }
  const current = generation; saving.value = true;
  try {
    const result = await saveDailyQuotes({ revision: revision.value, quotes: rows.value.map(row => ({ ...row })) }, controller.signal);
    if (current === generation) { accept(result); message.value = '已保存，学生端将按启用顺序每日轮播。'; }
  } catch (cause) { if (current === generation) error.value = cause instanceof Error ? cause.message : '保存失败，修改已保留。'; }
  finally { if (current === generation) saving.value = false; }
}
onMounted(load);
watch(() => [auth.profile?.id, auth.profile?.role, auth.sessionRevision], clear, { flush: 'sync' });
onUnmounted(clear);
</script>

<template>
  <section class="daily-quotes-admin">
    <header><h1>每日一句</h1><p>按启用内容的排列顺序每日轮播；全部停用时，学生端不显示阅读弹窗。</p></header>
    <NAlert v-if="auth.profile?.role !== 'Admin'" type="warning">仅管理员可管理每日一句。</NAlert>
    <template v-else>
      <NAlert v-if="error" type="error" role="alert">{{ error }}</NAlert>
      <NAlert v-if="message" type="success" role="status">{{ message }}</NAlert>
      <div class="quote-toolbar">
        <NButton type="primary" :loading="saving" :disabled="busy || !loaded || !dirty" data-action="save" @click="save">保存修改</NButton>
        <NButton :disabled="busy || !loaded || rows.length >= 60" data-action="add" @click="add">新增内容</NButton>
        <NButton :loading="loading" :disabled="busy" data-action="reload" @click="load">重新加载</NButton>
        <span v-if="loaded" class="quote-count">{{ rows.filter(row => row.enabled).length }} 条启用 / {{ rows.length }} 条<span v-if="dirty"> · 未保存</span></span>
      </div>
      <NEmpty v-if="loaded && !rows.length" description="暂无内容，可新增后保存。" />
      <NCard v-for="(row, index) in rows" :key="row.id" size="small" :data-quote-id="row.id">
        <div class="quote-row-heading">
          <h2>第 {{ index + 1 }} 条</h2>
          <div class="quote-row-actions">
            <NSwitch v-model:value="row.enabled" :disabled="busy" :aria-label="`第 ${index + 1} 条启用`"><template #checked>启用</template><template #unchecked>停用</template></NSwitch>
            <NButton size="small" :disabled="busy || index === 0" :aria-label="`上移第 ${index + 1} 条`" data-action="up" @click="move(index, -1)">上移</NButton>
            <NButton size="small" :disabled="busy || index === rows.length - 1" :aria-label="`下移第 ${index + 1} 条`" data-action="down" @click="move(index, 1)">下移</NButton>
            <NButton size="small" :disabled="busy" :aria-label="`移除第 ${index + 1} 条`" data-action="remove" @click="remove(row.id)">移除</NButton>
          </div>
        </div>
        <NInput v-model:value="row.text" type="textarea" :disabled="busy" :autosize="{ minRows: 4, maxRows: 12 }" :maxlength="8000" show-count :input-props="{ 'aria-label': `第 ${index + 1} 条正文` }" placeholder="填写完整正文，支持分段换行" />
      </NCard>
    </template>
  </section>
</template>

<style scoped>
.daily-quotes-admin{display:grid;gap:16px;max-width:880px;min-width:0}
.daily-quotes-admin h1{margin:0 0 8px}.daily-quotes-admin header p{margin:0;color:var(--n-text-color,#66736c);line-height:1.7}
.quote-toolbar,.quote-row-actions{display:flex;flex-wrap:wrap;align-items:center;gap:10px}.quote-count{font-size:13px;color:#66736c}
.quote-row-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px}.quote-row-heading h2{font-size:16px;margin:0;white-space:nowrap}
@media(max-width:600px){.quote-row-heading{align-items:flex-start;flex-direction:column}.quote-row-actions{gap:8px}.quote-count{flex-basis:100%}}
</style>
