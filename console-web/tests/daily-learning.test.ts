import { beforeEach, expect, it, vi } from 'vitest';
import { reactive } from 'vue';
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils';
import { NDataTable, NDatePicker, NSelect } from 'naive-ui';
import DailyLearning from '@/features/reports/components/daily-learning.vue';
import { dayOffset, firstAccuracy, getDailyLearning, validateDailyFilter } from '@/features/reports/daily-learning-api';
import { beijingDay } from '@/features/reports/pomodoro-api';

const mocks = vi.hoisted(() => ({ api: vi.fn() }));
const auth = reactive({ profile: { id: 'parent', role: 'Parent' }, sessionRevision: 0 });
vi.mock('@/store/modules/auth', () => ({ useAuthStore: () => auth }));
vi.mock('@/service/request', () => ({ api: mocks.api }));
const today = beijingDay();
const sample = () => ({
  from: today,
  to: today,
  subject: 'all',
  timezone: 'Asia/Shanghai',
  lastSyncedAt: null,
  coverage: '仅覆盖拍照题',
  warnings: [],
  timeNote: '',
  rows: [
    {
      key: `${today}/math`,
      day: today,
      subject: 'math',
      subjectName: '数学',
      courseMinutes: 30,
      itemCount: 0,
      firstGraded: 2,
      firstCorrect: 1,
      wrongQuestions: 1,
      completed: 0,
      rounds: [],
      questions: []
    },
    {
      key: `${today}/physics`,
      day: today,
      subject: 'physics',
      subjectName: '物理',
      courseMinutes: null,
      itemCount: 0,
      firstGraded: 0,
      firstCorrect: 0,
      wrongQuestions: 0,
      completed: 0,
      rounds: [],
      questions: []
    }
  ]
});
async function render() {
  const wrapper = mount(DailyLearning, { props: { student: { id: 'child-a', displayName: '小安' } } });
  await flushPromises();
  return wrapper;
}
beforeEach(() => {
  vi.clearAllMocks();
  auth.profile = { id: 'parent', role: 'Parent' };
  auth.sessionRevision++;
  mocks.api.mockResolvedValue(sample());
});
it('validates dates and seven-day bounds and chooses the authorized role endpoint', async () => {
  expect(firstAccuracy(1, 2)).toBe('50%');
  expect(firstAccuracy(0, 0)).toBe('暂无有效记录');
  expect(() => validateDailyFilter({ from: '2026-02-30', to: today, subject: 'all' })).toThrow();
  expect(() => validateDailyFilter({ from: dayOffset(today, -7), to: today, subject: 'all' })).toThrow('7 天');
  await getDailyLearning('Admin', 'a/b', { from: today, to: today, subject: 'all' });
  expect(mocks.api.mock.lastCall?.[0]).toContain('/admin/students/a%2Fb/daily-learning');
  await getDailyLearning('Parent', 'child', { from: today, to: today, subject: 'all' });
  expect(mocks.api.mock.lastCall?.[0]).toContain('/parent/children/child/daily-learning');
});
it('renders evidence and missing values separately in the actual table', async () => {
  const page = await render();
  expect(page.getComponent(NDataTable).props('data')).toHaveLength(2);
  expect(page.text()).toContain('30 分钟');
  expect(page.text()).toContain('50%');
  expect(page.text()).toContain('暂无时间记录');
  expect(page.text()).toContain('暂无有效记录');
  expect(page.text()).not.toContain('仅覆盖拍照题');
  page.unmount();
});
it('applies filters on query and keeps the applied period when refreshing unsubmitted edits', async () => {
  const page = await render();
  page.getComponent(NSelect).vm.$emit('update:value', 'physics');
  page.getComponent(NDatePicker).vm.$emit('update:formatted-value', [dayOffset(today, -1), dayOffset(today, -1)]);
  await page.get('[data-testid="daily-refresh"]').trigger('click');
  await flushPromises();
  expect(mocks.api.mock.lastCall?.[0]).toContain(`from=${today}&to=${today}&subject=all`);
  await page.get('form').trigger('submit');
  await flushPromises();
  expect(mocks.api.mock.lastCall?.[0]).toContain(
    `from=${dayOffset(today, -1)}&to=${dayOffset(today, -1)}&subject=physics`
  );
  await page
    .findAll('button')
    .find(button => button.text() === '近 7 天')!
    .trigger('click');
  await flushPromises();
  expect(mocks.api.mock.lastCall?.[0]).toContain(`from=${dayOffset(today, -6)}&to=${today}`);
  page.unmount();
});
it('aborts the old student request and ignores its late response', async () => {
  let resolve!: (value: ReturnType<typeof sample>) => void;
  mocks.api.mockImplementationOnce(
    () =>
      new Promise(done => {
        resolve = done;
      })
  );
  const page = await render();
  const signal = mocks.api.mock.calls[0][1].signal as AbortSignal;
  const empty = { ...sample(), rows: [] };
  mocks.api.mockResolvedValueOnce(empty);
  await page.setProps({ student: { id: 'child-b', displayName: '小北' } });
  await flushPromises();
  expect(signal.aborted).toBe(true);
  resolve(sample());
  await flushPromises();
  expect(page.getComponent(NDataTable).props('data')).toHaveLength(0);
  page.unmount();
});
it('clears sensitive data on an access error and retries without treating it as empty', async () => {
  const page = await render();
  mocks.api.mockRejectedValueOnce(new Error('无权访问该学生'));
  await page.get('[data-testid="daily-refresh"]').trigger('click');
  await flushPromises();
  expect(page.text()).toContain('无权访问该学生');
  expect(page.text()).not.toContain('50%');
  await page.get('[data-testid="daily-retry"]').trigger('click');
  await flushPromises();
  expect(page.text()).toContain('50%');
  page.unmount();
});
it('immediately hides all student data after the account session changes', async () => {
  const page = await render();
  auth.sessionRevision++;
  await flushPromises();
  expect(page.text()).not.toContain('数学');
  expect(page.find('section').exists()).toBe(false);
  page.unmount();
});
it.each(['math', 'english', 'physics'])(
  'shows %s activities, submitted answers and correction evidence without recalculating first accuracy',
  async subject => {
    const report = sample();
    mocks.api.mockResolvedValue({
      ...report,
      coverage: '三科学习事件和拍照批改，辅助作答不计首次正确率',
      rows: [
        {
          ...report.rows[0],
          subject,
          subjectName: subject,
          itemCount: 1,
          correctedQuestions: 2,
          activities: [
            {
              id: 'event',
              title: '可追溯课程内容',
              source: 'course',
              contentId: 'point-1',
              minutes: 5,
              firstAt: `${today}T00:00:00Z`,
              lastAt: `${today}T00:05:00Z`
            }
          ],
          questions: [
            {
              id: 'attempt',
              questionId: 'q1',
              at: `${today}T00:03:00Z`,
              title: '提交时题目',
              unitId: 'unit',
              verdict: 'correct',
              studentAnswer: '<script>学生原答案</script>',
              expectedAnswer: '参考答案快照',
              feedback: '本次订正意见',
              source: 'practice',
              assisted: true,
              questionRevision: 'revision-2',
              first: false
            }
          ]
        }
      ]
    });
    const page = await render();
    try {
      expect(page.text()).toContain('50%');
      expect(page.text()).toContain('可追溯课程内容');
      expect(page.text()).toContain('2 题');
      await page.get(`button[aria-label="查看 ${today} ${subject} 学习详情"]`).trigger('click');
      await flushPromises();
      const drawer = new DOMWrapper(document.body).get('.n-drawer');
      expect(drawer.text()).toContain('可追溯课程内容');
      expect(drawer.text()).toContain('5 分钟');
      await drawer
        .findAll('.n-tabs-tab')
        .find(tab => tab.text().includes('作答与批改'))!
        .trigger('click');
      await flushPromises();
      expect(drawer.text()).toContain('辅助作答，不计首次正确率');
      await drawer.get('button[aria-label="展开记录"]').trigger('click');
      await flushPromises();
      expect(drawer.text()).toContain('参考答案快照');
      expect(drawer.text()).toContain('本次订正意见');
      expect(drawer.text()).toContain('revision-2');
      expect(drawer.text()).toContain('<script>学生原答案</script>');
      expect(drawer.find('script').exists()).toBe(false);
      auth.sessionRevision++;
      await flushPromises();
      expect(new DOMWrapper(document.body).text()).not.toContain('学生原答案');
    } finally {
      page.unmount();
    }
  }
);
