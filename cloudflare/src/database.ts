import { snapshotStatements } from "./analytics";
import { rankingStatements } from "./rankings";
import { studyTimeStatements } from './study-time';
import sourceMigration from '../../app/src/main/assets/web/app-design/math-source-migration.js';
import { activeTrial, validateTrialDocument,trialManifest,cleanTrialDocumentSummaries } from './trial-question-boundary';

export interface Statement { sql: string; params?: unknown[] }
export const nowSql = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";

export interface Database {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
  batch(statements: Statement[]): Promise<Record<string, any>[][]>;
  close(): Promise<void>;
}
export function connect(binding: D1Database): Database {
  const prepare = (sql: string, params: unknown[] = []) => {
    const statement = binding.prepare(sql);
    return params.length ? statement.bind(...params) : statement;
  };
  return {
    query: async <T>(sql: string, params: unknown[] = []) => (await prepare(sql, params).all<T>()).results,
    // D1 batch executes sequentially in one transaction and rolls back all on failure.
    batch: async statements => (await binding.batch<Record<string, any>>(statements.map(s => prepare(s.sql, s.params)))).map(r => r.results),
    close: async () => {},
  };
}

export interface User {
  id: string; username: string; displayName: string; role: "Student" | "Parent" | "Admin";
  roleConfirmed: number;
  passwordHash: string;
  studyProfileJson?: string | null;
}
export interface Document {
  key: string; value: string | null; revision: number; updatedAt: string;
}
export class HttpError extends Error {
  constructor(public status: number, message: string, public extra: object = {}) { super(message); }
}
export interface StudyProfile {
  grade: 7 | 8 | 9;
  editions: { math: 'suke' | 'pep'; english: 'yilin' | 'pep'; physics: 'suke' | 'pep' };
}
export function validateStudyProfile(input: unknown): StudyProfile {
  const { grade, editions } = (input ?? {}) as Partial<StudyProfile>;
  if (grade !== 7 && grade !== 8 && grade !== 9) throw new HttpError(400, '请选择七、八或九年级。');
  const { math, english, physics = grade === 7 ? 'suke' : undefined } = editions ?? {};
  if ((math !== 'suke' && math !== 'pep') || (english !== 'yilin' && english !== 'pep') ||
      (physics !== 'suke' && physics !== 'pep')) throw new HttpError(400, '请选择各学科对应的教材版本。');
  return { grade, editions: { math, english, physics } };
}
function readStudyProfile(raw?: string | null): StudyProfile {
  return raw == null ? { grade: 8, editions: { math: 'suke', english: 'yilin', physics: 'suke' } }
                     : validateStudyProfile(JSON.parse(raw));
}
export function profile(user: User) {
  return { id: user.id, username: user.username, displayName: user.displayName, role: user.role, roleSelectionRequired: requiresRoleSelection(user),
    ...(user.role === 'Student' ? { studyProfile: readStudyProfile(user.studyProfileJson) } : {}) };
}
export function requiresRoleSelection(user: User) {
  return user.role !== 'Admin' && (user.roleConfirmed !== 1 || !['Student','Parent'].includes(user.role));
}
const userFields = '"Id" AS id, "Username" AS username, "DisplayName" AS "displayName", CASE WHEN EXISTS (SELECT 1 FROM "GrowingAdministrators" a WHERE a."UserId"="GrowingUsers"."Id") THEN \'Admin\' ELSE "Role" END AS role, "RoleConfirmed" AS "roleConfirmed", "PasswordHash" AS "passwordHash", "GrowingUsers"."StudyProfile" AS "studyProfileJson"';
const documentFields = '"Key" AS key, "Value" AS value, "Revision" AS revision, "UpdatedAt" AS "updatedAt"';
function documents(rows: Document[]): Document[] {
  return rows.map(row => ({ ...row, updatedAt: new Date(row.updatedAt).toISOString() }));
}
export class Store {
  constructor(public db: Database) {}
  async ready() {
    await this.db.query('SELECT "Id", "RoleConfirmed", "GrowingUsers"."StudyProfile" FROM "GrowingUsers" LIMIT 1');
    for (const table of ['GrowingAdministrators','GrowingDailySnapshots','GrowingRewardConfirmations','GrowingRankings','GrowingStudyTime','GrowingQuestionAttempts']) await this.db.query(`SELECT 1 FROM "${table}" LIMIT 0`);
  }
  async findUser(normalized: string) {
    return (await this.db.query<User>(`SELECT ${userFields} FROM "GrowingUsers" WHERE "NormalizedName"=?1`, [normalized]))[0];
  }
  async register(user: User) {
    try {
      await this.db.query(`INSERT INTO "GrowingUsers" ("Id","Username","NormalizedName","DisplayName","Role","PasswordHash","CreatedAt","SearchName","RoleConfirmed","StudyProfile") VALUES (?1,?2,?3,?4,?5,?6,${nowSql},?7,1,?8)`,
        [user.id, user.username, user.username.toUpperCase(), user.displayName, user.role, user.passwordHash, user.displayName.toUpperCase(), user.studyProfileJson ?? null]);
    } catch (error) {
      if (String(error).includes('UNIQUE constraint failed: GrowingUsers.NormalizedName')) throw new HttpError(409, "用户名已被使用。");
      throw error;
    }
  }
  async saveStudyProfile(id: string, value: StudyProfile) {
    const [saved] = await this.db.query(`UPDATE "GrowingUsers" SET "StudyProfile"=?2
      WHERE "Id"=?1 AND "Role"='Student' AND "RoleConfirmed"=1
        AND NOT EXISTS (SELECT 1 FROM "GrowingAdministrators" WHERE "UserId"=?1)
      RETURNING "Id"`, [id, JSON.stringify(value)]);
    if (!saved) throw new HttpError(403, '仅学生本人可以修改年级和教材。');
  }
  async createSession(hash: string, userId: string, expires: string, expectedPasswordHash: string, expectedRole: User['role']) {
    const rows = await this.db.query(`INSERT INTO "GrowingSessions" ("TokenHash","UserId","ExpiresAt") SELECT ?1,?2,?3 WHERE EXISTS (SELECT 1 FROM "GrowingUsers" WHERE "Id"=?2 AND "PasswordHash"=?4 AND CASE WHEN EXISTS (SELECT 1 FROM "GrowingAdministrators" WHERE "UserId"=?2) THEN 'Admin' ELSE "Role" END=?5) RETURNING "UserId"`, [hash, userId, expires, expectedPasswordHash, expectedRole]);
    if (!rows.length) throw new HttpError(401, '登录信息已变更，请重新登录。');
  }
  async changePassword(userId: string, passwordHash: string) {
    const [updated] = await this.db.batch([
      {sql:'UPDATE "GrowingUsers" SET "PasswordHash"=?2 WHERE "Id"=?1 RETURNING "Id"',params:[userId,passwordHash]},
      {sql:'DELETE FROM "GrowingSessions" WHERE "UserId"=?1',params:[userId]},
    ]);
    if (!updated.length) throw new HttpError(404, '未找到会员。');
  }
  async confirmRole(id: string, role: 'Student' | 'Parent') {
    await this.db.query('UPDATE "GrowingUsers" SET "Role"=?2,"RoleConfirmed"=1 WHERE "Id"=?1 AND "RoleConfirmed"=0 AND NOT EXISTS (SELECT 1 FROM "GrowingAdministrators" WHERE "UserId"=?1)', [id, role]);
    const [saved] = await this.db.query<User>(`SELECT ${userFields} FROM "GrowingUsers" WHERE "Id"=?1`, [id]);
    if (!saved) throw new HttpError(401, '云登录已失效，请重新登录。');
    if (saved.role === 'Admin') throw new HttpError(403, '管理员无需选择身份。');
    if (requiresRoleSelection(saved) || saved.role !== role) throw new HttpError(409, '身份已在其他设备确认，请刷新后继续。');
    return saved;
  }
  async authenticate(hash: string) {
    return (await this.db.query<User>(`SELECT ${userFields} FROM "GrowingUsers" WHERE "Id"=(SELECT "UserId" FROM "GrowingSessions" WHERE "TokenHash"=?1 AND "ExpiresAt">${nowSql})`, [hash]))[0];
  }
  async logout(hash: string) { await this.db.query('DELETE FROM "GrowingSessions" WHERE "TokenHash"=?1', [hash]); }
  async state(student: string) {
    return documents(await this.db.query<Document>(`SELECT ${documentFields} FROM "GrowingDocuments" WHERE "StudentId"=?1`, [student]));
  }
  async save(student: string, key: string, value: string | null, revision: number) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const [users, rows] = await this.db.batch([
        { sql: 'SELECT "SyncRevision" AS version FROM "GrowingUsers" WHERE "Id"=?1', params: [student] },
        { sql: `SELECT ${documentFields} FROM "GrowingDocuments" WHERE "StudentId"=?1`, params: [student] },
      ]);
      if (!users.length) throw new HttpError(404, '未找到学生。');
      const state = documents(rows as Document[]), current = state.find(d => d.key === key);
      try{const boundary=await activeTrial(this.db);
        if(!boundary&&trialManifest.ready&&value?.includes(trialManifest.version))throw new HttpError(409,'试点题库尚未启用，当前作答未同步。');
        validateTrialDocument(key,value,boundary);value=cleanTrialDocumentSummaries(key,value,boundary);}
      catch(error){if(error instanceof HttpError)error.extra={...error.extra,current:current??null};throw error;}
      if ((current?.revision ?? 0) !== revision)
        throw new HttpError(409, "记录已更新，请采用云端记录。", { current: current ?? null });
      const lesson = sourceMigration.parse(state.find(d => d.key === sourceMigration.KEY)?.value);
      const replacement = key === sourceMigration.KEY ? sourceMigration.parse(value) : lesson;
      const stale = key === sourceMigration.KEY ? sourceMigration.validate(lesson, replacement) : sourceMigration.obsolete(key, value, lesson) ? '旧版题目或成绩不能恢复到新版课程，请刷新课堂。' : null;
      if (stale) throw new HttpError(409, stale, { current: current ?? null });
      const removed = key === sourceMigration.KEY ? state.filter(d => sourceMigration.obsolete(d.key, d.value, replacement)) : [];
      if (!current && state.length >= 256) throw new HttpError(413, "本账号的云存档份数已达上限，请联系管理员。");
      const bytes = (v: string | null) => v === null ? 0 : new TextEncoder().encode(v).byteLength;
      if (bytes(value) > 1_900_000) throw new HttpError(413, '单份云存档不能超过 1.9 MB。');
      if (state.filter(d => d.key !== key).reduce((sum, d) => sum + bytes(d.value), 0) + bytes(value) > 16_000_000)
        throw new HttpError(413, "本账号的云存档容量已达 16 MB，请联系管理员。");
      const next = [...state.filter(d => d.key !== key).map(d => removed.some(r => r.key === d.key) ? {...d,value:null,revision:d.revision+1} : d), { key, value, revision: revision + 1, updatedAt: new Date().toISOString() }];
      try {
        const result = await this.db.batch([
          // A failed student-wide CAS violates a named CHECK, rolling back the whole batch.
          // This covers different-document races, capacity checks and the computed snapshots.
          { sql: 'UPDATE "GrowingUsers" SET "SyncRevision"=CASE WHEN "SyncRevision"=?2 THEN "SyncRevision"+1 ELSE -1 END WHERE "Id"=?1', params: [student, users[0].version] },
          { sql: `INSERT INTO "GrowingDocuments" ("StudentId","Key","Value","Revision","UpdatedAt") VALUES (?1,?2,?3,?4,${nowSql})
            ON CONFLICT ("StudentId","Key") DO UPDATE SET "Value"=excluded."Value","Revision"=excluded."Revision","UpdatedAt"=excluded."UpdatedAt" RETURNING ${documentFields}`, params: [student, key, value, revision + 1] },
          ...removed.map(d => ({sql:`UPDATE "GrowingDocuments" SET "Value"=NULL,"Revision"="Revision"+1,"UpdatedAt"=${nowSql} WHERE "StudentId"=?1 AND "Key"=?2`,params:[student,d.key]})),
          ...(!key.startsWith('growing-handwriting-')?snapshotStatements(student, next):[]),
          ...(!key.startsWith('growing-handwriting-')?studyTimeStatements(student,next,state):[]),
          ...(!key.startsWith('growing-activity-')&&!key.startsWith('growing-unit-rewards-')&&!key.startsWith('growing-handwriting-')?rankingStatements(student,next):[]),
        ]);
        return documents(result[1] as Document[])[0];
      } catch (e) { if (!String(e).includes('growing_sync_cas')) throw e; }
    }
    const current = (await this.state(student)).find(d => d.key === key) ?? null;
    throw new HttpError(409, '记录已更新，请采用云端记录。', { current });
  }
  async invite(student: string, hash: string, expires: string) {
    const [, rows] = await this.db.batch([
      { sql: 'DELETE FROM "GrowingInvitations" WHERE "StudentId"=?1 AND "UsedBy" IS NULL', params: [student] },
      { sql: `INSERT INTO "GrowingInvitations" ("CodeHash","StudentId","ExpiresAt") SELECT ?1,?2,?3
          WHERE EXISTS (SELECT 1 FROM "GrowingUsers" WHERE "Id"=?2 AND "Role"='Student' AND "RoleConfirmed"=1)
          AND NOT EXISTS (SELECT 1 FROM "GrowingAdministrators" WHERE "UserId"=?2) RETURNING "StudentId"`, params: [hash, student, expires] },
    ]);
    if (!rows.length) throw new HttpError(403, '学生身份已变更，请重新登录。');
  }
  async bind(parent: string, hash: string) {
    const claim = crypto.randomUUID();
    const [rows] = await this.db.batch([
      { sql: `UPDATE "GrowingInvitations" SET "UsedBy"=?1,"ClaimId"=?3 WHERE "CodeHash"=?2 AND "UsedBy" IS NULL AND "ExpiresAt">${nowSql}
          AND EXISTS (SELECT 1 FROM "GrowingUsers" p WHERE p."Id"=?1 AND ((p."Role"='Parent' AND p."RoleConfirmed"=1) OR EXISTS (SELECT 1 FROM "GrowingAdministrators" WHERE "UserId"=p."Id")))
          AND EXISTS (SELECT 1 FROM "GrowingUsers" s WHERE s."Id"="GrowingInvitations"."StudentId" AND s."Role"='Student' AND s."RoleConfirmed"=1 AND NOT EXISTS (SELECT 1 FROM "GrowingAdministrators" WHERE "UserId"=s."Id"))
          RETURNING "StudentId" AS "studentId"`, params: [parent, hash, claim] },
      { sql: `INSERT INTO "GrowingFamilyLinks" ("ParentId","StudentId","CreatedAt") SELECT ?1,"StudentId",${nowSql} FROM "GrowingInvitations" WHERE "CodeHash"=?2 AND "ClaimId"=?3 ON CONFLICT DO NOTHING`, params: [parent, hash, claim] },
    ]);
    if (!rows[0]) throw new HttpError(400, "绑定码已失效或已被使用。");
    return rows[0];
  }
  async parents(student: string) {
    return this.db.query('SELECT u."Id" AS id,u."DisplayName" AS "displayName",l."CreatedAt" AS "createdAt" FROM "GrowingFamilyLinks" l JOIN "GrowingUsers" u ON u."Id"=l."ParentId" WHERE l."StudentId"=?1', [student]);
  }
  async bindStudent(parent: string, student: string) {
    const [link] = await this.db.query<{studentId: string}>(`INSERT INTO "GrowingFamilyLinks" ("ParentId","StudentId","CreatedAt")
      SELECT ?1,u."Id",${nowSql} FROM "GrowingUsers" u
      WHERE u."Id"=?2 AND u."Role"='Student' AND u."RoleConfirmed"=1
        AND NOT EXISTS (SELECT 1 FROM "GrowingAdministrators" a WHERE a."UserId"=u."Id")
        AND EXISTS (SELECT 1 FROM "GrowingUsers" p WHERE p."Id"=?1 AND ((p."Role"='Parent' AND p."RoleConfirmed"=1) OR EXISTS (SELECT 1 FROM "GrowingAdministrators" WHERE "UserId"=p."Id")))
      ON CONFLICT ("ParentId","StudentId") DO UPDATE SET "CreatedAt"="GrowingFamilyLinks"."CreatedAt"
      RETURNING "StudentId" AS "studentId"`, [parent, student]);
    if (!link) throw new HttpError(400, '孩子身份已变更，请重新验证学生账号。');
    return link;
  }
  async children(parent: string) {
    const rows = await this.db.query<{id: string; displayName: string; createdAt: string; studyProfileJson: string | null}>(
      'SELECT u."Id" AS id,u."DisplayName" AS "displayName",l."CreatedAt" AS "createdAt",u."StudyProfile" AS "studyProfileJson" FROM "GrowingFamilyLinks" l JOIN "GrowingUsers" u ON u."Id"=l."StudentId" WHERE l."ParentId"=?1', [parent]);
    return rows.map(({studyProfileJson, ...child}) => ({...child, studyProfile: readStudyProfile(studyProfileJson)}));
  }
  async revoke(student: string, parent: string) {
    const deleted = await this.db.query('DELETE FROM "GrowingFamilyLinks" WHERE "StudentId"=?1 AND "ParentId"=?2 RETURNING "ParentId"', [student, parent]);
    if (!deleted.length) throw new HttpError(404, "未找到绑定关系。");
  }
  async childState(parent: string, student: string) {
    // Authorization and data read in the same statement: revocation applies immediately.
    const [row] = await this.db.query('SELECT "StudentId" FROM "GrowingFamilyLinks" WHERE "ParentId"=?1 AND "StudentId"=?2', [parent, student]);
    if (!row) throw new HttpError(404, "未找到学生。");
    return documents(await this.db.query<Document>(`SELECT ${documentFields} FROM "GrowingDocuments" d WHERE d."StudentId"=?2 AND EXISTS (SELECT 1 FROM "GrowingFamilyLinks" WHERE "ParentId"=?1 AND "StudentId"=?2)`, [parent, student]));
  }
}
