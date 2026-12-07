<script setup lang="ts">
import { computed, h, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import {
  NAlert,
  NButton,
  NCard,
  NDataTable,
  NDatePicker,
  NEmpty,
  NForm,
  NFormItem,
  NInput,
  NPagination,
  NSelect,
  NSpin,
  NStatistic,
  NTag
} from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { formatBeijingTime } from '@/utils/datetime';
import { useAuthStore } from '@/store/modules/auth';
import { useColumnChecks } from '@/hooks/common/table-columns';
import TableToolbar from '@/components/advanced/table-toolbar.vue';
import { listUsage, modelOptions } from '@/features/ai/api';
import type { AccountUsage, UsageCall, UsageResult } from '@/features/ai/api';

const auth = useAuthStore();
const query = reactive({ from: '', to: '', userId: '', configId: '', page: 1, pageSize: 20 });
const dateRange = computed<[string, string] | null>(() => (query.from && query.to ? [query.from, query.to] : null));
function changeDates(value: string | [string, string] | null) {
  if (typeof value === 'string') return;
  // Keep calendar dates verbatim; the API applies Beijing inclusive-day boundaries.
  query.from = value?.[0] ?? '';
  query.to = value?.[1] ?? '';
}
const result = ref<UsageResult | null>(null);
const loading = ref(false);
const error = ref('');
const options = [{ label: '全部模型用途', value: '' }, ...modelOptions];
const tokens = (value: number | null) => (value === null ? '未知' : value.toLocaleString());
const tokenCell = (value: number | null) =>
  value === null ? h('span', { class: 'list-muted' }, '未知') : value.toLocaleString();
const purpose = (id: string) => modelOptions.find(option => option.value === id)?.label ?? id;
function accountKey(row: AccountUsage): string {
  return row.userId;
}
function callKey(row: UsageCall): string {
  return `${row.userId}:${row.requestId}`;
}
const statusTag = (status: string) =>
  h(
    NTag,
    { size: 'small', bordered: false, type: status === 'success' ? 'success' : 'error' },
    { default: () => (status === 'success' ? '成功' : status) }
  );
const accountColumns: DataTableColumns<AccountUsage> = [
  { title: '账号', key: 'username', width: 150 },
  { title: '姓名', key: 'displayName', width: 120 },
  { title: '输入', key: 'inputTokens', width: 100, render: row => tokenCell(row.inputTokens) },
  { title: '输出', key: 'outputTokens', width: 100, render: row => tokenCell(row.outputTokens) },
  { title: '总 token', key: 'totalTokens', width: 110, render: row => tokenCell(row.totalTokens) },
  { title: '请求数', key: 'requests', width: 80 },
  { title: '未知用量', key: 'unknownRequests', width: 90 },
  { title: '失败', key: 'failedRequests', width: 70 }
];
const callColumns: DataTableColumns<UsageCall> = [
  { title: '时间（北京）', key: 'createdAt', width: 150, render: row => formatBeijingTime(row.createdAt) },
  { title: '账号', key: 'username', width: 140 },
  { title: '用途', key: 'configId', width: 100, render: row => purpose(row.configId) },
  { title: '模型', key: 'model', width: 160 },
  { title: '功能', key: 'feature', width: 120 },
  { title: '状态', key: 'status', width: 90, render: row => statusTag(row.status) },
  { title: '输入', key: 'inputTokens', width: 90, render: row => tokenCell(row.inputTokens) },
  { title: '输出', key: 'outputTokens', width: 90, render: row => tokenCell(row.outputTokens) },
  { title: '总 token', key: 'totalTokens', width: 100, render: row => tokenCell(row.totalTokens) },
  { title: '来源', key: 'source', width: 90 }
];
const {
  checks: accountChecks,
  columns: accountTableColumns,
  scrollX: accountScrollX
} = useColumnChecks(() => accountColumns);
const { checks: callChecks, columns: callTableColumns, scrollX: callScrollX } = useColumnChecks(() => callColumns);
let controller = new AbortController();
let revision = 0;
function clear() {
  revision++;
  controller.abort();
  controller = new AbortController();
  result.value = null;
  error.value = '';
  loading.value = false;
}
async function load(reset = false) {
  clear();
  if (auth.profile?.role !== 'Admin') return;
  if (reset) query.page = 1;
  if (
    [query.from, query.to].some(value => value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) ||
    (query.from && query.to && query.from > query.to)
  ) {
    error.value = '请输入有效日期范围，格式 YYYY-MM-DD';
    return;
  }
  const current = revision;
  loading.value = true;
  try {
    const data = await listUsage({ ...query }, controller.signal);
    if (current === revision) result.value = data;
  } catch (cause) {
    if (current === revision) error.value = cause instanceof Error ? cause.message : '用量加载失败';
  } finally {
    if (current === revision) loading.value = false;
  }
}
function changePage(page: number) {
  query.page = page;
  void load();
}
onMounted(() => load());
watch(() => [auth.profile?.id, auth.profile?.role, auth.sessionRevision], clear, { flush: 'sync' });
onUnmounted(clear);
</script>

<template>
  <main class="console-page list-page ai-usage">
    <header>
      <h1>账户 AI 用量</h1>
    </header>
    <NCard class="card-wrapper search-card" size="small" :bordered="false">
      <NForm class="list-filters" :show-feedback="false" @submit.prevent="load(true)">
        <NFormItem class="usage-date-range" label="日期范围（北京时间）">
          <NDatePicker
            :formatted-value="dateRange"
            type="daterange"
            format="yyyy-MM-dd"
            value-format="yyyy-MM-dd"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            :to="false"
            clearable
            aria-label="日期范围（北京时间）"
            @update:formatted-value="changeDates"
          />
        </NFormItem>
        <NFormItem label="账户 ID">
          <NInput v-model:value="query.userId" placeholder="全部账户" :input-props="{ 'aria-label': '账户 ID' }" />
        </NFormItem>
        <NFormItem label="模型用途">
          <NSelect v-model:value="query.configId" :options="options" aria-label="模型用途" />
        </NFormItem>
        <NFormItem class="list-filters-actions" :show-label="false">
          <NButton attr-type="submit" type="primary" :loading="loading">查询</NButton>
        </NFormItem>
      </NForm>
    </NCard>
    <NAlert v-if="error" type="error" role="alert">{{ error }}</NAlert>
    <NSpin v-if="loading && !result" class="list-state" size="small"><span role="status">正在加载用量…</span></NSpin>
    <template v-if="result">
      <NCard size="small" :bordered="false" class="card-wrapper">
        <template #header>筛选范围汇总</template>
        <div class="usage-summary">
          <NStatistic label="输入">{{ tokens(result.summary.inputTokens) }}</NStatistic>
          <NStatistic label="输出">{{ tokens(result.summary.outputTokens) }}</NStatistic>
          <NStatistic label="总 token">{{ tokens(result.summary.totalTokens) }}</NStatistic>
          <NStatistic label="请求" :value="result.summary.requests" />
          <NStatistic label="未知用量" :value="result.summary.unknownRequests" />
          <NStatistic label="失败" :value="result.summary.failedRequests" />
        </div>
      </NCard>
      <NCard class="card-wrapper table-card" size="small" :bordered="false">
        <template #header>按账户统计</template>
        <template #header-extra>
          <TableToolbar v-model:columns="accountChecks" :loading="loading" @refresh="load()" />
        </template>
        <NEmpty v-if="!result.accounts.length" class="list-state" description="此范围内暂无用量" />
        <NDataTable
          v-else
          size="small"
          :bordered="false"
          :columns="accountTableColumns"
          :data="result.accounts"
          :row-key="accountKey"
          :scroll-x="accountScrollX"
        />
      </NCard>
      <NCard class="card-wrapper table-card" size="small" :bordered="false">
        <template #header>调用明细</template>
        <template #header-extra>
          <TableToolbar v-model:columns="callChecks" :loading="loading" @refresh="load()" />
        </template>
        <p class="list-total">共 {{ result.total }} 次调用 · 第 {{ result.page }} 页</p>
        <NEmpty v-if="!result.calls.length" class="list-state" description="此范围内暂无调用" />
        <NDataTable
          v-else
          size="small"
          :bordered="false"
          :columns="callTableColumns"
          :data="result.calls"
          :row-key="callKey"
          :scroll-x="callScrollX"
        />
        <nav v-if="result.total > query.pageSize" class="list-pagination" aria-label="调用明细分页">
          <NPagination
            :page="query.page"
            :page-size="query.pageSize"
            :item-count="result.total"
            :page-slot="5"
            @update:page="changePage"
          />
        </nav>
      </NCard>
    </template>
  </main>
</template>

<style scoped>
.list-filters .usage-date-range {
  width: 320px;
  max-width: 100%;
}
.usage-date-range :deep(.n-date-picker) {
  width: 100%;
  min-width: 0;
}
.usage-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 12px;
}
</style>
