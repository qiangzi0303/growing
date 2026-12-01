import { beforeEach, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { reactive } from 'vue';
import { NSwitch } from 'naive-ui';
import { loadDailyQuotes, saveDailyQuotes } from '@/features/daily-quotes/api';
import QuotesPage from '@/views/daily-quotes/index.vue';
import { businessPages, canVisit } from '@/features/session/policy';
import { createConsoleRoutes } from '@/router/routes';

const api = vi.hoisted(() => vi.fn());
const auth = reactive({ profile: { id: 'admin', role: 'Admin' }, sessionRevision: 0 });
vi.mock('@/service/request', () => ({ api }));
vi.mock('@/store/modules/auth', () => ({ useAuthStore: () => auth }));
const config = () => ({ revision: 7, quotes: [{ id: 'one', text: '第一段\n保留换行。', enabled: true }, { id: 'two', text: '第二条内容。', enabled: false }] });
beforeEach(() => { api.mockReset(); auth.profile = { id: 'admin', role: 'Admin' }; auth.sessionRevision = 0; vi.restoreAllMocks(); });

it('uses the versioned admin API and only registers an administrator route', async () => {
  await loadDailyQuotes(); expect(api).toHaveBeenLastCalledWith('/admin/daily-quotes', { signal: undefined });
  await saveDailyQuotes(config());
  expect(api.mock.lastCall![0]).toBe('/admin/daily-quotes');
  expect(api.mock.lastCall![1].method).toBe('PUT');
  expect(JSON.parse(api.mock.lastCall![1].body)).toEqual(config());
  expect(businessPages.find(page => page.name === 'daily-quotes')?.adminOnly).toBe(true);
  expect(createConsoleRoutes().flatMap(route => route.children ?? []).some(route => route.path === '/daily-quotes' && route.meta?.adminOnly)).toBe(true);
  expect(canVisit({ role: 'Admin' }, '/daily-quotes')).toBe(true);
  for (const role of ['Student', 'Parent']) expect(canVisit({ role, roleSelectionRequired: false }, '/daily-quotes')).toBe(false);
});

it('edits, reorders, enables and saves content with stable IDs and revision', async () => {
  api.mockResolvedValueOnce(config()).mockImplementationOnce((_path, options) => Promise.resolve({ ...JSON.parse(options.body), revision: 8 }));
  const page = mount(QuotesPage); await flushPromises();
  try {
    await page.get('[data-quote-id="one"] textarea').setValue('新的正文\n第二段。');
    page.findAllComponents(NSwitch)[1].vm.$emit('update:value', true); await flushPromises();
    await page.get('[data-quote-id="two"] [data-action="up"]').trigger('click');
    await page.get('[data-action="save"]').trigger('click'); await flushPromises();
    expect(JSON.parse(api.mock.lastCall![1].body)).toEqual({ revision: 7, quotes: [{ id: 'two', text: '第二条内容。', enabled: true }, { id: 'one', text: '新的正文\n第二段。', enabled: true }] });
    expect(page.text()).toContain('已保存'); expect(page.get('[data-action="save"]').attributes('disabled')).toBeDefined();
  } finally { page.unmount(); }
});

it('adds and removes rows locally, rejects blank content and allows saving an empty configuration', async () => {
  api.mockResolvedValueOnce({ revision: 2, quotes: [] }).mockImplementation((_path, options) => Promise.resolve({ ...JSON.parse(options.body), revision: 3 }));
  const page = mount(QuotesPage); await flushPromises();
  try {
    await page.get('[data-action="add"]').trigger('click');
    const id = page.get('[data-quote-id]').attributes('data-quote-id'); expect(id).toMatch(/^[a-f0-9-]{36}$/);
    await page.get('[data-action="save"]').trigger('click'); await flushPromises();
    expect(api).toHaveBeenCalledTimes(1); expect(page.text()).toContain('1—8000');
    await page.get('textarea').setValue('新内容'); await page.get('[data-action="save"]').trigger('click'); await flushPromises();
    expect(JSON.parse(api.mock.lastCall![1].body).quotes[0].id).toBe(id);
    await page.get('[data-action="remove"]').trigger('click'); await page.get('[data-action="save"]').trigger('click'); await flushPromises();
    expect(JSON.parse(api.mock.lastCall![1].body)).toEqual({ revision: 3, quotes: [] });
  } finally { page.unmount(); }
});

it('keeps edited content on a conflict and confirms before discarding it to reload', async () => {
  api.mockResolvedValueOnce(config()).mockRejectedValueOnce(new Error('配置已被其他管理员更新，请重新加载。'));
  const page = mount(QuotesPage); await flushPromises();
  try {
    await page.get('textarea').setValue('不能丢失的修改'); await page.get('[data-action="save"]').trigger('click'); await flushPromises();
    expect(page.text()).toContain('其他管理员'); expect((page.get('textarea').element as HTMLTextAreaElement).value).toBe('不能丢失的修改');
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await page.get('[data-action="reload"]').trigger('click'); await flushPromises(); expect(api).toHaveBeenCalledTimes(2);
    confirm.mockReturnValue(true); api.mockResolvedValueOnce({ ...config(), revision: 9 });
    await page.get('[data-action="reload"]').trigger('click'); await flushPromises();
    expect((page.get('textarea').element as HTMLTextAreaElement).value).toBe(config().quotes[0].text);
  } finally { page.unmount(); }
});

it('never saves an empty replacement when initial loading fails and prevents more than 60 entries', async () => {
  api.mockRejectedValueOnce(new Error('网络错误'));
  const page = mount(QuotesPage); await flushPromises();
  try {
    expect(page.get('[data-action="save"]').attributes('disabled')).toBeDefined();
    expect(page.get('[data-action="add"]').attributes('disabled')).toBeDefined();
    api.mockResolvedValueOnce({ revision: 1, quotes: Array.from({ length: 60 }, (_, i) => ({ id: 'quote-' + i, text: '内容', enabled: true })) });
    await page.get('[data-action="reload"]').trigger('click'); await flushPromises();
    expect(page.findAll('[data-quote-id]')).toHaveLength(60); expect(page.get('[data-action="add"]').attributes('disabled')).toBeDefined();
  } finally { page.unmount(); }
});

it('denies parent requests and ignores late responses after an account switch', async () => {
  auth.profile = { id: 'parent', role: 'Parent' };
  const denied = mount(QuotesPage); await flushPromises(); expect(api).not.toHaveBeenCalled(); denied.unmount();
  auth.profile = { id: 'admin', role: 'Admin' };
  let resolve!: (value: unknown) => void;
  api.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  const page = mount(QuotesPage); await flushPromises();
  try {
    const signal = api.mock.lastCall![1].signal as AbortSignal;
    auth.profile = { id: 'parent', role: 'Parent' }; resolve(config()); await flushPromises();
    expect(signal.aborted).toBe(true); expect(page.find('textarea').exists()).toBe(false); expect(page.text()).not.toContain('第一段');
  } finally { page.unmount(); }
});

it('clears a pending save and all drafts on session revision changes', async () => {
  let resolve!: (value: unknown) => void;
  api.mockResolvedValueOnce(config()).mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  const page = mount(QuotesPage); await flushPromises();
  try {
    await page.get('textarea').setValue('原账号草稿'); await page.get('[data-action="save"]').trigger('click');
    const signal = api.mock.lastCall![1].signal as AbortSignal;
    auth.sessionRevision++; resolve({ ...config(), revision: 8 }); await flushPromises();
    expect(signal.aborted).toBe(true); expect(page.find('textarea').exists()).toBe(false); expect(page.text()).not.toContain('已保存');
  } finally { page.unmount(); }
});
