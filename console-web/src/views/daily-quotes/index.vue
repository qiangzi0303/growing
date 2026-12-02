<script setup lang="ts">
import { computed, h, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue';
import { NAlert, NButton, NDataTable, NModal, NSwitch } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { loadDailyQuotes, saveDailyQuotes } from '@/features/daily-quotes/api';
import type { DailyQuote, DailyQuoteConfig } from '@/features/daily-quotes/api';
import QuoteEditor from '@/features/daily-quotes/quote-editor.vue';
import { useAuthStore } from '@/store/modules/auth';

const auth = useAuthStore();
const rows = shallowRef<DailyQuote[]>([]);
const revision = ref(0), loaded = ref(false), loading = ref(false), saving = ref(false);
const error = ref(''), message = ref(''), editorError = ref('');
const draft = ref<DailyQuote | null>(null), initialDraft = ref('');
const busy = computed(() => loading.value || saving.value);
const enabledCount = computed(() => rows.value.filter(row => row.enabled).length);
const draftChanged = computed(() => draft.value !== null && JSON.stringify(draft.value) !== initialDraft.value);
const editorTitle = computed(() => rows.value.some(row => row.id === draft.value?.id) ? '编辑每日一句' : '新增每日一句');
let controller = new AbortController(), generation = 0;

function clear() {
  generation++; controller.abort(); controller = new AbortController();
  rows.value = []; revision.value = 0; draft.value = null; initialDraft.value = '';
  loaded.value = false; loading.value = false; saving.value = false;
  error.value = ''; message.value = ''; editorError.value = '';
}
function accept(config: DailyQuoteConfig) {
  rows.value = config.quotes; revision.value = config.revision; loaded.value = true;
}
async function load() {
  if (busy.value || auth.profile?.role !== 'Admin') return;
  const current = generation; loading.value = true; error.value = ''; message.value = '';
  try { const result = await loadDailyQuotes(controller.signal); if (current === generation) accept(result); }
  catch (cause) { if (current === generation) error.value = cause instanceof Error ? cause.message : '内容加载失败，请重试。'; }
  finally { if (current === generation) loading.value = false; }
}
async function persist(next: DailyQuote[]): Promise<boolean> {
  if (!loaded.value || busy.value || auth.profile?.role !== 'Admin') return false;
  const current = generation; saving.value = true; error.value = ''; message.value = ''; editorError.value = '';
  try {
    const result = await saveDailyQuotes({ revision: revision.value, quotes: next }, controller.signal);
    if (current !== generation) return false;
    accept(result); message.value = '已保存'; return true;
  } catch (cause) {
    if (current === generation) {
      const reason = cause instanceof Error ? cause.message : '保存失败，请重试。';
      if (draft.value) editorError.value = reason; else error.value = reason;
    }
    return false;
  } finally { if (current === generation) saving.value = false; }
}
function edit(row: DailyQuote) {
  if (busy.value || auth.profile?.role !== 'Admin') return;
  draft.value = structuredClone(row); initialDraft.value = JSON.stringify(draft.value); editorError.value = '';
}
function add() {
  if (!loaded.value || rows.value.length >= 60) return;
  edit({ id: crypto.randomUUID(), text: '', enabled: true });
}
function updateContent(value: Pick<DailyQuote, 'text' | 'content'>) {
  if (draft.value && !saving.value) draft.value = { ...draft.value, ...value };
}
function closeEditor() {
  if (saving.value || (draftChanged.value && !window.confirm('放弃本次未保存的编辑？'))) return;
  draft.value = null; editorError.value = '';
}
async function saveEditor() {
  const row = draft.value;
  if (!row || busy.value) return;
  if (!row.text.trim() || row.text.length > 8000) { editorError.value = '正文须填写 1—8000 个字符。'; return; }
  const exists = rows.value.some(item => item.id === row.id);
  const next = exists ? rows.value.map(item => item.id === row.id ? { ...row } : item) : [...rows.value, { ...row }];
  if (await persist(next)) draft.value = null;
}
function remove(row: DailyQuote) {
  if (busy.value || !window.confirm('确定删除这条每日一句？')) return;
  void persist(rows.value.filter(item => item.id !== row.id));
}
function move(index: number, direction: number) {
  const target = index + direction;
  if (busy.value || target < 0 || target >= rows.value.length) return;
  const next = [...rows.value]; [next[index], next[target]] = [next[target], next[index]]; void persist(next);
}
function toggle(row: DailyQuote, enabled: boolean) {
  void persist(rows.value.map(item => item.id === row.id ? { ...item, enabled } : item));
}
function rowKey(row: DailyQuote) { return row.id; }
function rowProps(row: DailyQuote) { return { class: 'quote-row', 'data-quote-id': row.id }; }
const columns = computed<DataTableColumns<DailyQuote>>(() => [
  { title: '顺序', key: 'number', width: 66, align: 'center', render: (_, index) => String(index + 1).padStart(2, '0') },
  { title: '内容', key: 'text', minWidth: 220, render: row => h('div', { class: 'quote-summary' }, [
    h('span', { class: 'quote-excerpt' }, row.text.replace(/\s+/g, ' ').trim()),
    h('span', { class: 'quote-meta' }, `${row.text.length} 字${row.content ? ' · 富文本' : ''}`)
  ]) },
  { title: '状态', key: 'enabled', width: 96, render: (row, index) => h(NSwitch, { value: row.enabled, disabled: busy.value, 'aria-label': `第 ${index + 1} 条启用`, 'onUpdate:value': (enabled: boolean) => toggle(row, enabled) }, { checked: () => '启用', unchecked: () => '停用' }) },
  { title: '排序', key: 'order', width: 116, render: (_, index) => h('div', { class: 'row-actions' }, [
    h(NButton, { size: 'small', quaternary: true, disabled: busy.value || index === 0, 'aria-label': `上移第 ${index + 1} 条`, 'data-action': 'up', onClick: () => move(index, -1) }, { default: () => '↑' }),
    h(NButton, { size: 'small', quaternary: true, disabled: busy.value || index === rows.value.length - 1, 'aria-label': `下移第 ${index + 1} 条`, 'data-action': 'down', onClick: () => move(index, 1) }, { default: () => '↓' })
  ]) },
  { title: '操作', key: 'actions', width: 136, fixed: 'right', render: (row, index) => h('div', { class: 'row-actions' }, [
    h(NButton, { size: 'small', secondary: true, type: 'primary', disabled: busy.value, 'aria-label': `编辑第 ${index + 1} 条`, 'data-action': 'edit', onClick: () => edit(row) }, { default: () => '编辑' }),
    h(NButton, { size: 'small', quaternary: true, disabled: busy.value, 'aria-label': `删除第 ${index + 1} 条`, 'data-action': 'remove', onClick: () => remove(row) }, { default: () => '删除' })
  ]) }
]);
watch(() => [auth.profile?.id, auth.profile?.role, auth.sessionRevision], clear, { flush: 'sync' });
onMounted(load);
onUnmounted(clear);
</script>

<template>
  <main class="console-page daily-quotes-admin">
    <header class="page-head"><h1>每日一句</h1><p class="page-description">按启用顺序每日轮播，全部停用后不再显示。</p></header>
    <NAlert v-if="auth.profile?.role !== 'Admin'" type="warning">仅管理员可管理每日一句。</NAlert>
    <template v-else>
      <NAlert v-if="error" type="error" role="alert">{{ error }}</NAlert>
      <NAlert v-if="message" type="success" role="status">{{ message }}</NAlert>
      <section class="quote-sheet" aria-label="每日一句列表" :aria-busy="busy">
        <div class="quote-toolbar">
          <span class="quote-count">共 {{ rows.length }} 条<span class="quote-count-divider">/</span>{{ enabledCount }} 条启用</span>
          <div class="toolbar-actions">
            <NButton :loading="loading" :disabled="busy" data-action="reload" @click="load">刷新</NButton>
            <NButton type="primary" :disabled="busy || !loaded || rows.length >= 60" data-action="add" @click="add">新增内容</NButton>
          </div>
        </div>
        <NDataTable aria-label="每日一句表格" :columns="columns" :data="rows" :row-key="rowKey" :row-props="rowProps" :loading="loading" :scroll-x="720" :bordered="false" :single-line="true">
          <template #empty>{{ loaded ? '暂无内容，点击「新增内容」开始添加。' : '尚未加载内容' }}</template>
        </NDataTable>
      </section>
      <NModal v-if="draft" :show="true" preset="card" class="quote-edit-modal" :title="editorTitle" :bordered="false" :closable="!saving" :mask-closable="false" :close-on-esc="!saving" aria-label="每日一句编辑" @update:show="closeEditor">
        <NAlert v-if="editorError" type="error" role="alert" class="editor-error">{{ editorError }}</NAlert>
        <QuoteEditor :text="draft.text" :content="draft.content" :disabled="saving" @change="updateContent" />
        <div class="editor-meta"><span>正文</span><span :class="{ 'over-limit': draft.text.length > 8000 }">{{ draft.text.length }} / 8000</span></div>
        <template #footer><div class="editor-footer"><NButton :disabled="saving" @click="closeEditor">取消</NButton><NButton type="primary" :loading="saving" :disabled="saving" data-action="save-editor" @click="saveEditor">保存</NButton></div></template>
      </NModal>
    </template>
  </main>
</template>

<style scoped>
.daily-quotes-admin { width: 100%; max-width: 1120px; gap: 20px; }
.quote-sheet { min-width: 0; overflow: hidden; border: 1px solid #e0e7e2; border-radius: 10px; background: #fff; }
.quote-toolbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding: 18px 20px; }
.quote-count { font-size: 14px; color: #53665a; font-variant-numeric: tabular-nums; }.quote-count-divider { margin: 0 12px; color: #b8c6bd; }
.toolbar-actions, .editor-footer { display: flex; align-items: center; gap: 10px; }.editor-footer { justify-content: flex-end; }
.quote-sheet :deep(.n-data-table) { --n-th-color: #f3f6f4 !important; --n-td-color: #fff !important; --n-border-color: #e5ebe7 !important; --n-td-color-hover: #f8faf8 !important; --n-th-text-color: #596b60 !important; font-size: 14px; }
.quote-sheet :deep(.n-data-table-th) { height: 44px; font-weight: 600; }.quote-sheet :deep(.n-data-table-td) { padding-top: 16px; padding-bottom: 16px; }
.quote-sheet :deep(.quote-excerpt) { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; line-height: 1.7; overflow-wrap: anywhere; }
.quote-sheet :deep(.quote-meta) { display: block; margin-top: 5px; font-size: 12px; color: #7a897f; }
.quote-sheet :deep(.row-actions) { display: flex; gap: 6px; align-items: center; }
.editor-error { margin-bottom: 14px; }.editor-meta { display: flex; justify-content: space-between; margin-top: 10px; font-size: 12px; color: #748279; }.over-limit { color: #c43c3c; }
:global(.quote-edit-modal) { width: min(760px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); overflow-y: auto; }
:global(html.dark) .quote-sheet { background: #1e2822; border-color: #3a473f; }
:global(html.dark) .quote-sheet :deep(.n-data-table) { --n-th-color: #26342c !important; --n-td-color: #1e2822 !important; --n-border-color: #3a473f !important; --n-td-color-hover: #2a392f !important; --n-th-text-color: #b4c5ba !important; }
:global(html.dark) .quote-count { color: #b4c5ba; }
@media(max-width:600px) { .quote-toolbar { padding: 14px; }.quote-count { flex-basis: 100%; }.toolbar-actions { margin-left: auto; } }
</style>
