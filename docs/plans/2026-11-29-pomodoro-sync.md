# 番茄记录同步与家长每日汇总

> For implementers: test failure first, implement, then verify. Do not commit or deploy automatically.

**Goal:** Preserve existing course-save synchronization, durably upload each English/math/physics pomodoro independently, and show one daily report with expandable rounds to parents and administrators.

**Architecture:** A persistent account-scoped client outbox captures individual rounds before course reconciliation can replace them. An authenticated batch endpoint upserts independent rows with stale-update protection. Existing report pages read a dated summary with round details; no per-round messages or external notification service.

**Tech stack:** Existing plain JavaScript course and native/browser bridges, Cloudflare Worker/D1, Vue/Naive UI management console.

## Shared contract

- POST `/api/student/pomodoros`: `{records:[{subject:'math'|'english'|'physics',unitId:string,round:object}]}`; maximum 20 records per request and bounded request bytes. `round` is a copy of an actual existing timer round, never an inferred round from total minutes. Authentication supplies student identity. Response `{accepted:string[]}` where each key is `unitId + '/' + round.id`.
- GET `/api/parent/children/:id/pomodoros?day=YYYY-MM-DD&subject=all` and `/api/admin/students/:id/pomodoros?...`: authorize bound parent/admin using existing helpers; default Shanghai today, validate date/subject. Return `{day,timezone:'Asia/Shanghai',lastSyncedAt:string|null,summary:{total:number,completed:number,stopped:number,learningMs:number},records:PomodoroRecord[],warnings:string[]}`.
- `PomodoroRecord`: `{id,unitId,subject,title,status,startedAt:number,endedAt:number|null,elapsedMs:number,pausedMs:number|null,updatedAt:string,targets:Array<{id,title,done:boolean}>,items:Array<{id,title,kind,status?:string,detail:string,score?:number}>,retryOf?:string}`. Status one of `learning,paused,resting,completed,stopped,timeout,unconfirmed`. Time expiry without recent contact must not invent successful completion. Distinguish timer completion from target completion.
- Report groups sessions by start day (Shanghai); label this explicitly. Learning duration excludes rest. Preserve exact per-round values. Detect overlapping rounds and avoid double-counting wall-clock overlap in summary; never add pomodoro duration on top of existing study-time reports. Explain any estimate instead of claiming measured attention.

## Task 1 — independent persistence and API

Files: `cloudflare/migrations/0023_pomodoro_records.sql`, `cloudflare/src/pomodoros.ts`, `cloudflare/src/index.ts`, `cloudflare/test/pomodoros.test.ts`.
Write tests for idempotent uploads, stale snapshots, terminal state preservation, separate students, unauthorized access, malformed/oversized records, day/subject filtering and history retention. Implement D1 records keyed by student/unit/round, bounded item data, received timestamps, daily report. Reuse existing role and family-link enforcement. Course reset must not delete these rows. Test against actual SQLite/D1 test helpers; run TypeScript check. No new scoring logic.

## Task 2 — durable client capture and retry

Files: `platform-web/pomodoro-sync.js`, `platform-web/app.js`, `platform-web/cloud-agent.js`, `platform-web/index.html`, `app/src/main/java/com/qiangzi0303/growing/MainActivity.java`, course timer controllers, `scripts/pomodoro-sync.test.cjs`.
Write tests for offline/restart replay, capture before cloud replacement, duplicate uploads, updates during in-flight requests, account isolation/logout, bounded batches, corrupt state preservation, and selective acknowledgments. Save snapshots immediately on course writes; scan existing stored rounds on startup, then flush independently of ordinary document synchronization. Use account-scoped local persistent storage and per-record acknowledgments. Do not reset course saves or erase pending entries on API failure. Retry online/periodically and expose pending/error status. Checkpoint running timers around every 30 seconds without changing timing rules. Native and browser paths both required.

## Task 3 — daily parent/admin report

Files: `console-web/src/features/reports/components/pomodoro-daily.vue`, corresponding API/types/tests, integrate existing `report-panel.vue` and parent overview where appropriate.
Use professional-frontend with ui-moments stat/expansion patterns adapted to existing Naive UI. Default today, date and subject selectors, four summary values, expandable sessions/goals/items, clear empty/loading/error/retry, recently synced time. Support mobile; abort stale child/account/day requests. Parent only sees bound children. No per-round push. Render actual data text safely.

## Task 4 — integration and verification

Stage via existing build scripts, add native bootstrap dependency and website cache revisions, preserve parallel existing work. Run targeted server/client/console tests, TypeScript, Vue and console builds, local Worker bundle/migrations. Use isolated local accounts for browser E2E: student offline session -> outbox -> server -> parent/admin daily report; verify unauthorized user denial, history survives reset, duplicate replay unchanged. Inspect 390px and desktop screenshots. Review specification and implementation quality with native review agents; resolve material findings. Report limitations honestly; no production publish is authorized by this new feature request.
