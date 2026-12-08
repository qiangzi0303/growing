# 一键发布中的知识点视频与强化讲解

双击项目根目录 `一键提交发布.bat`，沿用原有代码提交、网站部署及按需APK发布流程，自动增加媒体发现、课堂目录更新、独立R2四路并行上传和启用，不再下载整文件复核。

**本说明描述已实现的发布流程，不表示执行文档时已经上线。** 首次运行会发布新的媒体上传接口，并通过现有Wrangler登录自动配置专用`MEDIA_PUBLISH_TOKEN`。不需要保持浏览器管理员登录，也不读取浏览器Cookie。

## 自动发现范围

| 类型 | 持久目录与验收条件 |
| --- | --- |
| 数学习题视频/交互 | `数学/题目讲解/**/manifest.json`，具备identity、entry、大小和SHA256，math/browser/portable均为passed，状态为pending-upload、uploaded或ready |
| 数学知识点视频 | `数学/知识点视频/**/manifest*.json`，具备unitId/version/lessons；单节verified，或整批local-verified-pending-integration，且文件大小/哈希匹配 |
| 物理知识点讲练 | `物理/知识点视频/**/packaged/manifest.json`，同版本目录verification.json或旧格式delivery-verification.json标记verified-local，concept和solution完整 |
| 物理独立题精讲 | `物理/题目讲解/**/manifest.json`标记verified-local，含artifact和uploadManifest；旧物态变化包兼容同成品目录upload.json |

路径相对外层项目根目录，不是`growing/`。沿用现有制作、打包技能即可自动发现，新增批次不必手动改发布脚本。脚本不会生成视频、调用模型/TTS或把草稿当作成品。

知识点课堂目录会在构建前从合格清单更新。新增数学知识点从鉴权的`/api/lesson-media/:hash`按需读取；物理沿用现有讲练及题目媒体接口。新增成品上传独立媒体存储，不复制进APK或整站资源更新包；之前已存在的坐标系静态文件不在本次自动删除范围。

## 增量、版本和续传

1. 发布前检查全部合格文件的存在、SHA256及大小；题目版本与当前本地题库不匹配时跳过并写明原因。私人题目不进入此公共媒体发布通道。
2. 注册/查重沿用现有后端身份规则。已上传文件核对大小和SHA256元数据后复用，即使没有本地回执也不下载整文件。
3. 新文件上传并通过服务器哈希检查后启用关联，不再下载复核。网络中断及临时服务错误，每个请求最多尝试4次，按2、4、8秒间隔重试；鉴权、文件冲突和哈希校验错误不自动重试。重试耗尽则停止，已有已发布版本继续按原规则使用，未完成步骤下次重跑续传。
4. 即使Git提交没有变化，也会执行媒体扫描和发布，外层新成品不会因“代码已经发布”而漏掉。
5. 同一题目/节点存在多个被标记为合格的冲突版本时停止，不按文件时间猜测哪个应上线。可将明确被替代的旧清单设置`release: false`；旧文件仍保留。
6. 配套题复用已有知识点精讲，不重复上传为独立题。生成中、待验收、停用、题目版本不匹配的内容不会算作发布成功。

媒体身份按后台现有规则验证；学生端的账号权限和数学/物理解锁门槛不变。专用凭据仅允许公共媒体注册、上传、校验和启用，不允许账号管理、修改成绩或发布私人题目。

## 状态与诊断

一键发布默认使用4路并行媒体上传，跳过重复扫描和上传后的整文件下载校验；双击、带参数调用及直接运行 `growing/release.bat` 均采用此流程。无需额外传 `--fast-media`，旧命令仍兼容该参数。仍根据后台元数据跳过已有文件，并保留上传接口的文件哈希检查。快速上传回执记录uploadedFiles/uploadedAt，保留历史verifiedAt回执，不冒充本次读回验证。底层媒体工具的 `--publish` 仅用于手工完整读回诊断，一键发布不再调用它。

- `.nmai/releases/media/plan.json`：本次准备的清单、指纹、跳过原因。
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
