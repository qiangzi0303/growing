import { beforeEach, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, reactive } from 'vue';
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
const documentFor = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text, marks: [{ type: 'bold' }] }] }] });
const editor = defineComponent({
  props: { text: String, content: Object, disabled: Boolean }, emits: ['change'],
  setup(props, { emit }) {
    return () => h('textarea', {
      'aria-label': '测试正文编辑器', value: props.text, disabled: props.disabled,
      onInput: (event: Event) => {
        const text = (event.target as HTMLTextAreaElement).value;
        emit('change', { text, content: documentFor(text) });
      }
    });
  }
});
const modal = defineComponent({
  props: { show: Boolean, title: String },
  setup(props, { slots }) {
    return () => props.show ? h('section', { role: 'dialog' }, [h('h2', props.title), slots.default?.(), slots.footer?.()]) : null;
  }
});
function pageFor() { return mount(QuotesPage, { global: { stubs: { QuoteEditor: editor, NModal: modal, Modal: modal } } }); }
function saveSuccess(_path: string, options: { body: string }) {
  const body = JSON.parse(options.body);
  return Promise.resolve({ ...body, revision: body.revision + 1 });
}
beforeEach(() => { api.mockReset(); auth.profile = { id: 'admin', role: 'Admin' }; auth.sessionRevision = 0; vi.restoreAllMocks(); });

it('uses the versioned admin API and only registers an administrator route', async () => {
  await loadDailyQuotes(); expect(api).toHaveBeenLastCalledWith('/admin/daily-quotes', { signal: undefined });
  await saveDailyQuotes(config());
  expect(api.mock.lastCall![0]).toBe('/admin/daily-quotes'); expect(api.mock.lastCall![1].method).toBe('PUT'); expect(JSON.parse(api.mock.lastCall![1].body)).toEqual(config());
  expect(businessPages.find(page => page.name === 'daily-quotes')?.adminOnly).toBe(true);
  expect(createConsoleRoutes().flatMap(route => route.children ?? []).some(route => route.path === '/daily-quotes' && route.meta?.adminOnly)).toBe(true);
  expect(canVisit({ role: 'Admin' }, '/daily-quotes')).toBe(true);
  for (const role of ['Student', 'Parent']) expect(canVisit({ role, roleSelectionRequired: false }, '/daily-quotes')).toBe(false);
});

it('lists rows in a table and saves rich text from a modal with the same ID and revision', async () => {
  api.mockResolvedValueOnce(config()).mockImplementationOnce(saveSuccess);
  const page = pageFor(); await flushPromises();
  try {
    expect(page.find('table').exists()).toBe(true); expect(page.find('textarea').exists()).toBe(false);
    await page.get('[data-quote-id="one"] [data-action="edit"]').trigger('click');
    expect(page.get('[role="dialog"]').text()).toContain('编辑每日一句');
    expect((page.get('textarea').element as HTMLTextAreaElement).value).toBe(config().quotes[0].text);
    await page.get('textarea').setValue('新的正文'); expect(page.get('[data-quote-id="one"]').text()).toContain('第一段');
    await page.get('[data-action="save-editor"]').trigger('click'); await flushPromises();
    expect(JSON.parse(api.mock.lastCall![1].body)).toEqual({ revision: 7, quotes: [{ id: 'one', text: '新的正文', content: documentFor('新的正文'), enabled: true }, config().quotes[1]] });
    expect(page.find('[role="dialog"]').exists()).toBe(false); expect(page.get('[data-quote-id="one"]').text()).toContain('新的正文');
    expect(page.text()).toContain('富文本'); expect(page.text()).toContain('已保存');
  } finally { page.unmount(); }
});

