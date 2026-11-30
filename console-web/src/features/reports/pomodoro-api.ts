import { api } from '@/service/request';
import type { ConsoleRole } from '@/features/students/api';

export type PomodoroSubject = 'all' | 'english' | 'math' | 'physics';
export type PomodoroStatus = 'learning' | 'paused' | 'resting' | 'completed' | 'stopped' | 'timeout' | 'unconfirmed';
export interface PomodoroRecord {
  id: string; unitId: string; subject: Exclude<PomodoroSubject, 'all'>; title: string; status: PomodoroStatus;
  startedAt: number; endedAt: number | null; elapsedMs: number; pausedMs: number | null; updatedAt: string;
  targets: { id: string; title: string; done: boolean }[];
  items: { id: string; title: string; kind: string; status?: string; detail: string; score?: number }[];
  retryOf?: string;
}
export interface PomodoroDailyReport {
  day: string; timezone: 'Asia/Shanghai'; lastSyncedAt: string | null;
  summary: { total: number; completed: number; stopped: number; learningMs: number };
  records: PomodoroRecord[]; warnings: string[];
}
export function beijingDay(at = Date.now()) {
  return new Date(at + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
export function getPomodoroDaily(role: ConsoleRole, id: string, day: string, subject: PomodoroSubject, signal?: AbortSignal) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day || day < '2000-01-01' || day > beijingDay()) {
    throw new RangeError('请选择有效日期，不能晚于北京时间今天。');
  }
  const params = new URLSearchParams({ day, subject });
  return api<PomodoroDailyReport>(`/${role === 'Admin' ? 'admin/students' : 'parent/children'}/${encodeURIComponent(id)}/pomodoros?${params}`, { signal });
}
