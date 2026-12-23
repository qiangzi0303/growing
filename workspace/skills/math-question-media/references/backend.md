# 题目讲解保存与读取契约

## 当前已核查的边界

2026-12-04 本地源码检查：本项目后台是 `growing/cloudflare`（D1 + R2），不是 NumaAI 的 BackSys。BackSys 的 `/api/Agent/Run` 是制作 Agent 接口，不能当学生资源存储接口。

**本地源码已实现逐题上传、关联、管理页和学生问号入口；部署状态另行核验。** 服务端实现为 `src/question-media.ts`，迁移为 `migrations/0029_question_media.sql`，管理页为 `/console/question-media`。目标服务没有新接口或迁移时，已验收成品保持本地 `pending-upload`，不得声称学生已经可观看。

已有 `src/resource-releases.ts` 的 `RESOURCE_FILES` 用于 APK/应用资源更新，公开下载、签名整包清单、25 MiB 单文件限制。不要把私人题目讲解塞入这个公开发布流程。可以在实现时复用 R2 绑定的独立私有前缀，但下载必须走鉴权与解锁检查，且与公开 `objects/` 命名空间隔离。

## 题目身份

| 来源 | 关联键与版本 |
| --- | --- |
| 公共课程、真题、专题 | `subject + unitId + questionId + contentHash`；另记 `bankRevision/applicationVersion` |
| 个人拍照题 | `studentId + sourcePhoto.id + revision + figureVersion + contentHash` |
| 被拍照题替换的应用槽位 | 关联原始 `sourcePhoto.id`，不能把外层应用槽位 ID 当原题 UUID |

`contentHash` 使用共享 `growing/shared/question-media.mjs` 对固定源字段的规范 JSON 计算 SHA256：题干、选项、答案/答案集合、解析、图示、知识点和图版本等。对象键排序、UTF-8、统一换行，保留数学语义。题图 URL 不变但文件变化时，录题端必须更新 `mediaRevision/mediaFigureHashes`（拍照题更新 `figureVersion`），以改变指纹；问号发现流程不额外下载全部原题图片来计算哈希。

原稿 `doc.revision` 是学生作答版本，不是题目版本。APK 版本、前端缓存参数、题目标题也不能充当题目版本。

清单中的拍照题 `identity.questionId` 必须填 `sourcePhoto.id`；`revision` 和 `figureVersion` 取服务端该原题的题面与题图版本。外层应用槽位 ID 如需追踪另存映射，不代替原题身份。

## 成品清单

制作器与客户端共用身份函数，使用 [打包工具](authoring.md) 生成清单。以下为字段示意：

```json
{
  "schemaVersion": 1,
  "policyVersion": "math-question-media-v1",
  "identity": {
    "unitId": "math-8a-04",
    "questionId": "真实题目ID",
    "studentId": null,
    "contentHash": "题目内容的64位SHA256",
    "revision": null,
    "figureVersion": null,
    "topic": "translation",
    "bankRevision": "真实题库版本",
    "sourceKey": "",
    "slotId": "真实课堂题目ID"
  },
  "mode": "interactive-2d",
  "reason": "拖动点观察面积变化，解释为何存在两个解",
  "status": "pending-upload",
  "title": "等面积动点",
  "entry": "lesson.html",
  "mime": "text/html",
  "sizeBytes": 123,
  "sha256": "成品文件的64位SHA256",
  "verification": {
    "math": "passed",
    "browser": "passed",
    "portable": "passed",
    "report": "verification.json"
  }
}
```

这是结构示意，示例哈希和大小必须替换为真实值。`none` 没有 entry/assets，不伪造媒体。`video` 可以交付有声的自包含 HTML 或 MP4；后者声明 `video/mp4`。禁止清单记录 API Key、Cookie、本机绝对路径、学生原稿内容或临时签名 URL。

制作记录使用 `skipped`、`needs-review`、`generating`、`failed`、`pending-upload`。后台状态为 `draft`（待上传）、`uploaded`（待发布）、`ready`（已发布）、`disabled`。只有核验通过、文件上传成功且关联版本仍匹配时才发布；旧版会停用。批处理保留每题状态，不因一题失败重做整批。

## 已实现接口与实现位置

以下为本地实现的实际路由，目标服务部署后可用。使用该服务已有管理员/学生会话，写请求携带 `X-Growing-Client: 1`：

