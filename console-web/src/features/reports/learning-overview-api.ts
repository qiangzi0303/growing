import { api } from '@/service/request';
import type { ConsoleRole, StudentIdentity } from '@/features/students/api';
import { beijingDay } from './pomodoro-api';

export interface LearningOverviewRow extends StudentIdentity {
  minutes: number | null;
  firstGraded: number;
  firstCorrect: number;
  wrongQuestions: number;
  completed: number;
  rounds: number;
  itemCount: number;
  lastSyncedAt: string | null;
}
export interface LearningOverview {
  from: string;
  to: string;
  page: number;
  pageSize: number;
  total: number;
  rows: LearningOverviewRow[];
  summary: Pick<
    LearningOverviewRow,
    'minutes' | 'firstGraded' | 'firstCorrect' | 'wrongQuestions' | 'completed' | 'rounds'
  > & { students: number; activeStudents: number };
  coverage: string;
}
export interface LearningOverviewFilter {
  from: string;
  to: string;
  q?: string;
  page?: number;
}

export function validateOverviewFilter(filter: LearningOverviewFilter): void {
  const valid = (day: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day &&
    day >= '2000-01-01' &&
    day <= beijingDay();
  if (!valid(filter.from) || !valid(filter.to) || filter.from > filter.to)
    throw new Error('请选择有效日期，不能晚于北京时间今天。');
  if (Date.parse(filter.to) - Date.parse(filter.from) > 30 * 86400000) throw new Error('一次最多查看 31 天。');
  if (filter.page !== undefined && (!Number.isSafeInteger(filter.page) || filter.page < 1))
    throw new Error('页码无效。');
}

export function getLearningOverview(
  role: ConsoleRole,
  filter: LearningOverviewFilter,
  signal?: AbortSignal
): Promise<LearningOverview> {
  validateOverviewFilter(filter);
  const params = new URLSearchParams({
    from: filter.from,
    to: filter.to,
    q: filter.q ?? '',
    page: String(filter.page ?? 1),
    pageSize: '20'
  });
  return api<LearningOverview>(`/${role === 'Admin' ? 'admin' : 'parent'}/learning-overview?${params}`, { signal });
}
