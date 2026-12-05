<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue';
import { NAlert, NButton, NModal } from 'naive-ui';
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
watch(() => [auth.profile?.id, auth.profile?.role, auth.sessionRevision], clear, { flush: 'sync' });
onMounted(load);
onUnmounted(clear);
</script>

<template>
  <main class="console-page media-admin">
    <header class="page-head">
      <h1>题目讲解</h1>
      <p class="page-description">保存视频与交互成品，供学生解锁后按需查看。</p>
    </header>
    <NAlert v-if="auth.profile?.role !== 'Admin'" type="warning">仅管理员可管理题目讲解。</NAlert>
    <template v-else>
      <NAlert v-if="error" type="error" role="alert">{{ error }}</NAlert>
      <NAlert v-if="message" type="success" role="status">{{ message }}</NAlert>
      <section class="media-import" aria-labelledby="import-heading" :aria-busy="saving">
        <h2 id="import-heading">导入成品</h2>
        <div class="import-controls">
          <label class="file-pick">
            <span>题目清单</span>
            <input
              type="file"
              accept=".json,application/json"
              aria-label="选择题目清单"
              :disabled="busy"
              @change="selectManifest"
            />
            <small>{{ manifestName || '选择制作时生成的 JSON 清单' }}</small>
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
            <small>{{ artifact?.name || '自包含 HTML 或 MP4' }}</small>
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
        </div>
        <p v-if="selected" class="selection-summary">
          {{ selected.identity.unitId }} · {{ selected.identity.questionId }} · {{ modeLabel[selected.mode] }}
          <span v-if="selected.identity.studentId">· 个人题目</span>
        </p>
      </section>
      <section class="media-list" aria-labelledby="list-heading" :aria-busy="loading">
        <div class="list-toolbar">
          <h2 id="list-heading">
            已保存讲解
            <span>{{ rows.length }} 项 · {{ readyCount }} 项已发布</span>
          </h2>
          <NButton :loading="loading" :disabled="busy" data-action="reload" @click="load">刷新</NButton>
        </div>
        <p v-if="!rows.length" class="empty-state">{{ loading ? '正在加载…' : '暂无已保存讲解' }}</p>
        <article v-for="row in rows" :key="row.id" class="media-row" :data-media-id="row.id">
          <div class="media-description">
            <div class="media-heading">
              <h3>{{ row.title }}</h3>
              <span class="mode-label">{{ modeLabel[row.mode] }}</span>
              <span class="status-label" :data-status="row.status">{{ statusLabel[row.status] }}</span>
            </div>
            <p>
              {{ row.identity.unitId }} · {{ row.identity.questionId }}
              <span v-if="row.identity.studentId">· 个人题目</span>
            </p>
            <small>
              {{ (row.sizeBytes / 1024 / 1024).toFixed(2) }} MB · {{ row.mime === 'video/mp4' ? 'MP4' : 'HTML' }}
            </small>
          </div>
          <div class="row-actions">
            <NButton
              :disabled="busy || row.status === 'draft' || row.status === 'disabled'"
              data-action="preview"
              @click="showPreview(row)"
            >
              预览
            </NButton>
            <NButton
              v-if="row.status !== 'ready'"
              type="primary"
              secondary
              :disabled="busy || row.status === 'draft'"
              data-action="publish"
              @click="changeStatus(row, 'publish')"
            >
              发布
            </NButton>
            <NButton v-else :disabled="busy" data-action="disable" @click="changeStatus(row, 'disable')">停用</NButton>
          </div>
        </article>
      </section>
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
.media-admin {
  max-width: 1120px;
  gap: 20px;
}
.media-import,
.media-list {
  border: 1px solid var(--console-border, #dfe7e1);
  border-radius: 10px;
  background: var(--console-surface, #fff);
  padding: 20px;
}
.media-admin h2 {
  font-size: 16px;
  margin: 0;
  font-weight: 600;
}
.import-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 16px;
  margin-top: 18px;
}
.file-pick {
  display: flex;
  flex: 1;
  min-width: 220px;
  flex-direction: column;
  gap: 8px;
  font-size: 14px;
}
.file-pick input {
  max-width: 100%;
  font: inherit;
  min-height: 36px;
}
.file-pick small,
.selection-summary,
.media-description p,
.media-description small {
  color: #67796c;
  overflow-wrap: anywhere;
}
.selection-summary {
  margin: 16px 0 0;
  font-size: 13px;
}
.list-toolbar,
.media-row,
.media-heading,
.row-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}
.list-toolbar {
  justify-content: space-between;
  padding-bottom: 10px;
}
.list-toolbar h2 span {
  font-size: 13px;
  font-weight: 400;
  margin-left: 8px;
  color: #67796c;
}
.media-row {
  padding: 18px 0;
  border-top: 1px solid #e8ede9;
  justify-content: space-between;
}
.media-description {
  min-width: 0;
  flex: 1;
}
.media-heading {
  flex-wrap: wrap;
  gap: 8px;
}
.media-heading h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  overflow-wrap: anywhere;
}
.media-description p {
  margin: 7px 0 4px;
  font-size: 13px;
}
.mode-label,
.status-label {
  font-size: 12px;
  white-space: nowrap;
  border-radius: 4px;
  background: #edf2ef;
  color: #4d6657;
  padding: 3px 7px;
}
.status-label[data-status='ready'] {
  color: #1c673d;
  background: #e5f3e9;
}
.status-label[data-status='disabled'] {
  color: #757575;
  background: #eee;
}
.row-actions {
  flex-shrink: 0;
}
.empty-state {
  padding: 24px 0;
  text-align: center;
  color: #67796c;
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
:global(html.dark) .media-import,
:global(html.dark) .media-list {
  background: #202b24;
  border-color: #3e4d43;
}
:global(html.dark) .media-row {
  border-color: #3e4d43;
}
:global(html.dark) .media-description p,
:global(html.dark) .media-description small,
:global(html.dark) .file-pick small,
:global(html.dark) .selection-summary {
  color: #a9bbb0;
}
@media (max-width: 600px) {
  .media-import,
  .media-list {
    padding: 14px;
  }
  .file-pick {
    min-width: 100%;
  }
  .import-controls > .n-button {
    width: 100%;
  }
  .media-row {
    align-items: flex-start;
    flex-direction: column;
  }
  .row-actions {
    align-self: flex-end;
  }
  .list-toolbar h2 span {
    display: block;
    margin: 4px 0 0;
  }
}
</style>
