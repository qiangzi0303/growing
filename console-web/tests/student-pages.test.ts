import { beforeEach, expect, it, vi } from 'vitest';
import { reactive } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createPinia, setActivePinia } from 'pinia';
import { NSelect, NDataTable } from 'naive-ui';
import { useRouteStore } from '@/store/modules/route';
import DailyLearning from '@/features/reports/components/daily-learning.vue';
import { beijingDay } from '@/features/reports/pomodoro-api';
import Home from '@/views/home/index.vue';
import StudentDetail from '@/views/students/[id].vue';
import Students from '@/views/students/index.vue';

const mocks = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn(), api: vi.fn() }));
const auth = reactive({
  profile: { id: 'parent', role: 'Parent', displayName: '家长', roleSelectionRequired: false },
  sessionRevision: 0
});
vi.mock('@/store/modules/auth', () => ({ useAuthStore: () => auth }));
vi.mock('@/router', () => ({ router: { currentRoute: { value: { meta: {}, matched: [] } } } }));
vi.mock('@/store/modules/tab', () => ({ useTabStore: () => ({ resetStore: vi.fn(), initHomeTab: vi.fn() }) }));
vi.mock('@/service/request', () => ({ api: mocks.api }));
vi.mock('@/hooks/common/echarts', async () => {
  const { shallowRef } = await import('vue');
  return { useEcharts: () => ({ domRef: shallowRef(null), updateOptions: vi.fn() }) };
});
vi.mock('@/features/students/api', async original => ({
  ...(await original<object>()),
  listStudents: mocks.list,
  getStudentDetail: mocks.detail
}));
const children = [
  { id: 'a', displayName: '小安' },
  { id: 'b', displayName: '小北' }
];
const today = beijingDay();
const overview = () => ({
  from: today,
  to: today,
  rows: children.map(child => ({
    ...child,
    minutes: null,
    firstGraded: 0,
    firstCorrect: 0,
    wrongQuestions: 0,
    completed: 0,
    rounds: 0,
    itemCount: 0,
    lastSyncedAt: null
  })),
  total: 2,
  page: 1,
  pageSize: 20,
  summary: {
    students: 2,
    activeStudents: 1,
    minutes: 18,
    firstGraded: 2,
    firstCorrect: 1,
    wrongQuestions: 1,
    completed: 0,
    rounds: 0
  },
  coverage: '三科学习事件'
});
const daily = (name = '数学') => ({
  from: today,
  to: today,
  subject: 'all',
  timezone: 'Asia/Shanghai',
  lastSyncedAt: null,
  coverage: '三科学习事件',
  warnings: [],
  timeNote: '',
  rows: [
    {
      key: 'row',
      day: today,
      subject: 'math',
      subjectName: name,
      courseMinutes: 18,
      itemCount: 0,
      firstGraded: 0,
      firstCorrect: 0,
      wrongQuestions: 0,
      completed: 0,
      rounds: [],
      activities: [],
      questions: []
    }
  ]
});
async function render(component: typeof Students | typeof Home | typeof StudentDetail, path = '/home') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/students/:id', component: { template: '<div />' } },
      { path: '/:pathMatch(.*)*', component: { template: '<div />' } }
    ]
  });
  await router.push(path);
  const wrapper = mount(component, { global: { plugins: [router] } });
  await flushPromises();
  return wrapper;
}
beforeEach(() => {
  mocks.list.mockReset();
  mocks.detail.mockReset();
  mocks.api.mockReset();
  setActivePinia(createPinia());
  auth.profile = { id: 'parent', role: 'Parent', displayName: '家长', roleSelectionRequired: false };
  auth.sessionRevision++;
  mocks.list.mockResolvedValue({ rows: children, total: 2, page: 1, pageSize: 2 });
  mocks.api.mockImplementation((path: string) =>
    Promise.resolve(path.includes('daily-learning') ? daily() : overview())
  );
});
it('uses parent menu labels and hides administrator-only pages', () => {
  const store = useRouteStore();
  expect(store.menus.map(menu => menu.label)).toContain('我的孩子');
  expect(store.menus.map(menu => menu.label)).toContain('孩子概况');
  expect(store.menus.map(menu => menu.key)).not.toContain('members');
  auth.profile.role = 'Admin';
  expect(store.menus.map(menu => menu.key)).toContain('members');
});
it('integrates the learning overview into the student list without membership requests', async () => {
  const page = await render(Students);
  try {
    expect(page.text()).toContain('我的孩子');
    expect(page.text()).toContain('小安');
    expect(page.text()).toContain('18 分钟');
    expect(mocks.list).not.toHaveBeenCalled();
  } finally {
    page.unmount();
  }
});
it('keeps account and reward totals available as a secondary dashboard disclosure', async () => {
  auth.profile.role = 'Admin';
  mocks.api.mockImplementation((path: string) =>
    Promise.resolve(
      path.includes('learning-overview')
        ? overview()
        : path.startsWith('/admin/trend')
          ? { days: 7, points: [] }
          : {
              members: 41,
              students: 25,
              parents: 15,
              admins: 1,
              syncedThisWeek: 9,
              confirmations: 4,
              gameMinutes: 30,
              cashCents: 1234
            }
    )
  );
  const page = await render(Home);
  try {
    expect(page.text()).toContain('18 分钟');
    expect(mocks.api.mock.calls.some(([path]) => path === '/admin/overview')).toBe(false);
    await page.get('.n-collapse-item__header-main').trigger('click');
    await flushPromises();
    expect(mocks.api).toHaveBeenCalledWith('/admin/overview', expect.anything());
    expect(page.text()).toContain('41');
    expect(page.text()).toContain('12.34');
    expect(page.text()).not.toContain('Soybean');
  } finally {
    page.unmount();
  }
});
it('switches the default child daily report immediately and ignores a late failure', async () => {
  const page = await render(Home);
  try {
    expect(page.text()).toContain('待确认奖励');
    expect(page.text()).toContain('数学');
    let reject!: (error: Error) => void;
    mocks.api.mockImplementationOnce(
      () =>
        new Promise((_resolve, fail) => {
          reject = fail;
        })
    );
    page.getComponent(NSelect).vm.$emit('update:value', 'b');
    await flushPromises();
    expect(page.getComponent(DailyLearning).getComponent(NDataTable).props('data')).toHaveLength(0);
    page.getComponent(NSelect).vm.$emit('update:value', 'a');
    await flushPromises();
    reject(new Error('迟到失败'));
    await flushPromises();
    expect(page.text()).toContain('数学');
    expect(page.text()).not.toContain('迟到失败');
  } finally {
    page.unmount();
  }
});
it('does not silently select another child on an unbound direct detail URL', async () => {
  const page = await render(StudentDetail, '/students/unbound');
  try {
    expect(page.text()).toContain('未绑定');
    expect(mocks.detail).not.toHaveBeenCalled();
  } finally {
    page.unmount();
  }
});
