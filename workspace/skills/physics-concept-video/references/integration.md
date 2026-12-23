# 物理课堂接入与资源契约

新课堂按[第十章课堂与片头规则](fast-production.md#第十章课堂与片头规则)接入。以下旧场景和鉴权说明仅在维护对应入口时适用。

## 课堂和入口

- `physics-lower.js` 标记 `conceptVideo: true`。`StudentMathCourse.vue` 依次渲染 `PhysicsTextbookReading` 三部分、`PhysicsConceptVideo` 与开始复述。无有效资源不挂空播放器。保留复述、疑问和既有题库入口。
- 八下本地用 `物理/整册制作/苏科版八下2025/本地课堂.py` 扫描版本，按 `unitId/nodeId` 注册完整资源。纯讲解要求 `production/lesson.json` 显式标明 `lecture-only`，含题版还需本课题组与诊断。新增版本或片头后重载本地清单。
- `student-pages.js` 让旧版链接也能进入新课堂。运行 `node growing/scripts/build-learning-ui.mjs` 更新脚本版本并同步副本。播放器目录整体按版本寻址，旧路径兼容。正式站用核准的媒体服务，不能硬编码本地入口。
- 节点、题组和状态沿用现有 controller，不能把样板的题目常量和本机键复制进全科组件。使用节点 key 销毁旧播放器，切账号重新解析状态；异步资源响应必须核对当前身份与版本。

## 正式媒体后台尚需物理适配

当前已实现的 `growing/shared/question-media.mjs`、`growing/cloudflare/src/question-media.ts`、`growing/learning-ui/src/question-media-client.js` 对单元身份限制为数学，后端解锁读取数学学习文档。不能把 `physics` 改名为 `math` 绕过约束，不能把本地错误数作为服务端授权。

适配范围需同时覆盖：物理单元与节点身份；公共/私有题权限；物理有效尝试持久化；**正确或错误数达到 2 的当次解锁**；概念与精讲独立资源；版本校验；同题多入口共享成品；Range、缓存与跨账号隔离。数学题现有门禁不随本技能修改。

用户明确要求“制作并替换/接入”时，应在已授权的本地范围继续实施所需适配、构建和验证；发现旧接口仅支持数学不是自动停止理由。只要求制作技能或成品、外部部署未授权、或存在真实外部阻塞时才明确交付待接入范围，不虚称完成。

后台是 Growing 的 Cloudflare/D1/R2，NumaAI BackSys 仅为制作和技能管理服务，不是学生媒体存储。可参考 `.nmai/skills/math-question-media/references/backend.md` 的现有上传链路，但必须先确认物理支持真实实现与部署，再按实际接口操作。未具备条件时成品停在 `verified-local` / `pending-integration`，保留旧课堂，交付明确缺口。

概念资源可在节点加载后按需请求；完整精讲需要后端依据同账号、同题目版本的有效记录授权。按钮隐藏和只传 `mode=concept` 不是访问控制。禁止将私有精讲放到公开应用资源整包，或用答案标题/缩略图提前泄题。

## 替换策略

1. 以 `unitId/nodeId` 定位概念视频、内容版本与独立 `intro.webp`，不要绑定另一道配套题。
2. 已验收且已可达的点替换旧交互舞台；尚无成品的点保留旧场景。不要清空五章的交互再等待生成。
3. 有本课首轮四题时保留片内诊断，没有时只播放讲解。复述始终独立可用。
4. 仅旧配套和题库精讲需按旧题版本授权。原题库和错题记录保留。
5. 切点、切页、切标签、切账号和隐藏页时暂停并销毁旧播放器，取消未完成请求；与小鸭讲课/朗读共用项目音频互斥机制。跨 iframe 消息验证 origin、source、nodeId/题目版本和模式，不能接收任意窗口的完成或解锁声明。

## 源码、同步与验收

- 正式网页资源主线：`growing/app/src/main/assets/web/app-design/`；根 `app-design/` 可能为同步副本。先检查 `growing/scripts/build-learning-ui.mjs` 与当前同步脚本，不手改生成的 bundle，不自动全量覆盖并行改动。
- Vue 组件：`growing/learning-ui/src/`；构建 `npm --prefix growing/learning-ui run build` 或项目已核实的同步构建入口。
- 覆盖与模型参考：`physics-data.js`、各章数据、`curriculum.js`；旧交互测试为 `learning-ui/test/thermal-story.test.js`、`physics-chapter-story.test.js`。新流程新增解锁/迁移/资源生命周期测试，保留无资源点的原行为。
- 课堂接入检查实际桌面和手机宽度、刷新、旧缓存、首屏与切点、复述及有题和缺题的入口差异。正式后台扩展另测媒体授权、账号隔离与历史迁移。
- 报告本地构建、资源保存、对应节点替换、线上部署四种状态；任何一个未完成就如实标记，不以本地样板可播放代替正式接入。
