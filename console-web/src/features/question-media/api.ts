import { api } from '@/service/request';

export type MediaMode = 'video' | 'interactive-2d' | 'interactive-3d';
export interface MediaIdentity {
  questionId: string;
  unitId: string;
  studentId: string | null;
  contentHash: string;
  revision: number | null;
  figureVersion: number | null;
  topic: string;
  bankRevision: string;
  sourceKey: string;
  slotId: string;
}
export interface MediaDraft {
  identity: MediaIdentity;
  mode: MediaMode;
  title: string;
  reason: string;
  mime: 'text/html' | 'video/mp4';
  sha256: string;
  sizeBytes: number;
}
export interface QuestionMedia extends MediaDraft {
  id: string;
  status: 'draft' | 'uploaded' | 'ready' | 'disabled';
  createdAt: string;
  updatedAt: string;
}
export const modeLabel: Record<MediaMode, string> = {
  video: '视频讲解',
  'interactive-2d': '二维交互',
  'interactive-3d': '三维交互'
};
export const statusLabel: Record<QuestionMedia['status'], string> = {
  draft: '待上传',
  uploaded: '待发布',
  ready: '已发布',
  disabled: '已停用'
};

export function listMedia(signal?: AbortSignal) {
  return api<{ items: QuestionMedia[] }>('/admin/question-media', { signal });
}
export function saveMedia(draft: MediaDraft, signal?: AbortSignal) {
  return api<QuestionMedia>('/admin/question-media', { method: 'POST', body: JSON.stringify(draft), signal });
}
export function uploadMedia(row: QuestionMedia, file: Blob, signal?: AbortSignal) {
  return api<QuestionMedia>(`/admin/question-media/${encodeURIComponent(row.id)}/file`, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': row.mime },
    timeout: 120000,
    signal
  });
}
export function setMediaStatus(row: QuestionMedia, action: 'publish' | 'disable', signal?: AbortSignal) {
  return api<QuestionMedia>(`/admin/question-media/${encodeURIComponent(row.id)}/${action}`, {
    method: 'POST',
    signal
  });
}
export function readMedia(row: QuestionMedia, signal?: AbortSignal) {
  return api<Blob>(`/admin/question-media/${encodeURIComponent(row.id)}/file`, {
    responseType: 'blob',
    timeout: 120000,
    signal
  });
}

export function parseManifest(text: string): Omit<MediaDraft, 'sha256' | 'sizeBytes' | 'mime'> & {
  sha256?: string;
  sizeBytes?: number;
  mime?: MediaDraft['mime'];
} {
  let value: any;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('清单不是有效的 JSON 文件。');
  }
  const identity = value?.identity;
  if (
    !identity ||
    typeof identity !== 'object' ||
    typeof identity.questionId !== 'string' ||
    !identity.questionId ||
    typeof identity.unitId !== 'string' ||
    !identity.unitId.startsWith('math-') ||
    typeof identity.contentHash !== 'string' ||
    !/^[a-f0-9]{64}$/.test(identity.contentHash) ||
    !Object.hasOwn(modeLabel, value.mode)
  )
    throw new Error('清单缺少有效的数学题目身份、内容指纹或讲解类型。');
  if (value.assets && (!Array.isArray(value.assets) || value.assets.length !== 1))
    throw new Error('请选择只有一个自包含 HTML 或 MP4 成品的清单。');
  const artifact = value.assets?.[0] || value;
  return {
    identity,
    mode: value.mode,
    title: String(value.title || identity.questionId),
    reason: String(value.reason || ''),
    mime: artifact.mime,
    sha256: artifact.sha256,
    sizeBytes: artifact.sizeBytes
  };
}

export async function prepareMedia(text: string, file: File): Promise<MediaDraft> {
  const manifest = parseManifest(text),
    extension = file.name.toLowerCase().split('.').at(-1);
  const mime = extension === 'mp4' ? 'video/mp4' : extension === 'html' || extension === 'htm' ? 'text/html' : null;
  if (!mime || (mime === 'video/mp4' && manifest.mode !== 'video'))
    throw new Error('视频支持 MP4 或自包含 HTML，二维和三维交互仅支持 HTML。');
  if (!file.size || file.size > (mime === 'video/mp4' ? 100 : 25) * 1024 * 1024)
    throw new Error('HTML 须小于等于 25 MB，MP4 须小于等于 100 MB，且文件不能为空。');
  if (manifest.mime && manifest.mime !== mime) throw new Error('所选成品格式与清单不符。');
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  const sha256 = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  if (
    (manifest.sha256 && manifest.sha256 !== sha256) ||
    (manifest.sizeBytes !== undefined && manifest.sizeBytes !== file.size)
  )
    throw new Error('所选成品与清单的文件校验信息不一致，请选择对应版本。');
  return {
    identity: manifest.identity,
    mode: manifest.mode,
    title: manifest.title,
    reason: manifest.reason,
    mime,
    sha256,
    sizeBytes: file.size
  };
}

export function isolatedHtml(html: string): string {
  return `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' blob: data:; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data: blob:; media-src data: blob:; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'">${html}`;
}
