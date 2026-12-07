import { beforeEach, expect, it, vi } from 'vitest';
import { reactive } from 'vue';
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils';
import { NDatePicker, NSelect } from 'naive-ui';
import PomodoroDaily from '@/features/reports/components/pomodoro-daily.vue';
import { beijingDay, getPomodoroDaily } from '@/features/reports/pomodoro-api';
import StudentOverview from '@/features/students/components/student-overview.vue';

const mocks = vi.hoisted(() => ({ api: vi.fn(), detail: vi.fn(), list: vi.fn() }));
const auth = reactive({ profile: { id: 'parent', role: 'Parent' }, sessionRevision: 0 });
vi.mock('@/store/modules/auth', () => ({ useAuthStore: () => auth }));
vi.mock('@/service/request', () => ({ api: mocks.api }));
vi.mock('@/features/students/api', async original => ({
  ...(await original<object>()),
  getStudentDetail: mocks.detail,
  listStudents: mocks.list
}));
vi.mock('@/hooks/common/echarts', async () => {
  const { shallowRef } = await import('vue');
  return { useEcharts: () => ({ domRef: shallowRef(null), updateOptions: vi.fn() }) };
});
const report = {
  day: '2026-11-29',
  timezone: 'Asia/Shanghai',
  lastSyncedAt: '2026-11-29T10:30:00Z',
  summary: { total: 1, completed: 1, stopped: 0, learningMs: 1500000 },
  warnings: ['存在重叠番茄：汇总时长按各轮时间窗口比例估算去重，各轮原始计时保留。'],
  records: [
    {
      id: 'round-a',
      unitId: 'math-8b-11',
      subject: 'math',
      title: '二次根式',
      status: 'completed',
      startedAt: Date.parse('2026-11-29T10:00:00Z'),
      endedAt: Date.parse('2026-11-29T10:25:00Z'),
      elapsedMs: 1500000,
      pausedMs: 60000,
      updatedAt: '2026-11-29T10:30:00Z',
      targets: [{ id: 'target', title: '解释性质', done: false }],
      items: [
        {
          id: 'q',
          title: '课堂练习',
          kind: 'question',
          status: 'corrected',
          detail: '<script>unsafe</script>订正通过',
          score: 8
        }
      ]
    }
  ]
};
beforeEach(() => {
  vi.clearAllMocks();
  auth.profile = { id: 'parent', role: 'Parent' };
  auth.sessionRevision++;
  mocks.api.mockResolvedValue(report);
});
it('requests the correct authorized report with Beijing dates and rejects invalid dates before I/O', async () => {
  expect(beijingDay(Date.parse('2026-11-29T16:00:00Z'))).toBe('2026-11-30');
  const signal = new AbortController().signal;
  await getPomodoroDaily('Admin', 'a/b', '2026-11-29', 'physics', signal);
  expect(mocks.api).toHaveBeenCalledWith('/admin/students/a%2Fb/pomodoros?day=2026-11-29&subject=physics', { signal });
  expect(() => getPomodoroDaily('Parent', 'a', '2026-02-30', 'all')).toThrow('日期');
});
it('shows one daily overview and expandable real records, distinguishing timer completion from goals', async () => {
  const page = mount(PomodoroDaily, { props: { student: { id: 'a', displayName: '安' } } });
  await flushPromises();
  expect(mocks.api.mock.calls[0][0]).toContain(`/parent/children/a/pomodoros?day=${beijingDay()}&subject=all`);
  expect(page.text()).toContain('番茄日报');
  expect(page.text()).toContain('25 分钟');
  expect(page.text()).toContain('计时完成');
  await page.get('[data-testid="pomodoro-detail"]').trigger('click');
  await flushPromises();
  const drawer = new DOMWrapper(document.body).get('.n-drawer');
  expect(drawer.text()).toContain('解释性质');
  expect(drawer.text()).toContain('未完成');
  expect(drawer.text()).toContain('8/10');
  expect(drawer.text()).toContain('<script>unsafe</script>');
  expect(drawer.find('script').exists()).toBe(false);
  expect(page.text()).not.toContain('估算去重');
  expect(page.text()).not.toContain('北京时间开始日期');
  page.unmount();
});
it('changes dates and subjects, cancels old responses and clears data when accounts change', async () => {
  let resolve!: (value: unknown) => void;
  mocks.api.mockImplementationOnce(
    () =>
      new Promise(done => {
        resolve = done;
      })
  );
  const page = mount(PomodoroDaily, { props: { student: { id: 'a', displayName: '安' } } });
  await flushPromises();
  const oldSignal = mocks.api.mock.calls[0][1].signal as AbortSignal;
  page.getComponent(NDatePicker).vm.$emit('update:formatted-value', '2026-11-28');
  await flushPromises();
  expect(oldSignal.aborted).toBe(true);
  page.getComponent(NSelect).vm.$emit('update:value', 'english');
  await flushPromises();
  expect(mocks.api.mock.lastCall?.[0]).toContain('day=2026-11-28&subject=english');
  resolve({ ...report, records: [{ ...report.records[0], title: '陈旧记录' }] });
  await flushPromises();
  expect(page.text()).not.toContain('陈旧记录');
  auth.sessionRevision++;
  await flushPromises();
  expect(page.text()).not.toContain('二次根式');
  const requests = mocks.api.mock.calls.length;
  await page.setProps({ student: { id: 'b', displayName: '北' } });
  await flushPromises();
  expect(mocks.api.mock.calls.length).toBe(requests + 1);
  expect(mocks.api.mock.lastCall?.[0]).toContain('/children/b/');
  page.unmount();
});
it('shows errors separately from empty reports and retries without affecting other overview sections', async () => {
  mocks.api.mockRejectedValueOnce(new Error('无法读取日报'));
  const page = mount(PomodoroDaily, { props: { student: { id: 'a', displayName: '安' } } });
  await flushPromises();
  expect(page.text()).toContain('无法读取日报');
  expect(page.text()).not.toContain('当天暂无');
  mocks.api.mockResolvedValue({
    ...report,
    summary: { total: 0, completed: 0, stopped: 0, learningMs: 0 },
    records: [],
    warnings: []
  });
  await page.get('[data-testid=pomodoro-retry]').trigger('click');
  await flushPromises();
  expect(page.text()).toContain('当天暂无已同步的番茄记录');
  page.unmount();
});
it('aborts a request on unmount and does not revive its late result', async () => {
  let resolve!: (value: unknown) => void;
  mocks.api.mockImplementationOnce(
    () =>
      new Promise(done => {
        resolve = done;
      })
  );
  const page = mount(PomodoroDaily, { props: { student: { id: 'a', displayName: '安' } } });
  await flushPromises();
  const signal = mocks.api.mock.calls[0][1].signal as AbortSignal;
  page.unmount();
  expect(signal.aborted).toBe(true);
  resolve(report);
  await flushPromises();
});
it('includes the report in the default parent overview and administrator detail', async () => {
  const detail = {
    student: { id: 'a', displayName: '安' },
    report: { subjects: [], warnings: [], timeNote: '', note: '', lastSyncedAt: null },
    growth: { timezone: 'Asia/Shanghai', points: [], note: '' },
    rewards: { entries: [], summaries: [], invalid: 0, confirmations: [], note: '' }
  };
  mocks.list.mockResolvedValue({ rows: [detail.student] });
  mocks.detail.mockResolvedValue(detail);
  const stubs = { RouterLink: true, ReportPanel: true, HistoryPanel: true, RewardLedger: true };
  const parent = mount(StudentOverview, { global: { stubs } });
  await flushPromises();
  expect(parent.findComponent(PomodoroDaily).exists()).toBe(false);
  await parent
    .findAll('.n-tabs-tab')
    .find(tab => tab.text() === '番茄钟')!
    .trigger('click');
  await flushPromises();
  expect(parent.findComponent(PomodoroDaily).exists()).toBe(true);
  parent.unmount();
  auth.profile.role = 'Admin';
  const admin = mount(StudentOverview, { props: { studentId: 'a' }, global: { stubs } });
  await flushPromises();
  await admin
    .findAll('.n-tabs-tab')
    .find(tab => tab.text() === '番茄钟')!
    .trigger('click');
  await flushPromises();
  expect(admin.findComponent(PomodoroDaily).exists()).toBe(true);
  expect(mocks.api.mock.lastCall?.[0]).toContain('/admin/students/a/pomodoros');
  admin.unmount();
});
