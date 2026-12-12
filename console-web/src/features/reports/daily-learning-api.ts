import { api } from '@/service/request';
import type { ConsoleRole } from '@/features/students/api';
import type { DailyPracticeSummary } from './daily-practice-api';
import { beijingDay } from './pomodoro-api';
import type { PomodoroRecord, PomodoroSubject } from './pomodoro-api';

export interface DailyQuestion {
  id: string;
  questionId: string;
  at: string;
  title: string;
  unitId: string;
  verdict: string;
  studentAnswer: string;
  feedback: string;
  first: boolean;
  source?: string;
  expectedAnswer?: string;
  assisted?: boolean;
  questionRevision?: string;
}
export interface DailyActivity {
  id: string;
  title: string;
  source: string;
  contentId: string;
  minutes: number;
  firstAt: string;
  lastAt: string;
}
export interface DailyLearningRow {
  key: string;
  day: string;
  subject: string;
  subjectName: string;
  courseMinutes: number | null;
  itemCount: number;
  firstGraded: number;
  firstCorrect: number;
  wrongQuestions: number;
  completed: number;
  rounds: PomodoroRecord[];
  questions: DailyQuestion[];
  activities?: DailyActivity[];
  correctedQuestions?: number;
  dailyPractices?: DailyPracticeSummary[];
}
export interface DailyLearningReport {
  from: string;
  to: string;
  subject: PomodoroSubject;
  timezone: string;
  lastSyncedAt: string | null;
  rows: DailyLearningRow[];
  coverage: string;
  timeNote: string;
  warnings: string[];
}
export interface DailyLearningFilter {
  from: string;
  to: string;
  subject: PomodoroSubject;
}
export function dayOffset(day: string, offset: number) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + offset * 86400000).toISOString().slice(0, 10);
}
export function validateDailyFilter(filter: DailyLearningFilter) {
  const valid = (day: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day &&
    day >= '2000-01-01' &&
    day <= beijingDay();
  if (!valid(filter.from) || !valid(filter.to) || filter.from > filter.to)
    throw new Error('请选择有效日期，不能晚于北京时间今天。');
  if (Date.parse(filter.to) - Date.parse(filter.from) > 6 * 86400000)
    throw new Error('一次最多查看 7 天，请缩短日期范围。');
  if (!['all', 'math', 'english', 'physics'].includes(filter.subject)) throw new Error('请选择有效科目。');
}
export function getDailyLearning(
  role: ConsoleRole,
  student: string,
  filter: DailyLearningFilter,
  signal?: AbortSignal
) {
  validateDailyFilter(filter);
  return api<DailyLearningReport>(
    `/${role === 'Admin' ? 'admin/students' : 'parent/children'}/${encodeURIComponent(student)}/daily-learning?${new URLSearchParams({ ...filter })}`,
    { signal }
  );
}
export function firstAccuracy(correct: number, graded: number) {
  return graded ? `${Math.round((correct / graded) * 100)}%` : '暂无有效记录';
}
