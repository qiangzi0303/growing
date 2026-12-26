# 一键提交发布

在项目根目录 `D:\成长\初二英语` 双击 **一键提交发布.bat** 即可。窗口会保留执行结果，完成后按任意键关闭。

默认会把 `growing` 仓库内所有未忽略的改动一起提交，提交说明自动带本地时间。请先保存文件，发布期间不要继续修改源码。

双击默认沿用快速发布：自动选择发布范围，跳过本机及 CI 全量测试和 Android 模拟器；仍执行生产构建、TypeScript CI 检查、签名、资源完整性与公开下载校验。根目录批处理固定调用正式的 `growing/release.bat` 和 `scripts/release.py`，不依赖 `.nmai/tmp` 中的临时恢复脚本，也不固定某个提交或版本号。

## 资源增量发布模式

知识点视频和题目讲解采用显式待发布队列：成品验收后用`media-release.mts --enqueue <manifest路径>`登记新增或修改包。所有一键发布入口只处理队列；历史已发布文件不扫描、不重新哈希、不重复统计，也不逐项请求远端。无媒体变化立即跳过；新增项仍4路并行上传，不下载整文件复核。原有`--fast-media`参数兼容。详见`media-release.md`。

日常发布和“发布上线”默认使用 `--mode auto`。程序在构建前、构建后各判断一次，以构建后的结果为准。不要为同步网页和 APP 内容手动指定 `--mode full`。

| 变更范围 | 自动发布方式 |
| --- | --- |
| 内嵌 HTML、CSS、JS、Vue、课程、题库、图片、音视频、已登记的前端生成脚本和数据源 | `resources`，部署网站并发布签名增量资源，保留 APK 版本 |
| 仅后台接口、数据库迁移、管理端源码 | `web`，仅部署网站和服务 |
| 仅文档、测试、已登记的发布工具 | `none`，不触发网站或 APK 构建发布 |
| Android 原生代码、权限、签名公钥与外壳配置、冻结初始化脚本、未知路径或首次无发布记录 | `full`，生成签名 APK |

页面与后台一起修改时走 `resources`。只改一个 HTML 时，已安装兼容版本的 APP 可复用未变化的文件，仅需获取新清单、签名和缺少的内容。原生或冻结文件的改动优先，重命名也检查原路径。新增生成脚本先确认输出范围，再登记到 `scripts/resource_release.py`。

- `--mode full`：保留完整网站和固定签名 APK 发布，首次安装资源更新外壳使用此模式。
- `--mode resources`：只接受兼容资源变更；出现原生或仅后端变更时明确拒绝，不能用该参数绕过外壳升级。
- 未配置或尚未启用资源更新时，auto 遇到资源变更会提示先配置服务或明确使用 `--mode full`，不会把未生效资源当成发布成功。
- 资源发布不启动 Android CI，不生成、不下载完整 APK。Android 工作流取消所有 push 自动构建，只在发布协调器选择 full 后调用 `workflow_dispatch`；仍可在 GitHub 手动触发完整包。
- `resource-update-config.json` 的 `enabled` 开关、公钥以及 R2/CI 配置共同控制启用状态。首次启用需发布支持资源更新的完整 APK，旧 APK 继续使用完整包升级。

首次启用前配置 `RESOURCE_FILES` R2 绑定、D1 资源目录和 Worker 的 `RESOURCE_PUBLIC_KEYS`、`RESOURCE_PUBLISH_TOKEN`；APK 的 `resource-update-config.json` 配置同一公钥集合、origin、shellContract 与 channel。签名使用独立 RSA 私钥，不复用或导出 APK 签名私钥。

正式资源签名与上传由 `resource-release.yml` 在 CI 完成。GitHub Secrets 配置 `RESOURCE_SIGNING_PRIVATE_KEY` 和 `RESOURCE_PUBLISH_TOKEN`；发布机无需持有这两项，只可用 `RESOURCE_SIGNING_KEY_ID` 选择公开 keyId。CI 检查私钥与已提交客户端公钥一致，临时私钥仅写入 runner 临时目录并在结束后清理。`--check --offline` 检查公开配置，在线预检检查所需 Secret 名称，不读取 Secret 内容。

资源版本默认使用 UTC 毫秒时间作为正安全整数，并在 `.nmai/releases/state.json` 保存；同次失败重试复用原版本及签名包，不能重新生成同版本内容。需要人工协调多发布机时可用 `--resource-version N`；服务端最终拒绝冲突或降级。`--min-apk N` 可明确兼容下限，默认使用最近已知完整包版本；外壳破坏兼容变化必须提升 `shellContract`。

full 模式从对应签名 APK 提取资源。resources 模式由发布机先构建并提交网站与 APP 共享的资源，签名 CI 直接校验和打包该提交的 `app/src/main/assets`，避免跨平台重复构建 Vue 造成内容差异。资源集合 SHA-256 必须与网站部署时记录的指纹一致，否则拒绝激活。重试沿用原版本、提交时间及参数。本机仅下载并验签小型 metadata artifact，存放在 `.nmai/releases/resource-metadata/<version>/`。CI 验证上一兼容版本签名，复用已有对象，仅上传并读回核验新对象。服务器核验整个目录后激活。资源失败不改变学习记录。服务端回退用更高资源序号发布旧文件集合。

Windows 与 CI 共用 `scripts/resource_assets.py` 生成资源：明确列出的 UTF-8 文本只把 CRLF 换成 LF，二进制字节原样保留。APK 使用独立生成目录，网站 staging 和资源 CI 使用同一规则；不重写课程源文件。资源清单仍对实际生成字节计算 SHA-256，APK 校验同时核对真实 ZIP 条目，不能用换行差异绕过内容校验。

