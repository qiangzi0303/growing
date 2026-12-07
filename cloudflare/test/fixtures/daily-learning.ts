import type { Database } from '../../src/database';
import { Pomodoros } from '../../src/pomodoros';

export async function seedDailyLearning(db: Database, student: string, day: string) {
  const started = Date.parse(`${day}T01:00:00Z`), updated = new Date(started + 3600000).toISOString();
  await db.query('INSERT INTO GrowingDocuments(StudentId,Key,Value,Revision,UpdatedAt) VALUES (?1,?2,?3,1,?4)', [student, 'growing-activity-v1:daily-sample', JSON.stringify({ days: { [day]: { 数学: 1800, 英语: 1200 } } }), updated]);
  const timers = new Pomodoros(db);
  for (const [subject, title, status, ms] of [['math', '二次根式 · 性质与化简', 'ready', 1500000], ['math', '二次根式 · 应用练习', 'stopped', 300000], ['physics', '物态变化 · 熔化与凝固', 'ready', 1500000]] as const) {
    const id = `${student}-${subject}-${status}`;
    await timers.upload(student, { records: [{ subject, unitId: subject === 'math' ? 'math-8b-11' : 'physics-8a-03', round: {
      id, title, phase: status, createdAt: started, lastAt: started + ms, endedAt: started + ms, elapsedMs: ms, pauseMs: 0,
      targets: [{ id: 'concept', title: '说明核心概念，并完成配套练习' }, { id: 'exercise', title: '独立完成应用题' }],
      items: [{ id: 'concept', title: subject === 'math' ? '二次根式的性质' : '熔化过程中温度的变化', kind: 'read', status: 'read', detail: '完成知识点讲解与概念复述。', at: started + 1000 },
        { id: 'exercise', title: '知识点配套练习', kind: 'question', status: 'corrected', detail: '首次作答有误，订正后通过；保留本轮学习结果。', score: 10, at: started + 2000 }]
    } }] });
  }
  const paper = crypto.randomUUID();
  await db.query('INSERT INTO GrowingQuestionPapers(Id,StudentId,RequestId,Fingerprint,Title,Warnings,CreatedAt,Subject) VALUES (?1,?2,?1,?1,?3,?4,?5,?6)', [paper, student, '每日学习样板试卷', '[]', updated, 'math']);
  const questions: string[] = [];
  for (const text of ['计算：√12 + √27。', '化简：√50。', '求代数式的值，并说明计算过程。', '说明二次根式的取值条件。']) {
    const id = crypto.randomUUID(); questions.push(id);
    await db.query('INSERT INTO GrowingPhotoQuestions(Id,PaperId,Number,Text,Answer,UnitId,Reason,Uncertain,Pages,Revision) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?8,1)', [id, paper, String(questions.length), text, '', 'math-8b-11', '', '[]']);
  }
  const grade = async (question: number, verdict: string, at: number, revision = 1) => {
    const id = crypto.randomUUID();
    await db.query('INSERT INTO GrowingPhotoGrades(Id,QuestionId,RequestId,Fingerprint,QuestionRevision,Kind,StudentAnswer,Result,CreatedAt) VALUES (?1,?2,?1,?1,?3,?4,?5,?6,?7)', [id, questions[question], revision, 'initial', '学生计算过程：先化简根式，再合并同类项。', JSON.stringify({ verdict, feedback: verdict === 'correct' ? '计算正确，注意书写完整步骤。' : '请检查根式化简过程，补齐中间步骤。' }), new Date(at).toISOString()]);
  };
  const midnight = Date.parse(`${day}T00:00:00+08:00`);
  await grade(0, 'incorrect', midnight - 60000);
  await grade(0, 'correct', midnight + 60000);
  await grade(1, 'incorrect', started - 60000, 0);
  await grade(1, 'correct', started + 5000);
  await grade(2, 'partial', started + 6000);
  await grade(2, 'correct', started + 7000);
  await grade(3, 'review', started + 8000);
  return { paper, questions };
}
