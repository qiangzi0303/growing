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
  NSpace,
  NStatistic,
  NTabPane,
  NTabs,
  NTag,
  NText
} from 'naive-ui';
import type { DataTableColumns } from 'naive-ui';
import { formatBeijingTime } from '@/utils/datetime';
import { useAuthStore } from '@/store/modules/auth';
import type { ConsoleRole, StudentIdentity } from '@/features/students/api';
import { formatDuration } from '../api';
import { dayOffset, firstAccuracy, getDailyLearning, validateDailyFilter } from '../daily-learning-api';
import type {
  DailyActivity,
  DailyLearningFilter,
  DailyLearningReport,
  DailyLearningRow,
  DailyQuestion
} from '../daily-learning-api';
import { beijingDay } from '../pomodoro-api';
import type { PomodoroRecord, PomodoroStatus, PomodoroSubject } from '../pomodoro-api';
import DailyPractices from './daily-practices.vue';

const props = defineProps<{ student: StudentIdentity }>();
const auth = useAuthStore();
const consoleRole = computed(() => (auth.profile?.role === 'Admin' ? 'Admin' : 'Parent'));
const today = beijingDay();
const dates = ref<[string, string]>([today, today]);
const subject = ref<PomodoroSubject>('all');
const applied = shallowRef<DailyLearningFilter>({ from: today, to: today, subject: 'all' });
const report = shallowRef<DailyLearningReport | null>(null);
const loading = ref(false),
  error = ref(''),
  filterError = ref(''),
  authorized = ref(false);
const selected = shallowRef<DailyLearningRow | null>(null);
const drawerTab = ref('items'),
  page = ref(1);
let sequence = 0,
  controller: AbortController | null = null;
const subjectOptions = [
  { label: '全部科目', value: 'all' },
  { label: '数学', value: 'math' },
  { label: '英语', value: 'english' },
  { label: '物理', value: 'physics' }
];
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
const verdicts: Record<string, string> = {
  correct: '正确',
  incorrect: '错误',
  partial: '部分正确',
  review: '待复核',
  unanswered: '未作答'
};
const totals = computed(() => {
  const rows = report.value?.rows ?? [];
  return {
    minutes: rows.some(row => row.courseMinutes !== null)
      ? rows.reduce((n, row) => n + (row.courseMinutes ?? 0), 0)
      : null,
    items: rows.reduce((n, row) => n + row.itemCount, 0),
    first: rows.reduce((n, row) => n + row.firstGraded, 0),
    correct: rows.reduce((n, row) => n + row.firstCorrect, 0),
    completed: rows.reduce((n, row) => n + row.completed, 0),
    rounds: rows.reduce((n, row) => n + row.rounds.length, 0)
  };
});
const period = computed(() =>
  report.value
    ? report.value.from === report.value.to
      ? report.value.from
      : `${report.value.from} 至 ${report.value.to}`
    : ''
);
const pagination = computed(() => ({
  page: page.value,
  pageSize: 9,
  itemCount: report.value?.rows.length ?? 0,
  pageSlot: 5,
  onChange: changePage
}));
const items = computed(
  () =>
    selected.value?.rounds.flatMap(round =>
      round.items.map(item => ({ ...item, key: `${round.unitId}/${round.id}/${item.id}`, roundTitle: round.title }))
    ) ?? []
);

