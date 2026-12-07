import { HttpError, type Database } from './database';
import { shanghaiDay, validStudyDay } from './reports';

export async function learningOverview(db: Database, user: { id: string; role: string }, params: URLSearchParams) {
  if (!['Admin','Parent'].includes(user.role)) throw new HttpError(403, '当前账号没有权限。');
  const today = shanghaiDay(new Date()), to = params.get('to') ?? today, from = params.get('from') ?? to;
  const q = params.get('q') ?? '', page = Number(params.get('page') ?? 1), pageSize = Number(params.get('pageSize') ?? 20);
  if (!validStudyDay(from,today) || !validStudyDay(to,today) || from > to || Date.parse(to)-Date.parse(from)>30*86400000 || q.length>40 || !Number.isSafeInteger(page) || page<1 || page>100000 || !Number.isSafeInteger(pageSize) || pageSize<1 || pageSize>50) throw new HttpError(400, '请选择有效日期、姓名和页码；一次最多查看31天。');
  const cte = `WITH eligible AS (
    SELECT u.Id AS id,u.DisplayName AS displayName,CASE WHEN ?1='' THEN u.Username ELSE NULL END AS username
    FROM GrowingUsers u WHERE u.Role='Student' AND u.RoleConfirmed=1
    AND NOT EXISTS (SELECT 1 FROM GrowingAdministrators a WHERE a.UserId=u.Id)
    AND (?1='' OR EXISTS (SELECT 1 FROM GrowingFamilyLinks f WHERE f.StudentId=u.Id AND f.ParentId=?1))
    AND (?2='' OR instr(u.NormalizedName,?2)>0 OR instr(u.SearchName,?2)>0)
  ), docs AS (
  SELECT StudentId,Key,CASE WHEN json_valid(Value) THEN Value ELSE '{}' END AS data FROM GrowingDocuments WHERE Value IS NOT NULL AND StudentId IN (SELECT id FROM eligible)
), legacy_raw AS (
  SELECT StudentId,d.key AS Day,CASE WHEN docs.Key='growing-math-lessons-v1' THEN 'math' ELSE 'physics' END AS Subject,
    'course' AS source,sum(CASE WHEN json_type(t.value,'$.ms') IN ('integer','real') THEN min(86400000,max(0,json_extract(t.value,'$.ms')))/60000.0 ELSE 0 END) AS minutes
  FROM docs,json_each(CASE WHEN json_type(data,'$.tools.days')='object' THEN json_extract(data,'$.tools.days') ELSE '{}' END) d,
    json_each(CASE WHEN d.type='object' THEN d.value ELSE '{}' END) t
  WHERE docs.Key IN ('growing-math-lessons-v1','growing-physics-lessons-v1') AND t.type='object'
  GROUP BY StudentId,d.key,docs.Key
  UNION ALL
  SELECT StudentId,d.key,CASE WHEN docs.Key='fraction-minute-v1' THEN 'math' ELSE 'english' END,'course',
    CASE WHEN d.type IN ('integer','real') THEN min(86400000,max(0,d.value))/60000.0 ELSE 0 END
  FROM docs,json_each(CASE
    WHEN docs.Key='fraction-minute-v1' AND json_type(data,'$.activity.days')='object' THEN json_extract(data,'$.activity.days')
    WHEN docs.Key LIKE 'growing-english-course-v1:%' AND json_type(data,'$.learningTime.days')='object' THEN json_extract(data,'$.learningTime.days') ELSE '{}' END) d
  UNION ALL
  SELECT StudentId,d.key,CASE s.key WHEN '数学' THEN 'math' WHEN '英语' THEN 'english' ELSE 'physics' END,'measured',
    CASE WHEN s.type IN ('integer','real') THEN min(86400,max(0,s.value))/60.0 ELSE 0 END
  FROM docs,json_each(CASE WHEN json_type(data,'$.days')='object' THEN json_extract(data,'$.days') ELSE '{}' END) d,
    json_each(CASE WHEN d.type='object' THEN d.value ELSE '{}' END) s
  WHERE docs.Key LIKE 'growing-activity-v1:%' AND s.key IN ('数学','英语','物理')
), legacy_grouped AS (
  SELECT StudentId,Day,Subject,source,sum(minutes) AS minutes FROM legacy_raw
  WHERE length(Day)=10 AND Day GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]' AND Day BETWEEN ?3 AND ?4 AND date(Day,'+0 days')=Day
  GROUP BY StudentId,Day,Subject,source
), legacy_time AS (
SELECT StudentId,Day,Subject,min(1440,max(minutes)) AS Minutes FROM legacy_grouped GROUP BY StudentId,Day,Subject
), interval_previous AS (
    SELECT *,max(EndedAt) OVER (PARTITION BY StudentId,Day,Subject ORDER BY StartedAt,EndedAt,EventId ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS priorEnd
    FROM GrowingLearningIntervals WHERE StudentId IN (SELECT id FROM eligible) AND Day BETWEEN ?3 AND ?4
  ), interval_groups AS (
    SELECT *,sum(CASE WHEN priorEnd IS NULL OR StartedAt>priorEnd THEN 1 ELSE 0 END)
      OVER (PARTITION BY StudentId,Day,Subject ORDER BY StartedAt,EndedAt,EventId ROWS UNBOUNDED PRECEDING) AS segment FROM interval_previous
  ), interval_merged AS (
    SELECT StudentId,Day,Subject,min(StartedAt) AS start,max(EndedAt) AS end FROM interval_groups GROUP BY StudentId,Day,Subject,segment
  ), event_time AS (
    SELECT StudentId,Day,Subject,sum(end-start)/60000.0 AS Minutes FROM interval_merged GROUP BY StudentId,Day,Subject
  ), raw_time AS (
    SELECT StudentId,Day,CASE Subject WHEN '数学' THEN 'math' WHEN '英语' THEN 'english' ELSE 'physics' END AS Subject,Seconds/60.0 AS minutes
    FROM GrowingStudyTime WHERE StudentId IN (SELECT id FROM eligible) AND Day BETWEEN ?3 AND ?4
    UNION ALL SELECT StudentId,Day,Subject,Minutes FROM event_time
    UNION ALL SELECT StudentId,Day,Subject,Minutes FROM legacy_time
  ), daily_time AS (
    SELECT StudentId,Day,Subject,max(minutes) AS minutes FROM raw_time GROUP BY StudentId,Day,Subject
  ), time_totals AS (
    SELECT StudentId,sum(minutes) AS minutes FROM daily_time GROUP BY StudentId
  ), ranked AS (
    SELECT *,sum(CASE WHEN verdict IN ('correct','incorrect','partial') AND assisted=0 THEN 1 ELSE 0 END)
      OVER (PARTITION BY studentId,questionId ORDER BY at,id ROWS UNBOUNDED PRECEDING) AS validOrdinal,
      COALESCE(sum(CASE WHEN verdict IN ('incorrect','partial') THEN 1 ELSE 0 END)
      OVER (PARTITION BY studentId,questionId ORDER BY at,id ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),0) AS priorWrong
    FROM GrowingLearningAttemptEvidence WHERE studentId IN (SELECT id FROM eligible)
  ), attempts AS (
    SELECT *,row_number() OVER (PARTITION BY studentId,questionId ORDER BY CASE WHEN verdict IN ('correct','incorrect','partial') AND assisted=0 THEN 0 ELSE 1 END,at DESC,id DESC) AS lastInRange
    FROM ranked WHERE day BETWEEN ?3 AND ?4
  ), scores AS (
    SELECT studentId,count(*) AS attemptCount,
    sum(CASE WHEN validOrdinal=1 AND verdict IN ('correct','incorrect','partial') AND assisted=0 THEN 1 ELSE 0 END) AS firstGraded,
    sum(CASE WHEN validOrdinal=1 AND verdict='correct' AND assisted=0 THEN 1 ELSE 0 END) AS firstCorrect,
    count(DISTINCT CASE WHEN verdict IN ('incorrect','partial') THEN questionId END) AS wrongQuestions,
    sum(CASE WHEN lastInRange=1 AND priorWrong>0 AND verdict='correct' AND assisted=0 THEN 1 ELSE 0 END) AS correctedQuestions
    FROM attempts GROUP BY studentId
  ), daily_pomodoros AS (
    SELECT StudentId,Day,Subject,count(*) AS rounds,
    sum(CASE WHEN json_extract(Value,'$.status') IN ('completed','resting') THEN 1 ELSE 0 END) AS completed,
    sum(json_array_length(Value,'$.items')) AS itemCount
    FROM GrowingPomodoros WHERE StudentId IN (SELECT id FROM eligible) AND Day BETWEEN ?3 AND ?4 GROUP BY StudentId,Day,Subject
  ), pomodoros AS (
    SELECT StudentId,sum(rounds) AS rounds,sum(completed) AS completed FROM daily_pomodoros GROUP BY StudentId
  ), daily_contents AS (
    SELECT StudentId,Day,Subject,count(*) AS itemCount FROM (
      SELECT DISTINCT StudentId,Day,Subject,UnitId,ContentId FROM GrowingLearningIntervals WHERE StudentId IN (SELECT id FROM eligible) AND Day BETWEEN ?3 AND ?4
    ) GROUP BY StudentId,Day,Subject
  ), contents AS (
    SELECT StudentId,sum(itemCount) AS itemCount FROM (
      SELECT StudentId,Day,Subject,itemCount FROM daily_contents
      UNION ALL SELECT p.StudentId,p.Day,p.Subject,p.itemCount FROM daily_pomodoros p
      WHERE NOT EXISTS (SELECT 1 FROM daily_contents c WHERE c.StudentId=p.StudentId AND c.Day=p.Day AND c.Subject=p.Subject)
    ) GROUP BY StudentId
  ), syncs AS (
    SELECT StudentId,max(at) AS lastSyncedAt FROM (
      SELECT StudentId,UpdatedAt AS at FROM GrowingDocuments WHERE StudentId IN (SELECT id FROM eligible)
      UNION ALL SELECT StudentId,ReceivedAt FROM GrowingLearningEvents WHERE StudentId IN (SELECT id FROM eligible)
      UNION ALL SELECT StudentId,UpdatedAt FROM GrowingPomodoros WHERE StudentId IN (SELECT id FROM eligible)
      UNION ALL SELECT studentId,syncedAt FROM GrowingLearningAttemptEvidence WHERE source='photo' AND studentId IN (SELECT id FROM eligible)
    ) GROUP BY StudentId
  ), metrics AS (
    SELECT e.*,t.minutes,COALESCE(s.firstGraded,0) AS firstGraded,COALESCE(s.firstCorrect,0) AS firstCorrect,
      COALESCE(s.wrongQuestions,0) AS wrongQuestions,COALESCE(s.correctedQuestions,0) AS correctedQuestions,COALESCE(s.attemptCount,0) AS attemptCount,
      COALESCE(p.completed,0) AS completed,COALESCE(p.rounds,0) AS rounds,
      COALESCE(c.itemCount,0) AS itemCount,y.lastSyncedAt
    FROM eligible e LEFT JOIN time_totals t ON t.StudentId=e.id LEFT JOIN scores s ON s.studentId=e.id
    LEFT JOIN pomodoros p ON p.StudentId=e.id LEFT JOIN contents c ON c.StudentId=e.id LEFT JOIN syncs y ON y.StudentId=e.id
  )`;
  const bindings = [user.role === 'Admin' ? '' : user.id, q.toUpperCase(), from, to];
  const [summaryRows, rows] = await db.batch([
    { sql: `${cte} SELECT count(*) AS students,count(*) FILTER (WHERE minutes>0 OR attemptCount>0 OR rounds>0 OR itemCount>0) AS activeStudents,
      sum(minutes) AS minutes,COALESCE(sum(firstGraded),0) AS firstGraded,COALESCE(sum(firstCorrect),0) AS firstCorrect,
      COALESCE(sum(wrongQuestions),0) AS wrongQuestions,COALESCE(sum(correctedQuestions),0) AS correctedQuestions,
      COALESCE(sum(completed),0) AS completed,COALESCE(sum(rounds),0) AS rounds FROM metrics`, params: bindings },
    { sql: `${cte} SELECT * FROM metrics ORDER BY lastSyncedAt DESC,displayName,id LIMIT ?5 OFFSET ?6`, params: [...bindings,pageSize,(page-1)*pageSize] }
  ]);
  const summary = summaryRows[0];
  return { from,to,page,pageSize,total:Number(summary.students),rows,summary,
    coverage: '按北京时间统计已同步学习记录。首次正确率覆盖新版三科逐次作答及拍照题批改；辅助作答、待复核和旧累计分数不计入。时长为各科累计，同科跨设备重叠去重；课程时间与番茄计时不相加，缺少记录不视作没有学习。' };
}
