<script setup lang="ts">
import { computed, h, onUnmounted, ref, shallowRef, watch } from 'vue';
import {
  NAlert,
  NButton,
  NCard,
  NDataTable,
  NDatePicker,
  NDescriptions,
  NDescriptionsItem,
  NDrawer,
  NDrawerContent,
  NEmpty,
  NForm,
  NFormItem,
  NGrid,
  NGridItem,
  NSelect,
  NStatistic,
  NTag
} from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { useAuthStore } from '@/store/modules/auth';
import type { ConsoleRole, StudentIdentity } from '@/features/students/api';
import { formatBeijing, formatDuration } from '../api';
import { beijingDay, getPomodoroDaily } from '../pomodoro-api';
import type { PomodoroDailyReport, PomodoroRecord, PomodoroStatus, PomodoroSubject } from '../pomodoro-api';

const props = defineProps<{ student: StudentIdentity }>();
const auth = useAuthStore();
const day = ref(beijingDay());
const subject = ref<PomodoroSubject>('all');
const report = shallowRef<PomodoroDailyReport | null>(null);
const selected = shallowRef<PomodoroRecord | null>(null);
const loading = ref(false),
  error = ref(''),
  authorized = ref(false);
let sequence = 0,
  controller: AbortController | null = null;
const subjectNames = { all: '全部学科', math: '数学', english: '英语', physics: '物理' };
const subjectOptions = Object.entries(subjectNames).map(([value, label]) => ({ value, label }));
const statuses: Record<PomodoroStatus, string> = {
  learning: '计时中',
  paused: '已暂停',
  resting: '休息中',
  completed: '计时完成',
  stopped: '提前结束',
  timeout: '超时结束',
  unconfirmed: '状态待确认'
};
const itemStatuses: Record<string, string> = {
  read: '已阅读',
  graded: '已评分',
  submitted: '已提交',
  pending: '待批改',
  correct: '首次答对',
  incorrect: '需订正',
  corrected: '订正通过',
  answered: '已答疑'
};
const duration = (ms: number) => formatDuration(ms / 60000);
const clock = (at: number) =>
  new Date(at).toLocaleTimeString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
const metrics = computed(() =>
  report.value
    ? [
        { label: '番茄记录', value: `${report.value.summary.total} 轮` },
        { label: '学习计时', value: duration(report.value.summary.learningMs) },
        { label: '计时完成', value: `${report.value.summary.completed} 轮` },
        { label: '提前／超时结束', value: `${report.value.summary.stopped} 轮` }
      ]
    : []
);
function clear() {
  sequence++;
  controller?.abort();
  report.value = null;
  selected.value = null;
  error.value = '';
  loading.value = false;
}
async function load() {
  clear();
  if (!authorized.value || !auth.profile || !props.student.id) return;
  const current = sequence;
  controller = new AbortController();
  loading.value = true;
  try {
    const result = await getPomodoroDaily(
      auth.profile.role as ConsoleRole,
      props.student.id,
      day.value,
      subject.value,
      controller.signal
    );
    if (current !== sequence) return;
    if (!result?.summary || !Array.isArray(result.records) || !Array.isArray(result.warnings))
      throw new Error('日报数据暂时无法读取，请重试。');
    report.value = result;
  } catch (cause) {
    if (current === sequence) error.value = cause instanceof Error ? cause.message : '日报读取失败，请重试。';
  } finally {
    if (current === sequence) loading.value = false;
  }
}
function updateDay(value: string | null): void {
  if (value) day.value = value;
}
function closeDrawer(show: boolean): void {
  if (!show) selected.value = null;
}
function rowKey(row: PomodoroRecord): string {
  return `${row.unitId}/${row.id}`;
}
function completedTargets(row: PomodoroRecord): number {
  return row.targets.filter(target => target.done).length;
}
const columns: DataTableColumns<PomodoroRecord> = [
  { title: '学习任务', key: 'title', minWidth: 200, ellipsis: { tooltip: true } },
  { title: '学科', key: 'subject', width: 80, render: row => subjectNames[row.subject] },
  { title: '开始', key: 'startedAt', width: 100, render: row => clock(row.startedAt) },
  { title: '学习计时', key: 'elapsedMs', width: 120, render: row => duration(row.elapsedMs) },
  {
    title: '状态',
    key: 'status',
    width: 120,
    render: row =>
      h(
        NTag,
        {
          size: 'small',
          bordered: false,
          type: row.status === 'completed' ? 'success' : row.status === 'unconfirmed' ? 'warning' : 'default'
        },
        { default: () => statuses[row.status] }
      )
  },
  {
    title: '目标完成',
    key: 'targets',
    width: 120,
    render: row => (row.targets.length ? `${completedTargets(row)} / ${row.targets.length} 项` : '未记录目标')
  },
  {
    title: '操作',
    key: 'action',
    width: 110,
    fixed: 'right',
    render: row =>
      h(
        NButton,
        {
          size: 'small',
          onClick: () => {
            selected.value = row;
          },
          'data-testid': 'pomodoro-detail'
        },
        { default: () => '查看详情' }
      )
  }
];
watch(
  () => props.student.id,
  () => {
    clear();
    authorized.value = Boolean(auth.profile && ['Admin', 'Parent'].includes(auth.profile.role));
    void load();
  },
  { immediate: true, flush: 'sync' }
);
watch([day, subject], () => {
  void load();
});
watch(
  () => [auth.profile?.id, auth.profile?.role, auth.sessionRevision],
  () => {
    clear();
    authorized.value = false;
  },
  { flush: 'sync' }
);
onUnmounted(clear);
</script>

