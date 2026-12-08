# 一键发布中的知识点视频与强化讲解

双击项目根目录 `一键提交发布.bat`，沿用代码提交、网站部署及按需APK发布流程。媒体采用待发布队列：只处理新增或修改后入队的成品，不遍历、读取、重新哈希或统计已发布媒体，不重复请求它们的远程元数据。新增媒体仍以四路并行上传，不下载整文件复核。

**本说明描述已实现的发布流程，不表示执行文档时已经上线。** 首次运行会发布新的媒体上传接口，并通过现有Wrangler登录自动配置专用`MEDIA_PUBLISH_TOKEN`。不需要保持浏览器管理员登录，也不读取浏览器Cookie。

## 成品入队范围

| 类型 | 持久目录与验收条件 |
| --- | --- |
| 数学习题视频/交互 | `数学/题目讲解/**/manifest.json`，具备identity、entry、大小和SHA256，math/browser/portable均为passed，状态为pending-upload、uploaded或ready |
| 数学知识点视频 | `数学/知识点视频/**/manifest*.json`，具备unitId/version/lessons；单节verified，或整批local-verified-pending-integration，且文件大小/哈希匹配 |
| 物理知识点讲练 | `物理/知识点视频/**/packaged/manifest.json`，同版本目录verification.json或旧格式delivery-verification.json标记verified-local，concept和solution完整 |
| 物理独立题精讲 | `物理/题目讲解/**/manifest.json`标记verified-local，含artifact和uploadManifest；旧物态变化包兼容同成品目录upload.json |

路径相对外层项目根目录，不是`growing/`。制作 Agent 在新增/修改成品验收通过后，显式登记本次 manifest；这一步只验证指定包，不扫描历史目录，不上传、不部署：

```powershell
& 'D:/AI/numa/node-v22.18.0-win-x64/node.exe' growing/cloudflare/node_modules/tsx/dist/cli.mjs growing/scripts/media-release.mts --enqueue '数学/题目讲解/<题目>/<版本>/manifest.json'
```

可以一次传多个具体 manifest 路径。不要把所有历史清单重新入队。仅复制文件到目录不会自动发布；成品修订后必须重新入队。队列快照通过身份、验收状态、当前题库版本及文件哈希校验后才落盘，修改已入队的成品必须重新验收入队。发布不自动生成视频或调用模型/TTS。

知识点课堂目录会在构建前从合格清单更新。新增数学知识点从鉴权的`/api/lesson-media/:hash`按需读取；物理沿用现有讲练及题目媒体接口。新增成品上传独立媒体存储，不复制进APK或整站资源更新包；之前已存在的坐标系静态文件不在本次自动删除范围。

## 增量、版本和续传

1. `--prepare`只读取待发布事件；队列为空立即结束，不加载旧台账内容、题库或媒体目录，也不重建课堂目录。存在增量时，用台账中的轻量元数据合并更新课堂目录；不会重新读取旧媒体。
2. 首次升级只从旧`plan.json`和匹配的成功回执迁移台账，不读取旧媒体；没有成功回执的条目保留待发布。后续每项成功即记账，重跑只处理未完成项。注册、文件元数据检查、上传和启用只针对本次增量。
3. 新文件上传并通过服务器哈希检查后启用关联，不再下载复核。网络中断及临时服务错误，每个请求最多尝试4次，按2、4、8秒间隔重试；鉴权、文件冲突和哈希校验错误不自动重试。重试耗尽则停止，已有已发布版本继续按原规则使用，未完成步骤下次重跑续传。
4. 即使Git提交没有变化，也会处理待发布队列。一个批次失败保留事件，已成功条目不会重传；仅清除本次捕获的事件，发布期间新入队内容留给下次处理。
5. 同一次入队中身份相同但文件冲突时停止。后续显式入队的修订取代旧待发布快照；删除本地文件或标记`release:false`不会自动删除线上资源，停用仍走后台现有流程。保留旧文件和回执，不根据文件时间猜测上线版本。
6. 配套题复用已有知识点精讲，不重复上传为独立题。生成中、待验收、停用、题目版本不匹配的内容不会算作发布成功。

媒体身份按后台现有规则验证；学生端的账号权限和数学/物理解锁门槛不变。专用凭据仅允许公共媒体注册、上传、校验和启用，不允许账号管理、修改成绩或发布私人题目。

## 状态与诊断

一键发布默认使用队列与4路并行上传。队列为空不访问媒体接口；有待办时也不调用全库`/status`统计。无需额外传`--fast-media`。上传接口保留文件哈希检查；快速回执不冒充读回验证。`--check`全库扫描及`--remote-check`远程统计只用于明确要求的人工诊断，一键发布不调用。

- `.nmai/releases/media/pending/`：新增或修改媒体的不可变待发布事件。
- `.nmai/releases/media/published-index.json`：成功发布的轻量元数据与指纹台账；应随项目本地发布状态备份。
- `.nmai/releases/media/plan.json`：本次增量清单、指纹及捕获的事件。
- `.nmai/releases/media/receipts.json`：按远程媒体ID保存的快速上传回执及历史读回成功回执。
- `.nmai/releases/media/report.json`：本次新增上传、复用、启用结果。
- `.nmai/releases/state.json`：总发布状态，媒体失败时保留`media_pending`。
- `.nmai/tmp/releases/<时间>/`：发布日志，媒体失败会返回非零错误码，批处理不会提示整体成功。
- `.nmai/releases/media/auth.json`：本机专用凭据，仅供发布程序使用，禁止提交、分享或打印。配置中断会复用同一凭据重试。

原有 `一键提交发布.bat --check --offline` 仍只做本地检查与构建，不提交、不部署、不创建远程凭据、不上传媒体。也可单独运行：

```powershell
& 'D:/AI/numa/node-v22.18.0-win-x64/node.exe' growing/cloudflare/node_modules/tsx/dist/cli.mjs growing/scripts/media-release.mts --check
```

此命令扫描并校验成品，生成check-plan.json，不修改课堂目录，不访问线上。`--prepare`准备正式清单及目录；实际发布由批处理安排调用`--publish-fast`，避免上传接口尚未部署时手工发布。

若上传接口返回401，核对本机凭据与Worker的MEDIA_PUBLISH_TOKEN是否一致；需要重配时保留原token，将auth.json的configured改为false，再运行一键发布。不要将凭据放进命令行参数或日志。缺失API或读取错误会明确停止，不回退到绕过鉴权的数据库写入。
