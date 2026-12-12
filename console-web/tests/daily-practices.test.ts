import { beforeEach, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import DailyPractices from '@/features/reports/components/daily-practices.vue';
import type { DailyPracticeSummary } from '@/features/reports/daily-practice-api';

const mocks = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock('@/service/request', () => ({ api: mocks.api }));
const row: DailyPracticeSummary = {
  id: 'practice-1',
  attemptId: 'round-1',
  subject: 'math',
  unitId: 'math-8a-04',
  nodeId: 'coordinates',
  unitTitle: '平面直角坐标系',
  nodeTitle: '有序数对与坐标',
  day: '2026-12-06',
  round: 1,
  status: 'graded',
  score: 8,
  startedAt: 1796518800000,
  submittedAt: 1796518860000
};
const detail = () => ({
  summary: row,
  attempt: {},
  questions: [
    {
      id: 'q',
      title: '<script>alert(1)</script>题目',
      section: '',
      answer: '2',
      expectedAnswer: '3',
      points: 2,
      score: 0,
      verdict: 'incorrect',
      feedback: '请订正',
      rubric: '按小问给分',
      explanation: '解析',
      source: '',
      diagram: '',
      doc: null
    }
  ]
});
const render = () => mount(DailyPractices, { props: { records: [row], studentId: 'a', role: 'Parent' } });
beforeEach(() => {
  vi.clearAllMocks();
  mocks.api.mockResolvedValue(detail());
});
it('opens complete attempt through the correct role endpoint, renders escaped content and supports return', async () => {
  const page = render();
  await page.get('.practice-open').trigger('click');
  await flushPromises();
  expect(mocks.api.mock.lastCall?.[0]).toBe('/parent/children/a/daily-practices/practice-1');
  expect(page.text()).toContain('8 / 10 分');
  expect(page.text()).toContain('请订正');
  expect(page.find('script').exists()).toBe(false);
  expect(page.text()).toContain('<script>alert(1)</script>');
  await page.get('.practice-back').trigger('click');
  expect(page.find('.practice-open').exists()).toBe(true);
  page.unmount();
});
it('keeps a failed selection retryable and clears stale details on account/student change', async () => {
  mocks.api.mockRejectedValueOnce(new Error('读取失败'));
  const page = render();
  await page.get('.practice-open').trigger('click');
  await flushPromises();
  expect(page.text()).toContain('读取失败');
  let resolve!: (value: ReturnType<typeof detail>) => void;
  mocks.api.mockImplementationOnce(
    () =>
      new Promise(done => {
        resolve = done;
      })
  );
  await page
    .findAll('button')
    .find(b => b.text() === '重试')!
    .trigger('click');
  const signal = mocks.api.mock.lastCall?.[1].signal as AbortSignal;
  await page.setProps({ studentId: 'b', records: [] });
  expect(signal.aborted).toBe(true);
  resolve(detail());
  await flushPromises();
  expect(page.text()).not.toContain('请订正');
  expect(page.text()).toContain('当天暂无每日一练记录');
  page.unmount();
});
