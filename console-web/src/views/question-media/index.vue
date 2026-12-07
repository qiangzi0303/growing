<script setup lang="ts">
import { computed, h, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue';
import { NAlert, NButton, NCard, NDataTable, NForm, NFormItem, NInput, NModal, NSelect, NSpace, NTag } from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { useAuthStore } from '@/store/modules/auth';
import {
  isolatedHtml,
  listMedia,
  modeLabel,
  parseManifest,
  prepareMedia,
  readMedia,
  saveMedia,
  setMediaStatus,
  statusLabel,
  uploadMedia
} from '@/features/question-media/api';
import type { QuestionMedia } from '@/features/question-media/api';

const auth = useAuthStore();
const rows = shallowRef<QuestionMedia[]>([]),
  manifestText = ref(''),
  manifestName = ref('');
const artifact = shallowRef<File | null>(null),
  loading = ref(false),
  saving = ref(false),
  activeId = ref('');
const error = ref(''),
  message = ref(''),
  preview = ref<{ title: string; html?: string; url?: string } | null>(null);
const query = ref(''),
  status = ref('');
const statusOptions = [
  { label: '全部状态', value: '' },
  ...Object.entries(statusLabel).map(([value, label]) => ({ value, label }))
];
const filteredRows = computed(() =>
  rows.value.filter(
    row =>
      (!status.value || row.status === status.value) &&
      `${row.title} ${row.identity.unitId} ${row.identity.questionId}`.includes(query.value.trim())
  )
);
const busy = computed(() => loading.value || saving.value || Boolean(activeId.value));
const selected = computed(() => {
  try {
    return parseManifest(manifestText.value);
  } catch {
    return null;
  }
});
const readyCount = computed(() => rows.value.filter(row => row.status === 'ready').length);
let controller = new AbortController(),
  generation = 0;
function closePreview() {
  if (preview.value?.url) URL.revokeObjectURL(preview.value.url);
  preview.value = null;
}
function clear() {
  generation++;
  controller.abort();
  controller = new AbortController();
  closePreview();
  rows.value = [];
  query.value = '';
  status.value = '';
  manifestText.value = '';
  manifestName.value = '';
  artifact.value = null;
  loading.value = false;
  saving.value = false;
  activeId.value = '';
  error.value = '';
  message.value = '';
}
async function load() {
  if (busy.value || auth.profile?.role !== 'Admin') return;
  const current = generation;
  loading.value = true;
  error.value = '';
  try {
    const result = await listMedia(controller.signal);
    if (current === generation) rows.value = result.items;
  } catch (cause) {
    if (current === generation) error.value = cause instanceof Error ? cause.message : '资源加载失败，请重试。';
  } finally {
    if (current === generation) loading.value = false;
  }
}
function accept(row: QuestionMedia) {
  rows.value = [row, ...rows.value.filter(item => item.id !== row.id)];
}
async function selectManifest(event: Event) {
  const input = event.target as HTMLInputElement,
    file = input.files?.[0];
  input.value = '';
  if (!file || busy.value) return;
  const current = generation;
  error.value = '';
  manifestText.value = '';
  manifestName.value = '';
  try {
    if (file.size > 1024 * 1024) throw new Error('题目清单不能超过 1 MB。');
    const text = await file.text();
    parseManifest(text);
    if (current === generation) {
      manifestText.value = text;
      manifestName.value = file.name;
    }
  } catch (cause) {
    if (current === generation) error.value = cause instanceof Error ? cause.message : '清单读取失败。';
  }
}
function selectArtifact(event: Event) {
  const input = event.target as HTMLInputElement;
  if (!busy.value) artifact.value = input.files?.[0] || null;
  input.value = '';
}
async function save() {
  if (busy.value || !artifact.value || !selected.value || auth.profile?.role !== 'Admin') return;
  const current = generation,
    file = artifact.value;
  saving.value = true;
  error.value = '';
  message.value = '';
  try {
    const draft = await prepareMedia(manifestText.value, file);
    if (current !== generation) return;
    const row = await saveMedia(draft, controller.signal);
    if (current !== generation) return;
    accept(row);
    const uploaded = await uploadMedia(row, file, controller.signal);
    if (current !== generation) return;
    accept(uploaded);
    message.value = '成品已保存。预览确认后发布，学生即可看到对应标识。';
  } catch (cause) {
    if (current === generation) error.value = cause instanceof Error ? cause.message : '成品保存失败，请重试。';
  } finally {
    if (current === generation) saving.value = false;
  }
}
async function changeStatus(row: QuestionMedia, action: 'publish' | 'disable') {
  if (busy.value || auth.profile?.role !== 'Admin') return;
  const current = generation;
  activeId.value = row.id;
  error.value = '';
  message.value = '';
  try {
    const result = await setMediaStatus(row, action, controller.signal);
    if (current === generation) {
      accept(result);
      message.value = action === 'publish' ? '已发布，学生按解锁规则查看。' : '已停用，学生入口不再显示。';
    }
  } catch (cause) {
    if (current === generation) error.value = cause instanceof Error ? cause.message : '状态更新失败。';
  } finally {
    if (current === generation) activeId.value = '';
  }
}
async function showPreview(row: QuestionMedia) {
  if (busy.value || auth.profile?.role !== 'Admin') return;
  const current = generation;
  activeId.value = row.id;
  error.value = '';
  closePreview();
  try {
    const blob = await readMedia(row, controller.signal);
    if (current !== generation) return;
    if (row.mime === 'text/html') {
      const html = await blob.text();
      if (current === generation) preview.value = { title: row.title, html: isolatedHtml(html) };
    } else preview.value = { title: row.title, url: URL.createObjectURL(blob) };
  } catch (cause) {
    if (current === generation) error.value = cause instanceof Error ? cause.message : '预览加载失败。';
  } finally {
    if (current === generation) activeId.value = '';
  }
}
function rowKey(row: QuestionMedia): string {
  return row.id;
}
function rowProps(row: QuestionMedia) {
  return { class: 'media-row', 'data-media-id': row.id };
}
const columns = computed<DataTableColumns<QuestionMedia>>(() => [
  { title: '题目讲解', key: 'title', minWidth: 200, ellipsis: { tooltip: true } },
  {
    title: '单元 / 题目',
    key: 'identity',
    minWidth: 210,
    render: row => `${row.identity.unitId} · ${row.identity.questionId}${row.identity.studentId ? ' · 个人题目' : ''}`
  },
  { title: '类型', key: 'mode', width: 120, render: row => modeLabel[row.mode] },
  {
    title: '状态',
    key: 'status',
    width: 110,
    render: row =>
      h(
        NTag,
        { size: 'small', bordered: false, type: row.status === 'ready' ? 'success' : 'default' },
        { default: () => statusLabel[row.status] }
      )
  },
  {
    title: '文件',
    key: 'sizeBytes',
    width: 130,
    render: row => `${(row.sizeBytes / 1024 / 1024).toFixed(2)} MB · ${row.mime === 'video/mp4' ? 'MP4' : 'HTML'}`
  },
  {
    title: '操作',
    key: 'actions',
    width: 170,
    fixed: 'right',
    render: row =>
      h(
        NSpace,
        { size: 'small', wrap: false },
        {
          default: () => [
            h(
              NButton,
              {
                size: 'small',
                disabled: busy.value || row.status === 'draft' || row.status === 'disabled',
                'data-action': 'preview',
                onClick: () => showPreview(row)
              },
              { default: () => '预览' }
            ),
            h(
              NButton,
              {
                size: 'small',
                type: row.status === 'ready' ? 'default' : 'primary',
                ghost: true,
                disabled: busy.value || row.status === 'draft',
                'data-action': row.status === 'ready' ? 'disable' : 'publish',
                onClick: () => changeStatus(row, row.status === 'ready' ? 'disable' : 'publish')
              },
              { default: () => (row.status === 'ready' ? '停用' : '发布') }
            )
          ]
        }
      )
  }
]);
watch(() => [auth.profile?.id, auth.profile?.role, auth.sessionRevision], clear, { flush: 'sync' });
onMounted(load);
onUnmounted(clear);
</script>

<template>
  <main class="console-page media-admin">
    <header class="page-head">
      <h1>题目讲解</h1>
    </header>
    <NAlert v-if="auth.profile?.role !== 'Admin'" type="warning">仅管理员可管理题目讲解。</NAlert>
    <template v-else>
      <NAlert v-if="error" type="error" role="alert">{{ error }}</NAlert>
      <NAlert v-if="message" type="success" role="status">{{ message }}</NAlert>
      <NCard title="导入成品" :bordered="false" size="small" class="card-wrapper" :aria-busy="saving">
        <NForm class="import-controls" :show-feedback="false">
          <label class="file-pick">
            <span>题目清单</span>
            <input
              type="file"
              accept=".json,application/json"
              aria-label="选择题目清单"
              :disabled="busy"
              @change="selectManifest"
            />
            <span v-if="manifestName">{{ manifestName }}</span>
          </label>
          <label class="file-pick">
            <span>讲解文件</span>
            <input
              type="file"
              accept=".html,.htm,.mp4"
              aria-label="选择讲解文件"
              :disabled="busy"
              @change="selectArtifact"
            />
            <span v-if="artifact">{{ artifact.name }}</span>
          </label>
          <NButton
            type="primary"
            :loading="saving"
            :disabled="busy || !selected || !artifact"
            data-action="save"
            @click="save"
          >
            保存成品
          </NButton>
        </NForm>
        <p v-if="selected" class="selection-summary">
          {{ selected.identity.unitId }} · {{ selected.identity.questionId }} · {{ modeLabel[selected.mode] }}
          <span v-if="selected.identity.studentId">· 个人题目</span>
        </p>
      </NCard>
      <NCard title="已保存讲解" :bordered="false" size="small" class="card-wrapper" :aria-busy="loading">
        <template #header-extra>
          <NButton :loading="loading" :disabled="busy" data-action="reload" @click="load">刷新</NButton>
        </template>
        <NForm class="list-filters mb-16px" :show-feedback="false">
          <NFormItem label="题目或单元">
            <NInput
              v-model:value="query"
              clearable
              placeholder="搜索讲解"
              :input-props="{ 'aria-label': '搜索讲解' }"
            />
          </NFormItem>
          <NFormItem label="状态">
            <NSelect v-model:value="status" :options="statusOptions" aria-label="讲解状态" />
          </NFormItem>
        </NForm>
        <p class="list-total">{{ rows.length }} 项 · {{ readyCount }} 项已发布</p>
        <NDataTable
          :data="filteredRows"
          :columns="columns"
          :row-key="rowKey"
          :row-props="rowProps"
          :loading="loading"
          :bordered="false"
          :scroll-x="940"
          :pagination="{ pageSize: 10 }"
        >
          <template #empty>暂无匹配的已保存讲解</template>
        </NDataTable>
      </NCard>
      <NModal
        v-if="preview"
        :show="true"
        preset="card"
        class="question-media-preview"
        :title="preview.title"
        aria-label="讲解预览"
        @update:show="closePreview"
      >
        <iframe
          v-if="preview.html"
          :srcdoc="preview.html"
          title="交互讲解预览"
          sandbox="allow-scripts"
          referrerpolicy="no-referrer"
        />
        <video v-else :src="preview.url" controls preload="none" playsinline aria-label="视频讲解预览" />
      </NModal>
    </template>
  </main>
</template>

<style scoped>
.import-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 16px;
}
.file-pick {
  display: flex;
  flex: 1;
  min-width: min(220px, 100%);
  flex-direction: column;
  gap: 8px;
}
.file-pick input {
  max-width: 100%;
  font: inherit;
  min-height: 36px;
}
.file-pick > span,
.selection-summary {
  color: var(--workspace-muted);
  overflow-wrap: anywhere;
}
.selection-summary {
  margin-top: 16px;
}
:global(.question-media-preview) {
  width: min(1100px, calc(100vw - 24px));
  max-height: calc(100dvh - 24px);
  overflow: auto;
}
.question-media-preview iframe {
  display: block;
  width: 100%;
  height: 70dvh;
  border: 0;
  background: #fff;
}
.question-media-preview video {
  display: block;
  width: 100%;
  max-height: 70dvh;
  background: #111;
}
@media (max-width: 600px) {
  .file-pick {
    flex-basis: 100%;
  }
  .import-controls > .n-button {
    width: 100%;
  }
}
</style>