独立构建命令：`python scripts/resource_bundle.py base --assets app/src/main/assets --output <临时目录>/resource-base-manifest.json`。Gradle 自动生成 APK 底包清单，无需人工提交该生成文件。底包清单按实际文件字节计算 SHA-256，APK 发布验证再次对照包内字节，不以本机换行习惯假定一致。

完整 CLI 参数可用 `python scripts/resource_bundle.py --help` 及 `bundle --help`、`publish --help` 查看。单独 publish 要求 `--config` 指向已启用的公开客户端配置，默认发布到 preview，正式推广需显式 `--channel stable`。

## 自动执行的步骤

1. 核对 main 分支、GitHub 仓库、Cloudflare 账户、数据库与域名，检查已有凭据和 CI 签名配置。
2. 同步网站/APK 共享资源，检查内嵌凭据，执行生产构建和资源检查；完整测试模式还运行客户端、手写、课程、语音、AI、TypeScript 与 Worker 测试以及本地打包演练。
3. 自动提交、推送 main，并等待该提交对应的 Web CI；无触发记录时自动补触发。纯文档/测试提交不部署。
4. 应用尚未执行的 D1 迁移，部署网站与 Worker，保留 `007yx.com` 和旧 workers.dev 地址。
5. full 模式触发并等待同一提交的 Android CI，由 CI 沿用现有签名、生成递增版本、上传 APK 和更新清单；完整测试模式还执行覆盖升级与平板测试。resources 模式发布独立签名资源清单，web 模式只部署服务端。
6. full 模式将签名 APK 下载到 `apk\build-<构建号>`，校验包名、版本、固定证书指纹、SHA256、完整内置资源及生成底包清单，再校验两个域名的公开下载与健康接口。resources 模式校验签名资源及当前版本指针。

任一步失败立即停止，并显示日志位置。已执行的迁移和部署不会回滚；脚本不会自动重置、强制推送或重新生成签名。

## 检查与可选参数

- 双击 **仅检查发布.bat**：运行本地检查和远端只读检查，不提交、不推送、不迁移、不部署、不触发 CI。
- 无网络时：`growing\release.bat --check --offline`，只验证本机。
- 自定义提交说明：`growing\release.bat --message "feat(learning): update handwriting"`，需符合仓库 Conventional Commits 约定。
- 完整测试后发布：`一键提交发布.bat --mode auto`。根入口带参数时原样透传，不自动追加快速模式；`growing\release.bat` 无参数也保留完整测试默认值。
- CI 默认每个工作流最多等待 60 分钟；可用 `--wait-minutes 90` 调整。
- 显式快速发布：`growing\release.bat --skip-tests --message "chore(release): publish updates"`，与根入口双击相同；提交说明自动带 `[skip tests]`。

检查模式会同步生成资源、生成本地打包输出和日志；不改变线上服务。源码改动尚未保存到 Git 时，检查也可以运行。

统一后台 `console-web` 的类型检查、行为测试和生产构建已纳入发布流程；Web CI 使用固定 pnpm 版本及冻结锁文件安装，关闭安装生命周期脚本。仅允许已审核且内容指纹匹配的三份前端公开 Vite 配置进入仓库；修改这些默认配置需重新审核并更新 `scripts/release.py` 中的指纹，其他 `.env*` 和 `.dev.vars*` 仍禁止提交。

## 失败后继续

修复错误后重新双击一键文件即可。发布状态存放于 `.nmai\releases\state.json`，每次日志存放于 `.nmai\tmp\releases\时间戳`；不要随意删除状态文件。

- 推送成功而部署失败：再次运行会沿用当前提交对应的 CI 构建。
- CI 失败：本次停止；再次运行会重试 Web 任务，或为失败的 Android 构建触发一个新版本，避免覆盖已发布版本的安装包。若修改源码，则自动提交并产生新版本。
- CI 等待超时：再次运行继续等待当前提交。
- 同一提交已完整发布：重新校验已有 APK 与公开下载，不重复生成版本。
- 同时运行两个窗口：后启动的进程会停止，避免重复发布。
- 下载断线：GitHub 验收附件最多尝试四次，权限错误不重试；已完整下载的 APK 重新验签后复用，不重复拉取。
- Cloudflare 身份检查使用 `whoami --json`，资源验收使用与正式资源发布器一致的客户端标识，避免默认 Python 标识触发 1010。APK 最多分为 24 块，每块最多 22 MiB，总上限 528 MiB。解包后的应用资源总量上限为 576 MiB。超过 512 MiB 的资源需以支持新上限的完整 APK 为最低兼容版本。
- 运行期间源码发生变化：停止，先保存并结束其他编辑工作，再重新运行；不会自动忽略、丢弃或强制覆盖其他改动。

首次使用本机已有 Python、Node、Git、Git Credential Manager、Wrangler 登录和 `cloudflare\node_modules`。脚本会说明缺失项，不自动改账户或覆盖签名。依赖缺失时先在 `growing\cloudflare` 运行 `npm ci`。若 Python 路径变化，可通过环境变量 `GROWING_RELEASE_PYTHON` 指向实际的 `python.exe`。

密钥不写入批处理或仓库；GitHub 凭据来自系统凭据管理器或 `GH_TOKEN`/`GITHUB_TOKEN` 环境变量，签名与 APK 发布凭据继续由 GitHub Actions 管理。日志属于项目本地文件，请按项目内部资料保管。

脚本验证发布流程和包的一致性。真实图片 AI 评分效果、实体手写笔兼容性仍需使用实际设备单独验收。

`resource_bundle.py bundle/publish` 保留为离线测试和人工诊断工具；正式一键发布由 CI 签名，不要求发布机保存私钥。