- `GET /api/admin/question-media`：列表，可按 questionId/studentId 筛选。
- `POST /api/admin/question-media`：提交 `{identity,mode,title,reason,mime,sha256,sizeBytes}`，返回包含 id/status 的记录。清单的其他制作证明字段保留本地，不混入 API 参数。
- `PUT /api/admin/question-media/:id/file`：原始二进制上传，后端核对大小和 SHA256；幂等复用。
- `POST /api/admin/question-media/:id/publish` 或 `/disable`：发布或停用。`GET /api/admin/question-media/:id/file` 管理预览。
- `POST /api/question-bank/media/lookup`：`{studentId,questions:[identity]}`，最多100题，返回 `{items:[{identity,resources:[{id,mode,mime,title}]}]}`；title为固定类型标签，避免锁定状态泄露管理员写的答案标题。
- `GET /api/question-bank/media/:id/file?studentId=…&contentHash=…&context=bank|application&scope=…`：校验题目身份和后台有效学习记录后读取。源题必须携带真实 scope，普通应用使用 topic/slotId/sourceKey 对应的错误记录；不接受客户端解锁声明。
- 文件保存在 R2 私有 `question-media/` 前缀，D1 保存题目关联与状态，不把大文件/Base64 放进学习成绩文档。
- 视频 GET 支持 Range、Content-Range、206/416。当前 Web/Native 播放器在点击后鉴权下载 Blob，再播放（不是边下载边播）；播放器 `preload="none"`。2D/3D 在隔离 iframe 中展示，不把成品脚本注入课堂主页面，不向成品传递会话凭据。服务端及播放器均加 CSP，允许自包含 data/blob 资源，禁外部连接。
- 同一内容版本与形式的失败重试复用已校验对象；题目变更时旧任务不能覆盖当前关联。媒体状态不参加学生评分事务。

后台关键入口（相对项目根）：

- `growing/cloudflare/src/index.ts`：登录、角色验证与路由。
- `growing/cloudflare/src/question-bank.ts`：`QuestionBank.authorize(studentId)`，并通过试卷关联继续校验题目归属；学生、绑定家长及管理员边界不能绕过。
- `growing/cloudflare/src/paper-ai.ts`：可参考题面/题图版本检查和条件写入模式，不把批改记录当独立讲解缓存。
- `growing/cloudflare/src/paper-import-jobs.ts`：入库完成位置；后台自动制作如需实现，应单独登记媒体任务，避免阻塞试卷入库。
- `growing/cloudflare/src/photo-processing-agent.ts`：现有任务租约与恢复模式。Cloudflare Worker 不能直接运行本机 Python/Node 浏览器视频制作引擎；真正全自动后台制作需要独立执行器，不能仅写一条提示词就称已实现。

## 学生按需观看

共用入口为 `growing/learning-ui/src/QuestionHelp.vue`：提前批量查询只有资源类型的轻量元数据，使问号显示“视频 / 交互”；完整资源入口只出现在 `hintOnly=false` 的解析区域，点击后才下载成品。复用现有 `beforeOpen`、`viewed` 与解锁逻辑。关闭、切题、切账号时终止请求并释放播放器/iframe，避免旧请求覆盖新题。

账号上下文可参考 `GrowingQuestionAttempts.context()`，但每次异步响应后仍核对账号与题目版本。普通课程/原资料/拍照应用/手写路径都要携带正确题目身份，不只覆盖一个入口。

**服务端门槛不能接受客户端的 `unlocked:true`。** 当前部分解锁历史在本机学习存档，需要同步后由服务端复核；未同步或无法判断时保持锁定并提示同步，不悄悄放行。绑定家长访问私有题须校验绑定仍有效。

概念演示若不透露本题答案，可作为独立知识点资源提前开放；这不等于允许提前显示完整题目成品。过期/停用/失败资源不显示按钮，文字解析保持原有可用性。

## 验证

后台修改后运行 `npm --prefix growing/cloudflare run check` 与 `growing/cloudflare/test/question-media.test.ts`。覆盖未登录、跨账号、家长解绑、题目版本变化、重复上传、Range、直链绕过解锁与缓存隔离。

学生组件修改后运行 `node growing/scripts/build-learning-ui.mjs`，并用隔离测试账号验证“打开列表零媒体下载、点击才加载、切账号不复用私有成品、观看不增加成绩”。该构建只同步本地资源，不是部署。

交付必须分开报告本地生成、后台保存、学生入口、部署的实际状态；接口不存在时以 `pending-upload` 交付本地成品和明确缺口，不反复尝试上传。
