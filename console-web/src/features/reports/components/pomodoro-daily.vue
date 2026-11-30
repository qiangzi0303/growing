<script setup lang="ts">
import { computed, onUnmounted, ref, shallowRef, watch } from 'vue';
import { NAlert, NButton, NCard, NCollapse, NCollapseItem, NEmpty, NSelect, NSpin, NTag } from 'naive-ui';
import { useAuthStore } from '@/store/modules/auth';
import type { ConsoleRole, StudentIdentity } from '@/features/students/api';
import { formatBeijing, formatDuration } from '../api';
import { beijingDay, getPomodoroDaily } from '../pomodoro-api';
import type { PomodoroDailyReport, PomodoroStatus, PomodoroSubject } from '../pomodoro-api';

const props = defineProps<{ student: StudentIdentity }>();
const auth = useAuthStore();
const day = ref(beijingDay());
const subject = ref<PomodoroSubject>('all');
const report = shallowRef<PomodoroDailyReport | null>(null);
const loading = ref(false), error = ref(''), authorized = ref(false);
let sequence = 0, controller: AbortController | null = null;
const subjectNames = { all: '全部学科', math: '数学', english: '英语', physics: '物理' };
const subjectOptions = Object.entries(subjectNames).map(([value, label]) => ({ value, label }));
const statuses: Record<PomodoroStatus, string> = { learning: '计时中', paused: '已暂停', resting: '休息中', completed: '计时完成', stopped: '提前结束', timeout: '超时结束', unconfirmed: '状态待确认' };
const itemStatuses: Record<string, string> = { read: '已阅读', graded: '已评分', submitted: '已提交', pending: '待批改', correct: '首次答对', incorrect: '需订正', corrected: '订正通过', answered: '已答疑' };
const duration = (ms: number) => formatDuration(ms / 60000);
const clock = (at: number) => new Date(at).toLocaleTimeString('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hour12: false });
const metrics = computed(() => report.value ? [
  { label: '番茄记录', value: `${report.value.summary.total} 轮` },
  { label: '学习计时', value: duration(report.value.summary.learningMs) },
  { label: '计时完成', value: `${report.value.summary.completed} 轮` },
  { label: '提前／超时结束', value: `${report.value.summary.stopped} 轮` }
] : []);
function clear() {
  sequence++; controller?.abort(); report.value = null; error.value = ''; loading.value = false;
}
async function load() {
  clear();
  if (!authorized.value || !auth.profile || !props.student.id) return;
  const current = sequence; controller = new AbortController(); loading.value = true;
  try {
    const result = await getPomodoroDaily(auth.profile.role as ConsoleRole, props.student.id, day.value, subject.value, controller.signal);
    if (current !== sequence) return;
    if (!result?.summary || !Array.isArray(result.records) || !Array.isArray(result.warnings)) throw new Error('日报数据暂时无法读取，请重试。');
    report.value = result;
  } catch (cause) {
    if (current === sequence) error.value = cause instanceof Error ? cause.message : '日报读取失败，请重试。';
  } finally { if (current === sequence) loading.value = false; }
}
watch(() => props.student.id, () => {
  clear(); authorized.value = Boolean(auth.profile && ['Admin', 'Parent'].includes(auth.profile.role));
  void load();
}, { immediate: true, flush: 'sync' });
watch([day, subject], () => { void load(); });
watch(() => [auth.profile?.id, auth.profile?.role, auth.sessionRevision], () => { clear(); authorized.value = false; }, { flush: 'sync' });
onUnmounted(clear);
</script>

<template>
  <NCard v-if="authorized" class="pomodoro-daily" size="small" aria-label="番茄日报">
    <header class="daily-heading"><div><h3>番茄日报</h3><p class="muted">按北京时间开始日期归档</p></div><NButton :loading="loading" data-testid="pomodoro-refresh" @click="load">刷新日报</NButton></header>
    <div class="daily-filters">
      <label class="daily-date"><span>查看日期</span><input v-model="day" aria-label="日报日期" type="date" min="2000-01-01" :max="beijingDay()" /></label>
      <label class="daily-subject"><span>学科</span><NSelect v-model:value="subject" aria-label="日报学科" :options="subjectOptions" /></label>
    </div>
    <NSpin v-if="loading" size="small"><template #description><span role="status">正在读取番茄日报…</span></template></NSpin>
    <NAlert v-else-if="error" title="日报加载失败" type="error"><p>{{ error }}</p><NButton data-testid="pomodoro-retry" @click="load">重试读取</NButton></NAlert>
    <template v-else-if="report">
      <dl class="daily-metrics"><div v-for="metric in metrics" :key="metric.label"><dt>{{ metric.label }}</dt><dd>{{ metric.value }}</dd></div></dl>
      <p class="daily-note muted">学习计时不含休息，计时完成不代表目标全部完成；不与课程累计时长重复相加。</p>
      <NEmpty v-if="!report.records.length" description="当天暂无已同步的番茄记录" class="daily-empty"><template #extra><span class="muted">离线学习记录会在学生端联网后自动补齐。</span></template></NEmpty>
      <NCollapse v-else class="daily-rounds">
        <NCollapseItem v-for="(round, index) in report.records" :key="`${round.unitId}/${round.id}`" :name="`${round.unitId}/${round.id}`">
          <template #header><div class="round-header"><div class="round-title"><span class="round-number">{{ index + 1 }}</span><div><strong>{{ round.title }}</strong><p class="muted">{{ subjectNames[round.subject] }} · {{ clock(round.startedAt) }} 开始 · {{ duration(round.elapsedMs) }}</p></div></div><NTag size="small" :bordered="false" :type="round.status === 'completed' ? 'success' : round.status === 'unconfirmed' ? 'warning' : 'default'">{{ statuses[round.status] }}</NTag></div></template>
          <div class="round-detail">
            <dl class="round-times"><div><dt>开始</dt><dd>{{ formatBeijing(new Date(round.startedAt).toISOString()) }}</dd></div><div><dt>结束</dt><dd>{{ round.endedAt === null ? '尚无结束记录' : formatBeijing(new Date(round.endedAt).toISOString()) }}</dd></div><div><dt>暂停</dt><dd>{{ round.pausedMs === null ? '未记录累计暂停' : duration(round.pausedMs) }}</dd></div></dl>
            <p v-if="round.retryOf" class="muted">本轮为重新学习记录</p>
            <section v-if="round.targets.length" class="round-targets"><h4>学习目标 <span class="muted">{{ round.targets.filter(target => target.done).length }} / {{ round.targets.length }} 项完成</span></h4><ul><li v-for="target in round.targets" :key="target.id"><span>{{ target.title }}</span><span :class="target.done ? 'target-done' : 'muted'">{{ target.done ? '已完成' : '未完成' }}</span></li></ul></section>
            <section class="round-items"><h4>本轮学习明细 <span class="muted">{{ round.items.length }} 项</span></h4><p v-if="!round.items.length" class="muted">本轮尚无已同步的学习明细。</p><ul v-else><li v-for="item in round.items" :key="item.id"><div class="item-heading"><strong>{{ item.title }}</strong><span class="muted">{{ itemStatuses[item.status ?? ''] ?? '已记录' }}<template v-if="item.score !== undefined"> · {{ item.score }}/10</template></span></div><p v-if="item.detail">{{ item.detail }}</p></li></ul></section>
          </div>
        </NCollapseItem>
      </NCollapse>
      <footer class="daily-footer muted"><p>最近同步（北京时间）：{{ report.lastSyncedAt ? formatBeijing(report.lastSyncedAt) : '暂无同步记录' }}</p><p v-for="warning in report.warnings" :key="warning">{{ warning }}</p></footer>
    </template>
  </NCard>
</template>

<style scoped>
.pomodoro-daily { min-width: 0; }
.daily-heading { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; }
h3 { margin: 0; font-size: 18px; font-weight: 600; } h4 { margin: 0 0 12px; font-size: 14px; } h4 span { font-weight: 400; margin-left: 8px; }
.muted { color: #617268; } .daily-heading p { margin: 5px 0 0; font-size: 12px; }
.daily-filters { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 20px; }
.daily-filters label { display: grid; gap: 6px; min-width: 0; font-size: 13px; } .daily-date { flex: 0 1 190px; } .daily-subject { flex: 0 1 160px; }
input[type=date] { box-sizing: border-box; width: 100%; min-width: 0; height: 34px; border: 1px solid #d7dfda; border-radius: 3px; padding: 0 10px; font: inherit; color: inherit; background: transparent; }
input:focus-visible { outline: 2px solid #18794e; outline-offset: 2px; }
.daily-metrics { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; margin: 0; padding: 18px 0; border-top: 1px solid #e5eae7; border-bottom: 1px solid #e5eae7; }
.daily-metrics dt { color: #617268; font-size: 12px; } .daily-metrics dd { margin: 6px 0 0; font-size: 24px; font-weight: 600; font-variant-numeric: tabular-nums; }
.daily-note { font-size: 12px; line-height: 1.7; margin: 12px 0 20px; } .daily-empty { padding: 24px 0; }
.round-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; width: 100%; min-width: 0; }
.round-title { display: flex; align-items: center; gap: 12px; min-width: 0; } .round-title strong { font-weight: 500; overflow-wrap: anywhere; } .round-title p { margin: 4px 0 0; font-size: 12px; }
.round-number { flex: none; display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: #eef5ef; color: #38694f; font-size: 12px; }
.round-detail { padding: 8px 0 4px; } .round-times { display: flex; flex-wrap: wrap; gap: 10px 26px; margin: 0 0 20px; font-size: 12px; } .round-times dt { color: #617268; } .round-times dd { margin: 4px 0 0; }
.round-targets { margin-bottom: 20px; } ul { list-style: none; padding: 0; margin: 0; } .round-targets li { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding: 8px 0; border-bottom: 1px solid #edf0ed; } .round-targets li span:first-child { overflow-wrap: anywhere; } .round-targets li span:last-child { flex: none; font-size: 12px; } .target-done { color: #24744b; }
.round-items li { padding: 12px 0; border-bottom: 1px solid #edf0ed; } .item-heading { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 12px; } .item-heading strong { font-size: 13px; font-weight: 500; overflow-wrap: anywhere; } .item-heading span { font-size: 12px; } .round-items li p { white-space: pre-wrap; overflow-wrap: anywhere; margin: 8px 0 0; font-size: 13px; line-height: 1.75; }
.daily-footer { margin-top: 20px; font-size: 12px; line-height: 1.7; } .daily-footer p { margin: 6px 0; }
@media (max-width: 600px) { .daily-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); } .daily-metrics dd { font-size: 22px; } .daily-date, .daily-subject { flex: 1 1 125px; } .round-header { align-items: flex-start; } .round-title { gap: 8px; } .round-title p { line-height: 1.6; } .round-number { width: 22px; height: 22px; } }
</style>
