<script setup lang="ts">
import { computed, h, onUnmounted, ref, shallowRef, watch } from 'vue';
import { RouterLink } from 'vue-router';
import {
  NAlert,
  NButton,
  NCard,
  NDataTable,
  NDatePicker,
  NEmpty,
  NForm,
  NFormItem,
  NGrid,
  NGridItem,
  NInput,
  NPagination,
  NSelect,
  NSpace,
  NStatistic,
  NText
} from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { formatBeijingTime } from '@/utils/datetime';
import { useAuthStore } from '@/store/modules/auth';
import { useColumnChecks } from '@/hooks/common/table-columns';
import TableToolbar from '@/components/advanced/table-toolbar.vue';
import { legacy } from '@/features/legacy/links';
import { formatDuration } from '../api';
import { dayOffset, firstAccuracy } from '../daily-learning-api';
import { getLearningOverview, validateOverviewFilter } from '../learning-overview-api';
import type { LearningOverview, LearningOverviewFilter, LearningOverviewRow } from '../learning-overview-api';
import { beijingDay } from '../pomodoro-api';
import DailyLearning from './daily-learning.vue';

defineProps<{ home?: boolean }>();
const auth = useAuthStore();
const parent = computed(() => auth.profile?.role === 'Parent');
const dates = ref<[string, string]>([beijingDay(), beijingDay()]);
const query = ref('');
const applied = shallowRef<LearningOverviewFilter>({ from: dates.value[0], to: dates.value[1], q: '', page: 1 });
const data = shallowRef<LearningOverview | null>(null);
const loading = ref(false),
  error = ref(''),
  filterError = ref(''),
  selectedId = ref('');
const selected = computed(() => data.value?.rows.find(row => row.id === selectedId.value));
const childOptions = computed(() => data.value?.rows.map(row => ({ label: row.displayName, value: row.id })) ?? []);
let sequence = 0,
  controller: AbortController | null = null;

function clear(): void {
  sequence++;
  controller?.abort();
  data.value = null;
  error.value = '';
  loading.value = false;
}
async function load(): Promise<void> {
  clear();
  const role = auth.profile?.role;
  if (role !== 'Admin' && role !== 'Parent') return;
  const current = sequence;
  controller = new AbortController();
  loading.value = true;
  try {
    const result = await getLearningOverview(role, applied.value, controller.signal);
    if (current !== sequence) return;
    if (!Array.isArray(result?.rows) || !result.summary) throw new Error('学习概览暂时无法读取，请重试。');
    data.value = result;
    if (!result.rows.some(row => row.id === selectedId.value)) selectedId.value = result.rows[0]?.id ?? '';
  } catch (cause) {
    if (current === sequence) error.value = cause instanceof Error ? cause.message : '学习概览加载失败。';
  } finally {
    if (current === sequence) loading.value = false;
  }
}
function submit(): void {
  const next = { from: dates.value[0], to: dates.value[1], q: query.value.trim(), page: 1 };
  filterError.value = '';
  try {
    validateOverviewFilter(next);
  } catch (cause) {
    filterError.value = cause instanceof Error ? cause.message : '筛选无效';
    return;
  }
  applied.value = next;
  void load();
}
function shortcut(week = false): void {
  const today = beijingDay();
  dates.value = [week ? dayOffset(today, -6) : today, today];
  submit();
}
function updateDates(value: [string, string] | null): void {
  if (value) dates.value = value;
}
function turn(page: number): void {
  applied.value = { ...applied.value, page };
  void load();
}
function rowKey(row: LearningOverviewRow): string {
  return row.id;
}
const muted = (text: string) => h(NText, { depth: 3 }, { default: () => text });
const tableColumns = computed<DataTableColumns<LearningOverviewRow>>(() => [
  { title: '姓名', key: 'displayName', minWidth: 140, ellipsis: { tooltip: true } },
  ...(!parent.value ? [{ title: '账号', key: 'username', minWidth: 140, ellipsis: { tooltip: true } }] : []),
  {
    title: '学习时长',
    key: 'minutes',
    width: 140,
    render: row => (row.minutes === null ? muted('暂无时间记录') : formatDuration(row.minutes))
  },
  { title: '首次正确率', key: 'accuracy', width: 150, render: row => firstAccuracy(row.firstCorrect, row.firstGraded) },
  { title: '首次有效作答', key: 'firstGraded', width: 120 },
  { title: '做错题数', key: 'wrongQuestions', width: 100 },
  { title: '学习事项', key: 'itemCount', width: 100 },
  { title: '完成番茄', key: 'completed', width: 120, render: row => `${row.completed} / ${row.rounds} 轮` },
  {
    title: '最近同步',
    key: 'lastSyncedAt',
    width: 170,
    render: row => formatBeijingTime(row.lastSyncedAt, '暂无同步记录')
  },
  {
    title: '操作',
    key: 'action',
    width: 140,
    fixed: 'right',
    render: row =>
      h(
        RouterLink,
        { to: `/students/${encodeURIComponent(row.id)}`, custom: true },
        {
          default: ({ href, navigate }: { href: string; navigate: (event: MouseEvent) => void }) =>
            h(
              NButton,
              { tag: 'a', href, size: 'small', type: 'primary', ghost: true, onClick: navigate },
              { default: () => '查看学习档案' }
            )
        }
      )
  }
]);
const { checks, columns, scrollX } = useColumnChecks(() => tableColumns.value);