<template>
  <section v-if="authorized" class="flex-col gap-16px min-w-0" aria-label="番茄日报">
    <NCard title="筛选条件" :bordered="false" size="small" class="card-wrapper">
      <NForm class="list-filters" label-placement="top" :show-feedback="false">
        <NFormItem label="查看日期">
          <NDatePicker
            :formatted-value="day"
            type="date"
            value-format="yyyy-MM-dd"
            :clearable="false"
            aria-label="日报日期"
            @update:formatted-value="updateDay"
          />
        </NFormItem>
        <NFormItem label="学科">
          <NSelect v-model:value="subject" aria-label="日报学科" :options="subjectOptions" />
        </NFormItem>
      </NForm>
    </NCard>
    <NAlert v-if="error" title="日报加载失败" type="error">
      <p>{{ error }}</p>
      <NButton data-testid="pomodoro-retry" @click="load">重试读取</NButton>
    </NAlert>
    <template v-else>
      <NGrid v-if="report" cols="2 m:4" responsive="screen" :x-gap="16" :y-gap="16">
        <NGridItem v-for="metric in metrics" :key="metric.label">
          <NCard :bordered="false" size="small" class="card-wrapper h-full">
            <NStatistic :label="metric.label">{{ metric.value }}</NStatistic>
          </NCard>
        </NGridItem>
      </NGrid>
      <NCard title="番茄日报" :bordered="false" size="small" class="card-wrapper">
        <template #header-extra>
          <NButton :loading="loading" data-testid="pomodoro-refresh" @click="load">刷新日报</NButton>
        </template>
        <NDataTable
          :data="report?.records ?? []"
          :columns="columns"
          :row-key="rowKey"
          :loading="loading"
          :bordered="false"
          :scroll-x="850"
          :pagination="{ pageSize: 10 }"
        >
          <template #empty>当天暂无已同步的番茄记录</template>
        </NDataTable>
        <footer v-if="report" class="list-muted mt-16px">
          <p>最近同步（北京时间）：{{ report.lastSyncedAt ? formatBeijing(report.lastSyncedAt) : '暂无同步记录' }}</p>
        </footer>
      </NCard>
    </template>
    <NDrawer :show="selected !== null" width="min(760px, 100vw)" @update:show="closeDrawer">
      <NDrawerContent v-if="selected" :title="selected.title" closable>
        <NDescriptions bordered label-placement="top" :column="2" size="small">
          <NDescriptionsItem label="开始">
            {{ formatBeijing(new Date(selected.startedAt).toISOString()) }}
          </NDescriptionsItem>
          <NDescriptionsItem label="结束">
            {{ selected.endedAt === null ? '尚无结束记录' : formatBeijing(new Date(selected.endedAt).toISOString()) }}
          </NDescriptionsItem>
          <NDescriptionsItem label="暂停">
            {{ selected.pausedMs === null ? '未记录累计暂停' : duration(selected.pausedMs) }}
          </NDescriptionsItem>
          <NDescriptionsItem label="状态">{{ statuses[selected.status] }}</NDescriptionsItem>
        </NDescriptions>
        <p v-if="selected.retryOf" class="mt-16px">本轮为重新学习记录</p>
        <NCard title="学习目标" :bordered="false" size="small" class="mt-16px">
          <NEmpty v-if="!selected.targets.length" description="未记录目标" />
          <ul v-else class="detail-list">
            <li v-for="target in selected.targets" :key="target.id">
              <span>{{ target.title }}</span>
              <NTag :bordered="false" :type="target.done ? 'success' : 'default'">
                {{ target.done ? '已完成' : '未完成' }}
              </NTag>
            </li>
          </ul>
        </NCard>
        <NCard title="本轮学习明细" :bordered="false" size="small" class="mt-16px">
          <NEmpty v-if="!selected.items.length" description="本轮尚无已同步的学习明细。" />
          <div v-for="item in selected.items" :key="item.id" class="detail-item">
            <strong>{{ item.title }}</strong>
            <p>
              {{ itemStatuses[item.status ?? ''] ?? '已记录' }}
              <template v-if="item.score !== undefined">· {{ item.score }}/10</template>
            </p>
            <p class="detail-text">{{ item.detail }}</p>
          </div>
        </NCard>
      </NDrawerContent>
    </NDrawer>
  </section>
</template>

<style scoped>
.detail-list {
  display: grid;
  gap: 12px;
}
.detail-list li {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
}
.detail-item {
  padding-block: 12px;
  border-bottom: 1px solid var(--workspace-divider);
}
.detail-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.8;
}
</style>
