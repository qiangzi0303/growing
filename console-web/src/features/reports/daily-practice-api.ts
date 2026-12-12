import { api } from '@/service/request';
import { studentPrefix } from '@/features/history/api';
import type { Original } from '@/features/history/api';
import type { ConsoleRole } from '@/features/students/api';

export interface DailyPracticeSummary {
  id: string;
  attemptId: string;
  subject: string;
  unitId: string;
  nodeId: string;
  unitTitle: string;
  nodeTitle: string;
  day: string;
  round: number;
  status: 'ready' | 'running' | 'submitted' | 'graded';
  score: number | null;
  startedAt: number | null;
  submittedAt: number | null;
}
export interface DailyPracticeQuestion {
  id: string;
  title: string;
  section: string;
  answer: string;
  expectedAnswer: string;
  points: number;
  score: number | null;
  verdict: string;
  feedback: string;
  rubric: string;
  explanation: string;
  source: string;
  diagram: string;
  images?: string[];
  doc: Original | null;
  formatted?: Record<'title' | 'answer' | 'expectedAnswer' | 'feedback' | 'rubric' | 'explanation', string>;
}
export interface DailyPracticeDetail {
  summary: DailyPracticeSummary;
  attempt: { parentAttemptId?: string; automatic?: boolean; overtime?: boolean; marker?: string | null };
  questions: DailyPracticeQuestion[];
}
export const dailyPracticeStatus = {
  ready: '待开始',
  running: '作答中',
  submitted: '待完成批改',
  graded: '已批改'
};
export function getDailyPractice(role: ConsoleRole, student: string, id: string, signal: AbortSignal) {
  return api<DailyPracticeDetail>(`${studentPrefix(role, student)}/daily-practices/${encodeURIComponent(id)}`, {
    signal
  });
}
export function practiceDiagram(diagram: string) {
  // Uploaded markup never executes in the console origin or navigates the parent.
  return `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; base-uri 'self'; form-action 'none'"><base href="${location.origin}/learn/app-design/"><style>body{margin:8px;font:16px system-ui}img,svg{display:block;max-width:100%;max-height:260px;width:auto;height:auto;object-fit:contain;margin:auto}</style>${diagram}`;
}
export function practiceImage(value: string) {
  if (/^data:image\/(?:jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(value)) return value;
  try {
    const url = new URL(value, `${location.origin}/learn/app-design/`);
    return url.origin === location.origin && url.pathname.startsWith('/learn/app-design/') ? url.href : '';
  } catch {
    return '';
  }
}
