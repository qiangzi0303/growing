# 后台与题目入口契约

下列“现有能力”根据 2026-12-05 项目源码核对，描述本地实现，不代表已部署；执行接入前重新检查源码与实际目标服务版本。“逐题接入要求”是待满足的契约，不能当成已经存在的 API。

## 已有实现及限制

项目代码根为 `growing/`：

| 位置 | 已核实能力 / 限制 |
| --- | --- |
| `cloudflare/src/question-media.ts`、`shared/question-media.mjs` | 数学逐题媒体；数学身份校验不等于接受 physics，不能把物理伪装为 math |
| `cloudflare/src/physics-media.ts` | 物理知识点配套题；清单要求 `unitId,nodeId,question,concept,solution`，两份资源都必须上传 |
| `cloudflare/migrations/0030_physics_lesson_media.sql` | 按单元/知识点保留当前 Ready 记录，同节点发布新题会停用旧关联，不能容纳任意多道真题 |
| `shared/physics-media.mjs` | 独立物理内容指纹 `physicsContent/physicsHash`；不可直接使用数学指纹 |
| `learning-ui/src/physics-media-client.js`、`physics-media-catalog.json` | 已接入知识点配套题，目录当前是物态变化八点八题映射，不是全物理题目检索 |
| `learning-ui/src/question-media-client.js`、`QuestionHelp.vue`、`QuestionMediaPlayer.vue` | 有物理分支与题目详情播放能力；映射范围之外不能凭问号组件存在就认定已接入 |
| `scripts/package-physics-media.py`、`physics-source-manifests.mjs` | 固定物态变化双资源流程，不是通用单题打包器 |
| `scripts/local-physics-media.mts` | 隔离本地预览工具，不是正式线上上传工具或服务地址 |

现有物理注册只接受匹配 `physics-8[ab]-两位数字` 的单元、规范 `phy-` 节点、公共 `choice/fill` 题，拒绝 `sourcePhoto/studentId` 题；每份为不超过 25 MiB 的 HTML。它不提供任意初中年级、多题同节点、私有题、计算/实验/作图题、单份 solution 或 MP4 的通用逐题能力。**不要伪造 nodeId、创建空 concept、篡改题型或扩大白名单来绕过这些限制。**

现有知识点路由在 `cloudflare/src/index.ts`：

```text
POST /api/admin/physics-media
PUT  /api/admin/physics-media/:id/concept|solution
POST /api/admin/physics-media/:id/publish
POST /api/physics-media/lookup
POST /api/physics-media/:id/attempt
GET  /api/physics-media/:id/concept|solution
```

调用时阅读实际参数、认证和返回值；最后一项的学生和内容版本等参数以源码为准。这些是 Growing 的路由；NumaAI `http://127.0.0.1:6880` 是管理平台，不能用作学生媒体存储或臆测的 Growing API 根地址。

## 通用逐题接入要求

用户仅要求建技能或制作成品时，记录能力缺口，不自行扩展后台。用户要求制作并接入时，在已授权范围内实施必要适配；先按下面契约设计、测试并完成本地接入。线上部署按用户授权范围处理，未部署如实报告。

1. **身份**：服务端使用 `subject + scope + owner（私有题）+ source + questionId + contentHash + mediaType` 关联，知识点仅作分类。真实题库与专项训练同源题保留同一身份；变式、修改题与同名异题不能误合并。错题入口从原题解析身份，不用学生草稿、选项打乱后的展示对象计算指纹。
2. **版本**：复用现有物理指纹时核对它覆盖的题干、选项、答案、解析、图形和 `mediaFigureHashes/mediaRevision`；外部图内容变化必须更新真实文件哈希。新题型所需评分规则/小问若当前算法不覆盖，显式升级版本并测试，不能静默漏掉。纯展示变化只更新成品哈希，题意变化不得复用旧解锁和旧视频。
3. **资源**：通用逐题媒体应允许单份 solution；知识点 concept/solution 保留原合同。按服务端实际支持格式打包，独立私有媒体存储，上传验证长度、SHA256、类型，再原子发布关联；一个节点下多题不可互相停用。未收到发布回执和读取校验前不得标 ready。
4. **判定**：执行物理“答对或第二次有效错误当次解锁”，服务端核验学生/家长可访问的账号范围及当前题版本。计算、作图、实验题等待正式批改，待复核不能累计错次；请求重放、重复最近草稿、并发/乱序回调不能重复计次或串题。不得相信前端传来的 `correct/unlocked`。
5. **历史**：保持旧题、旧成绩、原错题次数和已有有效解锁状态，按真实学生与题版本迁移。既有数学媒体、知识点视频规则不受逐题适配影响；公开媒体可复用但每个学生的作答状态独立。
6. **按需观看**：题库/专项训练列表与详情初始只查轻量元数据，问号增加“视频”标识；解锁后用户点击才下载主体。尚无成品不显示空按钮；资源失败提示重试，不触发模型制作。外部资源鉴权、缓存、Range 与沙盒策略必须实测。
7. **防泄露**：未解锁请求主体、字幕、音频、缩略图或直链均不能得到答案；离线包、预取缓存和公开静态目录不能绕过门禁。源题完整解析不塞入未授权元数据。媒体与字体不加入 APK 或全站更新整包。
8. **恢复**：按身份/内容版本/成品哈希查重；失败保留本地成品及回执，重试未完成阶段。并发发布不能旧覆盖新。后台已存、学生入口已接入、本地验证、线上已部署分开记录。

## 接入验收场景

使用隔离测试学生和数据，运行相关后端测试、前端真实构建和真实浏览器检查；源码字符串断言不能替代行为验证。

- 同一知识点两道不同题同时 ready，各自加载正确视频；跨真题、专项训练和错题入口能复用同源题，变式题不误复用。
- 首答对、第二次有效错立即解锁；首错仍锁、空白/最近草稿重复/请求重放不增错，主观题待批改不增错。
- 锁定直链取不到主体；私有题跨账号不可见；家长/学生权限符合现有关系；切账号、切题、退出后旧音频停止。
- 更新题干/必要题图/答案后旧关联与旧权限失效；已答对/两错的兼容记录迁移不丢成绩。
- 初始化无媒体主体下载，无生成服务/TTS 调用；解锁后点击播放，手机布局、暂停、跳转、静音与其他朗读互斥有效。
- 上传中断、大小/哈希错误、存储缺失和读取失败可诊断重试；未完成上传无 ready 标记，并发发布不回退。

未补齐通用接口时，合格本地视频可记 `verified-local`，需要接入的题记 `pending-integration` 并列出缺口；不能上传到现有知识点接口造成覆盖后宣称完成。