function clear() {
  sequence++;
  controller?.abort();
  controller = null;
  report.value = null;
  selected.value = null;
  loading.value = false;
  error.value = '';
}
async function load() {
  clear();
  if (!authorized.value || !auth.profile || !props.student.id) return;
  const current = sequence;
  controller = new AbortController();
  loading.value = true;
  try {
    const result = await getDailyLearning(
      auth.profile.role as ConsoleRole,
      props.student.id,
      applied.value,
      controller.signal
    );
    if (current !== sequence) return;
    if (!Array.isArray(result?.rows)) throw new Error('学习记录暂时无法读取，请重试。');
    report.value = result;
  } catch (cause) {
    if (current === sequence) error.value = cause instanceof Error ? cause.message : '学习记录加载失败。';
  } finally {
    if (current === sequence) loading.value = false;
  }
}
function submit() {
  filterError.value = '';
  const next = { from: dates.value[0], to: dates.value[1], subject: subject.value };
  try {
    validateDailyFilter(next);
  } catch (cause) {
    filterError.value = cause instanceof Error ? cause.message : '筛选条件无效';
    return;
  }
  applied.value = next;
  page.value = 1;
  void load();
}
function shortcut(kind: 'today' | 'yesterday' | 'week') {
  const end = kind === 'yesterday' ? dayOffset(beijingDay(), -1) : beijingDay();
  dates.value = [kind === 'week' ? dayOffset(end, -6) : end, end];
  submit();
}
function updateDates(value: [string, string] | null) {
  if (value) dates.value = value;
}
function dateDisabled(timestamp: number) {
  const date = new Date(timestamp),
    day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  return day < '2000-01-01' || day > beijingDay();
}
function changePage(value: number) {
  page.value = value;
}
function open(row: DailyLearningRow, tab = 'items') {
  selected.value = row;
  drawerTab.value = tab;
}
function closeDrawer(show: boolean) {
  if (!show) selected.value = null;
}
function rowKey(row: DailyLearningRow) {
  return row.key;
}
function roundKey(row: PomodoroRecord) {
  return `${row.unitId}/${row.id}`;
}
function gradeKey(row: DailyQuestion) {
  return row.id;
}
function expandIcon({ expanded }: { expanded: boolean }) {
  return h(
    'button',
    { type: 'button', 'aria-label': expanded ? '收起记录' : '展开记录', 'aria-expanded': expanded },
    expanded ? '−' : '+'
  );
}
const muted = (value: string) => h(NText, { depth: 3 }, { default: () => value });
const columns = computed<DataTableColumns<DailyLearningRow>>(() => [
  { title: '日期', key: 'day', width: 118 },
  { title: '科目', key: 'subjectName', width: 76 },
  {
    title: '学习时长',
    key: 'courseMinutes',
    width: 138,
    render: row => (row.courseMinutes === null ? muted('暂无时间记录') : formatDuration(row.courseMinutes))
  },
  {
    title: '学习内容',
    key: 'items',
    minWidth: 230,
    render: row =>
      h('div', {}, [
        h(
          'div',
          { class: 'daily-excerpt' },
          [
            ...new Set([
              ...(row.activities ?? []).map(activity => activity.title),
              ...row.rounds.map(round => round.title)
            ])
          ].join('、') || (row.courseMinutes !== null ? '已记录学习时长，暂无事项明细' : '暂无已同步学习事项')
        ),
        muted(`${row.itemCount} 项学习事项 · ${row.questions.length} 次批改`)
      ])
  },
  {
    title: '首次正确率',
    key: 'accuracy',
    width: 138,
    render: row =>
      row.firstGraded
        ? `${firstAccuracy(row.firstCorrect, row.firstGraded)}（${row.firstCorrect}/${row.firstGraded}）`
        : muted('暂无有效记录')
  },
  {
    title: '做错题数',
    key: 'wrongQuestions',
    width: 100,
    render: row => (row.questions.length ? `${row.wrongQuestions} 题` : muted('—'))
  },
  {
    title: '订正通过',
    key: 'correctedQuestions',
    width: 100,
    render: row => (row.correctedQuestions === undefined ? muted('暂无记录') : `${row.correctedQuestions} 题`)
  },
  {
    title: '完成番茄',
    key: 'completed',
    width: 104,
    render: row => (row.rounds.length ? `${row.completed} / ${row.rounds.length} 轮` : muted('暂无记录'))
  },
  {
    title: '每日一练',
    key: 'dailyPractices',
    width: 110,
    render: row =>
      row.dailyPractices?.length
        ? h(
            NButton,
            {
              text: true,
              type: 'primary',
              onClick: () => open(row, 'daily-practice'),
              'aria-label': `查看 ${row.day} ${row.subjectName} 每日一练`
            },
            { default: () => `${row.dailyPractices!.length} 轮` }
          )
        : muted('暂无记录')
  },
  {
    title: '操作',
    key: 'action',
    width: 100,
    fixed: 'right',
    render: row =>
      h(
        NButton,
        {
          size: 'small',
          type: 'primary',
          ghost: true,
          onClick: () => open(row),
          'aria-label': `查看 ${row.day} ${row.subjectName} 学习详情`
        },
        { default: () => '查看详情' }
      )
  }
]);
const activityColumns: DataTableColumns<DailyActivity> = [
  { title: '学习内容', key: 'title', minWidth: 200, ellipsis: { tooltip: true } },
  { title: '来源', key: 'source', width: 150 },
  { title: '学习时长', key: 'minutes', width: 120, render: row => formatDuration(row.minutes) },
  { title: '开始时间', key: 'firstAt', width: 170, render: row => formatBeijingTime(row.firstAt) },
  { title: '最后学习', key: 'lastAt', width: 170, render: row => formatBeijingTime(row.lastAt) }
];
function activityKey(row: DailyActivity) {
  return row.id;
}
const itemColumns: DataTableColumns<(typeof items.value)[number]> = [
  {
    title: '学习内容',
    key: 'title',
    minWidth: 190,
    render: row => h('div', {}, [h('div', {}, row.title), muted(row.roundTitle)])
  },
  { title: '结果', key: 'status', width: 118, render: row => itemStatuses[row.status ?? ''] ?? '已记录' },
  {
    title: '详情',
    key: 'detail',
    minWidth: 230,
    render: row =>
      h(
        'div',
        { class: 'daily-text' },
        `${row.detail || '暂无补充说明'}${row.score === undefined ? '' : ` · ${row.score}/10 分`}`
      )
  }
];
const roundColumns: DataTableColumns<PomodoroRecord> = [
  {
    type: 'expand',
    renderExpand: row =>
      h('div', { class: 'daily-text' }, [
        h(
          'p',
          {},
          `结束：${row.endedAt === null ? '尚无结束记录' : formatBeijingTime(new Date(row.endedAt).toISOString())}；暂停：${row.pausedMs === null ? '未记录累计暂停' : formatDuration(row.pausedMs / 60000)}`
        ),
        ...(row.targets.length
          ? row.targets.map(target => h('p', {}, `${target.done ? '已完成' : '未完成'} · ${target.title}`))
          : [h('p', {}, '本轮未保存学习目标清单。')])
      ])
  },
  { title: '学习任务', key: 'title', minWidth: 190 },
  {
    title: '开始时间',
    key: 'startedAt',
    width: 170,
    render: row => formatBeijingTime(new Date(row.startedAt).toISOString())
  },
  { title: '学习计时', key: 'elapsedMs', width: 110, render: row => formatDuration(row.elapsedMs / 60000) },
  {
    title: '状态',
    key: 'status',
    width: 115,
    render: row =>
      h(
        NTag,
        {
          size: 'small',
          bordered: false,
          type: ['completed', 'resting'].includes(row.status)
            ? 'success'
            : row.status === 'unconfirmed'
              ? 'warning'
              : 'default'
        },
        { default: () => statuses[row.status] }
      )
  },
  {
    title: '目标完成',
    key: 'targets',
    width: 110,
    render: row =>
      row.targets.length ? `${row.targets.filter(target => target.done).length} / ${row.targets.length}` : '未记录目标'
  }
];
const questionColumns: DataTableColumns<DailyQuestion> = [
  {
    type: 'expand',
    renderExpand: row =>
      h('div', { class: 'daily-text' }, [
        h('p', {}, `题目：${row.title}`),
        h('p', {}, `学生答案：${row.studentAnswer || '未留存'}`),
        h('p', {}, `参考答案：${row.expectedAnswer || '未留存'}`),
        h('p', {}, `批改意见：${row.feedback || '未留存'}`),
        h('p', {}, `题目版本：${row.questionRevision || '旧记录未留存'}`)
      ])
  },
  { title: '题目', key: 'title', minWidth: 230, ellipsis: { tooltip: true } },
  { title: '批改时间', key: 'at', width: 168, render: row => formatBeijingTime(row.at) },
  {
    title: '结果',
    key: 'verdict',
    width: 100,
    render: row =>
      h(
        NTag,
        {
          size: 'small',
          bordered: false,
          type:
            row.verdict === 'correct' ? 'success' : ['incorrect', 'partial'].includes(row.verdict) ? 'error' : 'warning'
        },
        { default: () => verdicts[row.verdict] ?? '待核对' }
      )
  },
  { title: '来源', key: 'source', width: 140, render: row => row.source || '历史拍照批改' },
  {
    title: '统计归属',
    key: 'first',
    width: 160,
    render: row =>
      row.assisted
        ? '辅助作答，不计首次正确率'
        : row.first
          ? '首次有效作答'
          : ['review', 'unanswered'].includes(row.verdict)
            ? '不计正确率'
            : '后续作答 / 订正'
  }
];
watch(
  () => props.student.id,
  () => {
    clear();
    authorized.value = Boolean(auth.profile && ['Admin', 'Parent'].includes(auth.profile.role));
    page.value = 1;
    void load();
  },
  { immediate: true, flush: 'sync' }
);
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
  <section v-if="authorized" class="daily-learning flex-col gap-16px" aria-label="每日学习">
    <NCard :bordered="false" size="small" class="card-wrapper" title="筛选条件">
      <NForm inline label-placement="left" :show-feedback="false" class="daily-filter" @submit.prevent="submit">
        <NFormItem label="日期">
          <NDatePicker
            type="daterange"
            :to="false"
            value-format="yyyy-MM-dd"
            :formatted-value="dates"
            :is-date-disabled="dateDisabled"
            :clearable="false"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            @update:formatted-value="updateDates"
          />
        </NFormItem>
        <NFormItem label="科目">
          <NSelect v-model:value="subject" :options="subjectOptions" aria-label="每日学习科目" class="daily-subject" />
        </NFormItem>
        <NFormItem>
          <NSpace>
            <NButton type="primary" attr-type="submit" :loading="loading">查询</NButton>
            <NButton @click="shortcut('today')">今天</NButton>
            <NButton @click="shortcut('yesterday')">昨天</NButton>
            <NButton @click="shortcut('week')">近 7 天</NButton>
          </NSpace>
        </NFormItem>
      </NForm>
      <NAlert v-if="filterError" type="warning" class="mt-12px" role="alert">{{ filterError }}</NAlert>
    </NCard>
    <NAlert v-if="error" type="error" title="学习记录加载失败" role="alert">
      <p>{{ error }}</p>
      <NButton data-testid="daily-retry" @click="load">重试</NButton>
    </NAlert>
    <template v-else>
      <NGrid v-if="report" cols="2 m:4" responsive="screen" :x-gap="16" :y-gap="16" class="daily-statistics">
        <NGridItem>
          <NCard :bordered="false" size="small" class="card-wrapper">
            <NStatistic label="课程学习时长">{{ formatDuration(totals.minutes) }}</NStatistic>
          </NCard>
        </NGridItem>
        <NGridItem>
          <NCard :bordered="false" size="small" class="card-wrapper">
            <NStatistic label="学习事项" :value="totals.items"><template #suffix>项</template></NStatistic>
          </NCard>
        </NGridItem>
        <NGridItem>
          <NCard :bordered="false" size="small" class="card-wrapper">
            <NStatistic label="首次正确率">{{ firstAccuracy(totals.correct, totals.first) }}</NStatistic>
            <NText depth="3">首次答对 {{ totals.correct }} / 有效批改 {{ totals.first }} 题</NText>
          </NCard>
        </NGridItem>
        <NGridItem>
          <NCard :bordered="false" size="small" class="card-wrapper">
            <NStatistic label="计时完成">{{ totals.completed }} / {{ totals.rounds }} 轮</NStatistic>
          </NCard>
        </NGridItem>
      </NGrid>
      <NCard title="每日学习记录" :bordered="false" size="small" class="card-wrapper">
        <template #header-extra>
          <NButton :loading="loading" data-testid="daily-refresh" @click="load">刷新</NButton>
        </template>
        <div v-if="report" class="daily-caption">
          <NText>{{ period }} · 北京时间</NText>
          <NText depth="3">最近同步：{{ formatBeijingTime(report.lastSyncedAt, '暂无同步记录') }}</NText>
        </div>
        <NDataTable
          :columns="columns"
          :data="report?.rows ?? []"
          :row-key="rowKey"
          :loading="loading"
          :scroll-x="1310"
          :pagination="report && report.rows.length > 9 ? pagination : false"
          :bordered="false"
          aria-label="每日学习记录表"
        />
      </NCard>
    </template>
    <NDrawer :show="selected !== null" width="min(900px, 100vw)" class="daily-detail-drawer" @update:show="closeDrawer">
      <NDrawerContent v-if="selected" :title="`${selected.day} · ${selected.subjectName}学习详情`" closable>
        <NDescriptions label-placement="top" :column="2" bordered size="small">
          <NDescriptionsItem label="学生">{{ student.displayName }}</NDescriptionsItem>
          <NDescriptionsItem label="课程学习时长">{{ formatDuration(selected.courseMinutes) }}</NDescriptionsItem>
          <NDescriptionsItem label="首次正确率">
            {{ firstAccuracy(selected.firstCorrect, selected.firstGraded) }}
          </NDescriptionsItem>
          <NDescriptionsItem label="计时完成">
            {{ selected.completed }} / {{ selected.rounds.length }} 轮
          </NDescriptionsItem>
          <NDescriptionsItem label="订正通过">
            {{ selected.correctedQuestions === undefined ? '暂无记录' : `${selected.correctedQuestions} 题` }}
          </NDescriptionsItem>
        </NDescriptions>
        <NTabs v-model:value="drawerTab" type="line" animated class="mt-16px">
          <NTabPane name="daily-practice" :tab="`每日一练（${selected.dailyPractices?.length ?? 0}）`">
            <DailyPractices :records="selected.dailyPractices ?? []" :student-id="student.id" :role="consoleRole" />
          </NTabPane>
          <NTabPane name="items">
            <template #tab>
              <button type="button" :aria-pressed="drawerTab === 'items'">学习内容（{{ selected.itemCount }}）</button>
            </template>
            <NDataTable
              v-if="selected.activities?.length"
              :columns="activityColumns"
              :data="selected.activities"
              :row-key="activityKey"
              :bordered="false"
              :scroll-x="810"
              :pagination="{ pageSize: 10 }"
              aria-label="课程学习内容"
            />
            <template v-if="items.length">
              <h3 class="my-12px">番茄钟学习明细</h3>
              <NDataTable
                :columns="itemColumns"
                :data="items"
                :bordered="false"
                :scroll-x="560"
                :pagination="{ pageSize: 10 }"
              />
            </template>
            <NEmpty v-if="!selected.activities?.length && !items.length" description="当天暂无已同步的学习事项明细" />
          </NTabPane>
          <NTabPane name="rounds">
            <template #tab>
              <button type="button" :aria-pressed="drawerTab === 'rounds'">
                番茄钟（{{ selected.rounds.length }}）
              </button>
            </template>
            <NDataTable
              v-if="selected.rounds.length"
              :columns="roundColumns"
              :data="selected.rounds"
              :row-key="roundKey"
              :render-expand-icon="expandIcon"
              :bordered="false"
              :scroll-x="820"
              :pagination="{ pageSize: 10 }"
            />
            <NEmpty v-else description="当天暂无已同步的番茄记录" />
          </NTabPane>
          <NTabPane name="grades">
            <template #tab>
              <button type="button" :aria-pressed="drawerTab === 'grades'">
                作答与批改（{{ selected.questions.length }}）
              </button>
            </template>
            <NDataTable
              v-if="selected.questions.length"
              :columns="questionColumns"
              :data="selected.questions"
              :row-key="gradeKey"
              :render-expand-icon="expandIcon"
              :bordered="false"
              :scroll-x="840"
              :pagination="{ pageSize: 10 }"
            />
            <NEmpty v-else description="当天暂无可追溯的逐次作答记录" />
          </NTabPane>
        </NTabs>
      </NDrawerContent>
    </NDrawer>
  </section>
