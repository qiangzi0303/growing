import { HttpError, type Database, type Document } from './database';
import { shanghaiDay, validStudyDay } from './reports';
import { studyReport } from './study-time';
import { Pomodoros } from './pomodoros';
import { listDailyPractices } from './daily-practices';

const subjects = [{ id: 'math', name: '数学' }, { id: 'english', name: '英语' }, { id: 'physics', name: '物理' }] as const;
interface GradeRow {
  id: string; questionId: string; day: string; subject: string; title: string; unitId: string;
  at: string; verdict: string; studentAnswer: string; feedback: string; validOrdinal: number;
  expectedAnswer: string; source: string; assisted: number; questionRevision: string; priorWrong: number; syncedAt: string;
}
const validVerdicts = new Set(['correct', 'incorrect', 'partial']);
interface ActivityInterval { id: string; day: string; subject: string; unitId: string; contentId: string; title: string; source: string; start: number; end: number; syncedAt: string }
function activitiesFor(intervals: ActivityInterval[]) {
  const groups = new Map<string, ActivityInterval[]>();
  for (const row of intervals) {
    const key = `${row.unitId}/${row.contentId}`;
    groups.set(key, [...groups.get(key) ?? [], row]);
  }
  return [...groups.entries()].map(([id, rows]) => {
    const sorted = rows.slice().sort((a, b) => a.start - b.start || a.end - b.end);
    let end = 0, duration = 0;
    for (const row of sorted) { duration += Math.max(0, row.end - Math.max(end, row.start)); end = Math.max(end, row.end); }
    const last = sorted.at(-1)!;
    return { id, title: last.title, source: last.source, contentId: last.contentId, minutes: duration / 60000, firstAt: new Date(sorted[0].start).toISOString(), lastAt: new Date(end).toISOString() };
  });
}

export function dailyLearningRange(from: string | null, to: string | null, subject: string | null, now = new Date()) {
  const today = shanghaiDay(now), end = to ?? today, start = from ?? end, selected = subject ?? 'all';
  if (!validStudyDay(start, today) || !validStudyDay(end, today) || start > end ||
      !['all', ...subjects.map(item => item.id)].includes(selected)) throw new HttpError(400, '请选择有效的日期和科目。');
  const count = Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
  if (count > 7) throw new HttpError(400, '每日学习一次最多查看 7 天。');
  const days = Array.from({ length: count }, (_, i) => new Date(Date.parse(start) + i * 86400000).toISOString().slice(0, 10));
  return { from: start, to: end, subject: selected, days };
}

/** Read existing evidence only; a retained cumulative score is not an attempt history. */
export async function dailyLearning(db: Database, student: string, docs: Document[], range: ReturnType<typeof dailyLearningRange>) {
  const report = await studyReport(db, student, docs);
  const pomodoros = new Pomodoros(db);
  const daily = await Promise.all(range.days.map(day => pomodoros.daily(student, day, range.subject)));
  const practices = await listDailyPractices(db, student, range);
  // Rank valid grades across the retained history BEFORE filtering dates. Corrections cannot raise first-attempt accuracy.
  // Current question revisions only: old question text cannot be used to explain a different revision's answer.
  const grades = await db.query<GradeRow>(`
    SELECT * FROM GrowingLearningAttemptRanked WHERE studentId=?1 AND day BETWEEN ?2 AND ?3 AND (?4='all' OR subject=?4)
      ORDER BY at,id LIMIT 5001`, [student, range.from, range.to, range.subject]);
  if (grades.length > 5000) throw new HttpError(400, '该日期范围的批改记录过多，请缩短日期范围后查看。');
  const intervals = await db.query<ActivityInterval>(`SELECT i.EventId AS id,i.Day AS day,i.Subject AS subject,i.UnitId AS unitId,i.ContentId AS contentId,
    i.StartedAt AS start,i.EndedAt AS end,json_extract(e.Payload,'$.title') AS title,json_extract(e.Payload,'$.source') AS source,e.ReceivedAt AS syncedAt
    FROM GrowingLearningIntervals i JOIN GrowingLearningEvents e ON e.StudentId=i.StudentId AND e.Id=i.EventId
    WHERE i.StudentId=?1 AND i.Day BETWEEN ?2 AND ?3 AND (?4='all' OR i.Subject=?4) LIMIT 50001`, [student,range.from,range.to,range.subject]);
  if (intervals.length > 50000) throw new HttpError(400, '该日期范围的学习内容过多，请缩短日期范围。');
  const rows = daily.flatMap(day => subjects.filter(s => range.subject === 'all' || range.subject === s.id).map(subject => {
    const rounds = day.records.filter(round => round.subject === subject.id);
    const course = report.subjects.find(item => item.subject === subject.name);
    const questions = grades.filter(grade => grade.day === day.day && grade.subject === subject.id).map(grade => ({
      ...grade, assisted: Boolean(grade.assisted), first: validVerdicts.has(grade.verdict) && !grade.assisted && grade.validOrdinal === 1
    }));
    const first = questions.filter(grade => grade.first);
    const activities = activitiesFor(intervals.filter(row => row.day === day.day && row.subject === subject.id));
    const retainedMinutes = course?.dailyMinutes[day.day];
    const latest = new Map(questions.filter(question => validVerdicts.has(question.verdict) && !question.assisted).map(question => [question.questionId, question]));
    return {
      key: `${day.day}/${subject.id}`, day: day.day, subject: subject.id, subjectName: subject.name,
      courseMinutes: retainedMinutes ?? null,
      itemCount: activities.length || rounds.reduce((sum, round) => sum + round.items.length, 0),
      firstGraded: first.length, firstCorrect: first.filter(grade => grade.verdict === 'correct').length,
      wrongQuestions: new Set(questions.filter(grade => ['incorrect', 'partial'].includes(grade.verdict)).map(grade => grade.questionId)).size,
      correctedQuestions: [...latest.values()].filter(grade => grade.verdict === 'correct' && !grade.assisted && grade.priorWrong > 0).length,
      completed: rounds.filter(round => ['completed', 'resting'].includes(round.status)).length,
      activities, rounds, questions,
      dailyPractices: practices.filter(practice => practice.day === day.day && practice.subject === subject.id)
    };
  })).sort((a, b) => b.day.localeCompare(a.day));
  const timestamps = [report.lastSyncedAt, ...daily.map(day => day.lastSyncedAt), ...grades.map(grade => grade.syncedAt), ...intervals.map(row => row.syncedAt), ...practices.map(row => row.receivedAt)].filter((at): at is string => Boolean(at));
  return {
    from: range.from, to: range.to, subject: range.subject, timezone: 'Asia/Shanghai',
    lastSyncedAt: timestamps.sort().at(-1) ?? null,
    rows,
    coverage: '学习内容来自已上传的三科学习事件和番茄明细；首次正确率按题目版本的首次有效独立作答统计，包含三科新记录及拍照题批改，待复核、未作答和辅助作答不计入。旧累计成绩不推算首次记录。做错题数包含已订正题，订正通过另列。',
    timeNote: report.timeNote + ' 新学习时间按科目对跨设备重叠区间去重、按北京时间跨日拆分；同日同科新旧计时取较大值，不重复相加。',
    warnings: [...new Set([...report.warnings, ...daily.flatMap(day => day.warnings)])]
  };
}