it('cancels unchanged edits directly and confirms before discarding changed drafts', async () => {
  api.mockResolvedValueOnce(config());
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  const page = pageFor(); await flushPromises();
  const cancel = () => page.get('[role="dialog"]').findAll('button').find(button => button.text() === '取消')!;
  try {
    await page.get('[data-action="edit"]').trigger('click'); await cancel().trigger('click');
    expect(confirm).not.toHaveBeenCalled(); expect(page.find('[role="dialog"]').exists()).toBe(false);
    await page.get('[data-action="edit"]').trigger('click'); await page.get('textarea').setValue('临时草稿'); await cancel().trigger('click');
    expect(confirm).toHaveBeenCalledOnce(); expect(page.find('[role="dialog"]').exists()).toBe(true);
    confirm.mockReturnValue(true); await cancel().trigger('click');
    expect(page.find('[role="dialog"]').exists()).toBe(false); expect(page.get('[data-quote-id="one"]').text()).toContain('第一段'); expect(api).toHaveBeenCalledTimes(1);
  } finally { page.unmount(); }
});

it.each(['网络错误，稍后重试。', '每日一句已被其他管理员更新，请重新加载后再保存。'])('retains drafts and stored rows after save failure: %s', async reason => {
  api.mockResolvedValueOnce(config()).mockRejectedValueOnce(new Error(reason));
  const page = pageFor(); await flushPromises();
  try {
    await page.get('[data-action="edit"]').trigger('click'); await page.get('textarea').setValue('不能丢失的修改');
    await page.get('[data-action="save-editor"]').trigger('click'); await flushPromises();
    expect(page.get('[role="dialog"]').text()).toContain(reason);
    expect((page.get('textarea').element as HTMLTextAreaElement).value).toBe('不能丢失的修改');
    expect(page.get('[data-quote-id="one"]').text()).toContain('第一段'); expect(page.get('[data-action="save-editor"]').attributes('disabled')).toBeUndefined();
    if (!reason.includes('其他管理员')) {
      api.mockImplementationOnce(saveSuccess); await page.get('[data-action="save-editor"]').trigger('click'); await flushPromises();
      expect(page.find('[role="dialog"]').exists()).toBe(false); expect(page.get('[data-quote-id="one"]').text()).toContain('不能丢失');
    }
  } finally { page.unmount(); }
});

it('persists enable and reorder actions immediately using the latest revision', async () => {
  api.mockResolvedValueOnce(config()).mockImplementation(saveSuccess);
  const page = pageFor(); await flushPromises();
  try {
    page.findAllComponents(NSwitch)[1].vm.$emit('update:value', true); await flushPromises();
    expect(JSON.parse(api.mock.lastCall![1].body)).toEqual({ revision: 7, quotes: [config().quotes[0], { ...config().quotes[1], enabled: true }] });
    await page.get('[data-quote-id="two"] [data-action="up"]').trigger('click'); await flushPromises();
    expect(JSON.parse(api.mock.lastCall![1].body)).toEqual({ revision: 8, quotes: [{ ...config().quotes[1], enabled: true }, config().quotes[0]] });
    expect(page.findAll('[data-quote-id]').map(row => row.attributes('data-quote-id'))).toEqual(['two', 'one']);
    expect(page.get('[data-quote-id="two"] [data-action="up"]').attributes('disabled')).toBeDefined();
    expect(page.get('[data-quote-id="one"] [data-action="down"]').attributes('disabled')).toBeDefined();
  } finally { page.unmount(); }
});

it('keeps the previous enabled state when its immediate save fails', async () => {
  api.mockResolvedValueOnce(config()).mockRejectedValueOnce(new Error('保存失败'));
  const page = pageFor(); await flushPromises();
  try {
    page.findAllComponents(NSwitch)[1].vm.$emit('update:value', true); await flushPromises();
    expect(page.findAllComponents(NSwitch)[1].props('value')).toBe(false); expect(page.text()).toContain('保存失败');
  } finally { page.unmount(); }
});

it('requires deletion confirmation and can persist an empty configuration', async () => {
  api.mockResolvedValueOnce({ revision: 7, quotes: [config().quotes[0]] }).mockImplementationOnce(saveSuccess);
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  const page = pageFor(); await flushPromises();
  try {
    await page.get('[data-action="remove"]').trigger('click'); expect(api).toHaveBeenCalledTimes(1); expect(page.findAll('[data-quote-id]')).toHaveLength(1);
    confirm.mockReturnValue(true); await page.get('[data-action="remove"]').trigger('click'); await flushPromises();
    expect(JSON.parse(api.mock.lastCall![1].body)).toEqual({ revision: 7, quotes: [] });
    expect(page.findAll('[data-quote-id]')).toHaveLength(0); expect(page.text()).toContain('暂无内容');
  } finally { page.unmount(); }
});

