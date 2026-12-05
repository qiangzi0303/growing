import { File as NativeFile } from 'node:buffer';
import { webcrypto } from 'node:crypto';
import { beforeEach, expect, it, vi } from 'vitest';
import { defineComponent, h, reactive } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { parseManifest, prepareMedia, readMedia, uploadMedia } from '@/features/question-media/api';
import { canVisit } from '@/features/session/policy';
import { createConsoleRoutes } from '@/router/routes';
import MediaPage from '@/views/question-media/index.vue';

const api = vi.hoisted(() => vi.fn());
const auth = reactive({ profile: { id: 'admin', role: 'Admin' }, sessionRevision: 0 });
vi.mock('@/service/request', () => ({ api }));
vi.mock('@/store/modules/auth', () => ({ useAuthStore: () => auth }));
const identity = {
  questionId: 'q1',
  unitId: 'math-8a-04',
  studentId: null,
  contentHash: 'a'.repeat(64),
  revision: null,
  figureVersion: null,
  topic: 'coordinate',
  bankRevision: '',
  sourceKey: '',
  slotId: 'q1'
};
const row = () => ({
  id: 'media-1',
  identity,
  mode: 'interactive-2d' as const,
  title: '面积探索',
  reason: '观察面积变化',
  mime: 'text/html' as const,
  sha256: 'b'.repeat(64),
  sizeBytes: 1234,
  status: 'uploaded' as const,
  createdAt: '',
  updatedAt: ''
});
const manifest = () => JSON.stringify({ identity, mode: 'interactive-2d', title: '面积探索', reason: '观察面积变化' });
const modal = defineComponent({
  props: { show: Boolean, title: String },
  emits: ['update:show'],
  setup(props, { slots, emit }) {
    return () =>
      props.show
        ? h('section', { role: 'dialog' }, [
            h('button', { 'data-action': 'close-preview', onClick: () => emit('update:show', false) }, '关闭'),
            slots.default?.()
          ])
        : null;
  }
});
const pageFor = () => mount(MediaPage, { global: { stubs: { NModal: modal, Modal: modal } } });
const file = (body = '<html>test</html>', name = 'index.html') => new NativeFile([body], name) as unknown as File;
async function select(page: ReturnType<typeof pageFor>, label: string, value: File) {
  const input = page.get(`input[aria-label="${label}"]`);
  Object.defineProperty(input.element, 'files', { configurable: true, value: [value] });
  await input.trigger('change');
  await flushPromises();
}
beforeEach(() => {
  api.mockReset();
  auth.profile = { id: 'admin', role: 'Admin' };
  auth.sessionRevision = 0;
  vi.stubGlobal('crypto', webcrypto);
});

it('registers an admin-only route and uses binary media requests', async () => {
  expect(canVisit({ role: 'Admin' }, '/question-media')).toBe(true);
  expect(canVisit({ role: 'Parent', roleSelectionRequired: false }, '/question-media')).toBe(false);
  expect(
    createConsoleRoutes()
      .flatMap(route => route.children ?? [])
      .some(route => route.path === '/question-media')
  ).toBe(true);
  const artifact = file();
  await uploadMedia(row(), artifact);
  expect(api.mock.lastCall![1].body).toBe(artifact);
  expect(api.mock.lastCall![1].headers['Content-Type']).toBe('text/html');
  await readMedia(row());
  expect(api.mock.lastCall![1].responseType).toBe('blob');
});
it('computes file SHA256 and rejects mismatched or unsupported imports', async () => {
  const prepared = await prepareMedia(manifest(), file());
  expect(prepared.sizeBytes).toBe(file().size);
  expect(prepared.sha256).toMatch(/^[a-f0-9]{64}$/);
  await expect(
    prepareMedia(JSON.stringify({ ...JSON.parse(manifest()), sha256: 'f'.repeat(64) }), file())
  ).rejects.toThrow('不一致');
  await expect(prepareMedia(manifest(), file('video', 'video.mp4'))).rejects.toThrow('仅支持 HTML');
  expect(() => parseManifest('{')).toThrow('JSON');
  expect(() => parseManifest(JSON.stringify({ ...JSON.parse(manifest()), assets: [{}, {}] }))).toThrow('一个');
});
it('loads only metadata and displays statuses without fetching content', async () => {
  api.mockResolvedValueOnce({ items: [row()] });
  const page = pageFor();
  await flushPromises();
  try {
    expect(page.text()).toContain('待发布');
    expect(page.text()).toContain('二维交互');
    expect(api).toHaveBeenCalledTimes(1);
    expect(page.find('iframe').exists()).toBe(false);
  } finally {
    page.unmount();
  }
});
it('imports and uploads a file before explicit publication, retaining inputs on failure', async () => {
  api
    .mockResolvedValueOnce({ items: [] })
    .mockResolvedValueOnce({ ...row(), status: 'draft' })
    .mockRejectedValueOnce(new Error('上传失败'));
  const page = pageFor();
  await flushPromises();
  try {
    await select(page, '选择题目清单', file(manifest(), 'manifest.json'));
    await select(page, '选择讲解文件', file());
    await page.get('[data-action="save"]').trigger('click');
    await flushPromises();
    expect(page.text()).toContain('上传失败');
    expect(page.text()).toContain('manifest.json');
    expect(page.text()).toContain('待上传');
    expect(api.mock.calls.some(call => call[0].endsWith('/publish'))).toBe(false);
    api.mockResolvedValueOnce({ ...row(), status: 'draft' }).mockResolvedValueOnce(row());
    await page.get('[data-action="save"]').trigger('click');
    await flushPromises();
    expect(page.text()).toContain('成品已保存');
    api.mockResolvedValueOnce({ ...row(), status: 'ready' });
    await page.get('[data-action="publish"]').trigger('click');
    await flushPromises();
    expect(page.text()).toContain('已发布');
    expect(api.mock.lastCall![0]).toBe('/admin/question-media/media-1/publish');
  } finally {
    page.unmount();
  }
});
it('previews HTML only inside a script-enabled opaque sandbox and closes it', async () => {
  api
    .mockResolvedValueOnce({ items: [row()] })
    .mockResolvedValueOnce({ text: async () => '<script>window.parent.test=1</script><p>demo</p>' });
  const page = pageFor();
  await flushPromises();
  try {
    await page.get('[data-action="preview"]').trigger('click');
    await flushPromises();
    const frame = page.get('iframe');
    expect(frame.attributes('sandbox')).toBe('allow-scripts');
    expect(frame.attributes('srcdoc')).toContain("connect-src 'none'");
    expect(page.find('script').exists()).toBe(false);
    await page.get('[data-action="close-preview"]').trigger('click');
    expect(page.find('iframe').exists()).toBe(false);
  } finally {
    page.unmount();
  }
});
it('discards late account responses and aborts pending preview when the session changes', async () => {
  let resolve!: (value: unknown) => void;
  api.mockResolvedValueOnce({ items: [row()] }).mockImplementationOnce(
    () =>
      new Promise(done => {
        resolve = done;
      })
  );
  const page = pageFor();
  await flushPromises();
  try {
    await page.get('[data-action="preview"]').trigger('click');
    const signal = api.mock.lastCall![1].signal;
    auth.sessionRevision++;
    resolve({ text: async () => 'old-user' });
    await flushPromises();
    expect(signal.aborted).toBe(true);
    expect(page.find('iframe').exists()).toBe(false);
    expect(page.text()).not.toContain('面积探索');
  } finally {
    page.unmount();
  }
});
