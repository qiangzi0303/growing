import { beforeEach, expect, it, vi } from 'vitest';
import { reactive } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { NDataTable, NPagination, NSelect } from 'naive-ui';
import LearningOverview from '@/features/reports/components/learning-overview.vue';
import { getLearningOverview } from '@/features/reports/learning-overview-api';
import { beijingDay } from '@/features/reports/pomodoro-api';

const mocks = vi.hoisted(() => ({ api: vi.fn() }));
const auth = reactive({ profile: { id: 'admin', role: 'Admin' }, sessionRevision: 0 });
vi.mock('@/store/modules/auth', () => ({ useAuthStore: () => auth }));
vi.mock('@/service/request', () => ({ api: mocks.api }));
const today = beijingDay();
const sample = () => ({
  from: today,
  to: today,
  page: 1,
  pageSize: 20,
  total: 21,
  rows: [
    {
      id: 'a',
      displayName: '小安',
      minutes: null,
      firstGraded: 2,
      firstCorrect: 1,
      wrongQuestions: 1,
      completed: 1,
      rounds: 2,
      itemCount: 3,
      lastSyncedAt: null
    },
    {
      id: 'b',
      displayName: '小北',
      minutes: 12,
      firstGraded: 0,
      firstCorrect: 0,
      wrongQuestions: 0,
      completed: 0,
      rounds: 0,
      itemCount: 1,
      lastSyncedAt: null
    }
  ],
  summary: {
    students: 21,
    activeStudents: 9,
    minutes: 123,
    firstGraded: 10,
    firstCorrect: 8,
    wrongQuestions: 2,
    completed: 8,
    rounds: 10
  },
  coverage: '三科学习事件；历史累计不计首次正确率'
});
async function render(home = false) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:pathMatch(.*)*', component: { template: '<div />' } }]
  });
  await router.push('/home');
  const page = mount(LearningOverview, {
    props: { home },
    global: {
      plugins: [router],
      stubs: {
        DailyLearning: {
          props: ['student'],
          template: '<div data-testid="child-daily">{{ student.displayName }}</div>'
        }
      }
    }
  });
  await flushPromises();
  return page;
}
beforeEach(() => {
  vi.clearAllMocks();
  auth.profile = { id: 'admin', role: 'Admin' };
  auth.sessionRevision++;
  mocks.api.mockResolvedValue(sample());
});
it('uses the role endpoint and rejects invalid ranges and pagination before I/O', async () => {
  await getLearningOverview('Parent', { from: today, to: today, q: '安 & 北', page: 2 });
  expect(mocks.api.mock.lastCall?.[0]).toContain('/parent/learning-overview?');
  expect(mocks.api.mock.lastCall?.[0]).toContain('q=%E5%AE%89+%26+%E5%8C%97');
  expect(() => getLearningOverview('Admin', { from: '2026-02-30', to: today })).toThrow();
  expect(() => getLearningOverview('Admin', { from: '2026-01-01', to: '2026-02-01' })).toThrow('31');
  expect(() => getLearningOverview('Admin', { from: today, to: today, page: 0 })).toThrow();
  expect(mocks.api).toHaveBeenCalledTimes(1);
});
it('renders server-wide totals without summing the page and separates missing time from zero', async () => {
  const page = await render();
  expect(page.text()).toContain('123 分钟');
  expect(page.text()).toContain('80%');
  expect(page.text()).toContain('暂无时间记录');
  expect(page.text()).toContain('暂无有效记录');
  expect(page.text()).not.toContain(sample().coverage);
  expect(page.getComponent(NDataTable).props('data')).toHaveLength(2);
  expect(mocks.api.mock.calls.every(([url]) => url.includes('/learning-overview'))).toBe(true);
  page.unmount();
});
it('searches, pages, and refreshes the applied filter instead of an unfinished edit', async () => {
  const page = await render();
  await page.get('input[aria-label="姓名或账号"]').setValue('小安');
  await page.get('form').trigger('submit');
  await flushPromises();
  expect(mocks.api.mock.lastCall?.[0]).toContain('q=%E5%B0%8F%E5%AE%89&page=1');
  page.getComponent(NPagination).vm.$emit('update:page', 2);
  await flushPromises();
  expect(mocks.api.mock.lastCall?.[0]).toContain('page=2');
  await page.get('input[aria-label="姓名或账号"]').setValue('未提交');
  await page.get('[data-testid="table-refresh"]').trigger('click');
  await flushPromises();
  expect(mocks.api.mock.lastCall?.[0]).toContain('q=%E5%B0%8F%E5%AE%89');
  page.unmount();
});
it('defaults parent home to the first bound child today and switches the selected daily report', async () => {
  auth.profile = { id: 'parent', role: 'Parent' };
  const page = await render(true);
  expect(mocks.api.mock.lastCall?.[0]).toContain(`/parent/learning-overview?from=${today}&to=${today}`);
  expect(page.get('[data-testid="child-daily"]').text()).toBe('小安');
  page.getComponent(NSelect).vm.$emit('update:value', 'b');
  await flushPromises();
  expect(page.get('[data-testid="child-daily"]').text()).toBe('小北');
  page.unmount();
});
it('clears data on errors, supports retry, and never displays a late response from the previous account', async () => {
  const page = await render();
  mocks.api.mockRejectedValueOnce(new Error('无权访问'));
  await page.get('[data-testid="table-refresh"]').trigger('click');
  await flushPromises();
  expect(page.text()).toContain('无权访问');
  expect(page.text()).not.toContain('小安');
  let resolve!: (value: ReturnType<typeof sample>) => void;
  mocks.api.mockImplementationOnce(
    () =>
      new Promise(done => {
        resolve = done;
      })
  );
  await page.get('[data-testid="retry-list"]').trigger('click');
  const signal = mocks.api.mock.lastCall?.[1].signal as AbortSignal;
  auth.profile = { id: 'other', role: 'Parent' };
  mocks.api.mockResolvedValue({ ...sample(), rows: [], total: 0 });
  auth.sessionRevision++;
  await flushPromises();
  expect(signal.aborted).toBe(true);
  resolve(sample());
  await flushPromises();
  expect(page.text()).not.toContain('小安');
  expect(page.text()).toContain('尚未添加孩子');
  page.unmount();
});