it('adds through a modal, rejects blank or long text and inserts a stable ID after saving', async () => {
  api.mockResolvedValueOnce({ revision: 2, quotes: [] }).mockImplementationOnce(saveSuccess);
  const page = pageFor(); await flushPromises();
  try {
    await page.get('[data-action="add"]').trigger('click'); expect(page.get('[role="dialog"]').text()).toContain('新增每日一句'); expect(page.findAll('[data-quote-id]')).toHaveLength(0);
    await page.get('[data-action="save-editor"]').trigger('click'); expect(page.get('[role="dialog"]').text()).toContain('1—8000'); expect(api).toHaveBeenCalledTimes(1);
    await page.get('textarea').setValue('x'.repeat(8001)); await page.get('[data-action="save-editor"]').trigger('click'); expect(api).toHaveBeenCalledTimes(1);
    await page.get('textarea').setValue('新内容'); await page.get('[data-action="save-editor"]').trigger('click'); await flushPromises();
    const saved = JSON.parse(api.mock.lastCall![1].body);
    expect(saved.revision).toBe(2); expect(saved.quotes[0].id).toMatch(/^[a-f0-9-]{36}$/);
    expect(page.get('[data-quote-id]').attributes('data-quote-id')).toBe(saved.quotes[0].id); expect(page.find('[role="dialog"]').exists()).toBe(false);
  } finally { page.unmount(); }
});

it('disables adding after initial load failure and at the sixty-entry limit', async () => {
  api.mockRejectedValueOnce(new Error('网络错误'));
  const page = pageFor(); await flushPromises();
  try {
    expect(page.get('[data-action="add"]').attributes('disabled')).toBeDefined(); expect(page.find('[data-action="save-editor"]').exists()).toBe(false);
    api.mockResolvedValueOnce({ revision: 1, quotes: Array.from({ length: 60 }, (_, i) => ({ id: 'quote-' + i, text: '内容', enabled: true })) });
    await page.get('[data-action="reload"]').trigger('click'); await flushPromises();
    expect(page.findAll('[data-quote-id]')).toHaveLength(60); expect(page.get('[data-action="add"]').attributes('disabled')).toBeDefined();
  } finally { page.unmount(); }
});

it('denies parent requests and ignores a late load after an account switch', async () => {
  auth.profile = { id: 'parent', role: 'Parent' };
  const denied = pageFor(); await flushPromises(); expect(api).not.toHaveBeenCalled(); denied.unmount();
  auth.profile = { id: 'admin', role: 'Admin' };
  let resolve!: (value: unknown) => void;
  api.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  const page = pageFor(); await flushPromises();
  try {
    const signal = api.mock.lastCall![1].signal as AbortSignal;
    auth.profile = { id: 'parent', role: 'Parent' }; resolve(config()); await flushPromises();
    expect(signal.aborted).toBe(true); expect(page.find('table').exists()).toBe(false); expect(page.text()).not.toContain('第一段');
  } finally { page.unmount(); }
});

it('clears pending saves and drafts on session revision changes and ignores the late result', async () => {
  let resolve!: (value: unknown) => void;
  api.mockResolvedValueOnce(config()).mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  const page = pageFor(); await flushPromises();
  try {
    await page.get('[data-action="edit"]').trigger('click'); await page.get('textarea').setValue('原账号草稿'); await page.get('[data-action="save-editor"]').trigger('click');
    const signal = api.mock.lastCall![1].signal as AbortSignal; expect(page.get('[data-action="save-editor"]').attributes('disabled')).toBeDefined();
    auth.sessionRevision++; resolve({ ...config(), revision: 8 }); await flushPromises();
    expect(signal.aborted).toBe(true); expect(page.find('[role="dialog"]').exists()).toBe(false); expect(page.text()).not.toContain('已保存'); expect(page.findAll('[data-quote-id]')).toHaveLength(0);
  } finally { page.unmount(); }
});