</template>

<style scoped>
.daily-learning {
  min-width: 0;
}
.daily-filter {
  flex-wrap: wrap;
  gap: 12px 0;
}
.daily-filter :deep(.n-form-item) {
  margin-bottom: 0;
}
.daily-subject {
  width: 150px;
}
.daily-caption {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}
:deep(.daily-statistics .n-card) {
  height: 100%;
}
:global(.daily-detail-drawer .n-tabs-tab__label > button),
:global(.daily-detail-drawer .n-data-table-expand-trigger button) {
  background: transparent;
  padding: 0;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
:global(.daily-detail-drawer .n-data-table-expand-trigger button) {
  width: 24px;
  height: 24px;
}
:deep(.daily-excerpt) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 340px;
  margin-bottom: 4px;
}
:global(.daily-detail-drawer .daily-text) {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.8;
}
:global(.daily-detail-drawer .daily-text p) {
  margin: 6px 0;
}
details {
  line-height: 1.8;
}
@media (max-width: 600px) {
  .daily-filter :deep(.n-form-item) {
    width: 100%;
    margin-right: 0;
  }
  .daily-filter :deep(.n-form-item-blank) {
    min-width: 0;
  }
  .daily-filter :deep(.n-date-picker) {
    width: 100%;
  }
  .daily-subject {
    width: 100%;
  }
  :deep(.daily-statistics .n-statistic-value__content) {
    font-size: 20px;
    white-space: normal;
    overflow-wrap: anywhere;
  }
}
</style>