watch(
  () => [auth.profile?.id, auth.profile?.role, auth.sessionRevision],
  () => {
    selectedId.value = '';
    query.value = '';
    filterError.value = '';
    dates.value = [beijingDay(), beijingDay()];
    applied.value = { from: dates.value[0], to: dates.value[1], q: '', page: 1 };
    void load();
  },
  { immediate: true, flush: 'sync' }
);
onUnmounted(clear);
</script>

<template>
  <section class="flex-col gap-16px min-w-0" aria-label="学习概览">
    <NCard title="筛选条件" :bordered="false" size="small" class="card-wrapper">
      <NForm class="list-filters" :show-feedback="false" label-placement="top" @submit.prevent="submit">
        <NFormItem v-if="!parent" label="姓名或账号" :label-props="{ for: 'learning-search' }">
          <NInput
            v-model:value="query"
            clearable
            placeholder="搜索姓名或账号"
            :input-props="{ id: 'learning-search', 'aria-label': '姓名或账号', maxlength: 40 }"
          />
        </NFormItem>
        <NFormItem label="日期范围（北京时间）" class="overview-date">
          <NDatePicker
            type="daterange"
            :to="false"
            :formatted-value="dates"
            value-format="yyyy-MM-dd"
            :clearable="false"
            @update:formatted-value="updateDates"
          />
        </NFormItem>
        <NFormItem class="list-filters-actions" :show-label="false">
          <NButton attr-type="submit" type="primary" :loading="loading">查询</NButton>
          <NButton @click="shortcut()">今天</NButton>
          <NButton @click="shortcut(true)">近 7 天</NButton>
        </NFormItem>
      </NForm>
      <NAlert v-if="filterError" type="warning" class="mt-12px">{{ filterError }}</NAlert>
    </NCard>
    <NAlert v-if="error" title="学习概览加载失败" type="error">
      <p>{{ error }}</p>
      <NButton data-testid="retry-list" @click="load">重试</NButton>
    </NAlert>
    <template v-else>
      <NGrid v-if="data" cols="2 m:4" responsive="screen" :x-gap="16" :y-gap="16">
        <NGridItem>
          <NCard size="small" :bordered="false" class="card-wrapper h-full">
            <NStatistic label="有学习记录的学生">
              {{ data.summary.activeStudents }} / {{ data.summary.students }} 人
            </NStatistic>
          </NCard>
        </NGridItem>
        <NGridItem>
          <NCard size="small" :bordered="false" class="card-wrapper h-full">
            <NStatistic label="课程学习时长">{{ formatDuration(data.summary.minutes) }}</NStatistic>
          </NCard>
        </NGridItem>
        <NGridItem>
          <NCard size="small" :bordered="false" class="card-wrapper h-full">
            <NStatistic label="首次正确率">
              {{ firstAccuracy(data.summary.firstCorrect, data.summary.firstGraded) }}
            </NStatistic>
            <NText depth="3">
              首次答对 {{ data.summary.firstCorrect }} / 有效作答 {{ data.summary.firstGraded }} 题
            </NText>
          </NCard>
        </NGridItem>
        <NGridItem>
          <NCard size="small" :bordered="false" class="card-wrapper h-full">
            <NStatistic label="计时完成">{{ data.summary.completed }} / {{ data.summary.rounds }} 轮</NStatistic>
            <NText depth="3">做错 {{ data.summary.wrongQuestions }} 题</NText>
          </NCard>
        </NGridItem>
      </NGrid>
      <NCard :title="parent ? '孩子学习情况' : '学生学习情况'" :bordered="false" size="small" class="card-wrapper">
        <template #header-extra><TableToolbar v-model:columns="checks" :loading="loading" @refresh="load" /></template>
        <p v-if="loading" role="status">正在加载学生列表…</p>
        <p v-if="data" class="list-total">
          {{ data.from }} 至 {{ data.to }} · 共 {{ data.total }} 位学生 · 第 {{ data.page }} 页
        </p>
        <NEmpty v-if="data && !data.rows.length" :description="parent ? '尚未添加孩子' : '没有匹配的学生'">
          <template v-if="parent" #extra>
            <RouterLink v-slot="{ href, navigate }" to="/account" custom>
              <NButton tag="a" :href="href" @click="navigate">添加孩子</NButton>
            </RouterLink>
          </template>
        </NEmpty>
        <NDataTable
          v-else
          :columns="columns"
          :data="data?.rows ?? []"
          :row-key="rowKey"
          :loading="loading"
          :scroll-x="scrollX"
          :bordered="false"
          aria-label="学生档案表"
        />
        <nav v-if="data && data.total > data.pageSize" class="list-pagination" aria-label="学生列表分页">
          <NPagination
            :page="data.page"
            :page-size="data.pageSize"
            :item-count="data.total"
            :page-slot="5"
            @update:page="turn"
          />
        </nav>
      </NCard>
      <template v-if="home && parent && selected">
        <NCard :title="`${selected.displayName}的学习概况`" :bordered="false" size="small" class="card-wrapper">
          <NForm :show-feedback="false">
            <NFormItem label="选择孩子">
              <NSelect v-model:value="selectedId" :options="childOptions" aria-label="选择孩子" />
            </NFormItem>
          </NForm>
          <NSpace class="mt-16px">
            <RouterLink v-slot="{ href, navigate }" :to="`/students/${encodeURIComponent(selected.id)}`" custom>
              <NButton tag="a" :href="href" @click="navigate">孩子详情</NButton>
            </RouterLink>
            <RouterLink v-slot="{ href, navigate }" :to="{ path: '/reports', query: { student: selected.id } }" custom>
              <NButton tag="a" :href="href" @click="navigate">学习报告</NButton>
            </RouterLink>
            <RouterLink v-slot="{ href, navigate }" :to="{ path: '/rewards', query: { student: selected.id } }" custom>
              <NButton tag="a" :href="href" @click="navigate">待确认奖励</NButton>
            </RouterLink>
            <NButton tag="a" :href="legacy.link('question-bank', '/console/home', selected.id)">拍照题库</NButton>
            <NButton tag="a" :href="legacy.link('my-papers', '/console/home', selected.id)">我的试卷</NButton>
          </NSpace>
        </NCard>
        <DailyLearning :key="`${auth.sessionRevision}/${selected.id}`" :student="selected" />
      </template>
    </template>
  </section>
</template>

<style scoped>
.list-filters .overview-date {
  width: 320px;
  max-width: 100%;
}
.overview-date :deep(.n-date-picker) {
  width: 100%;
  min-width: 0;
}
@media (max-width: 639px) {
  .list-filters .overview-date {
    width: 100%;
  }
}
</style>
