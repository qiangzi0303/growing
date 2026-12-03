# 资源增量更新：实施与验收记录

验收快照时间：2026-12-03 10:32（UTC+08:00）。以下记录上线前的本地开发、构建和验证，当时没有提交、推送或部署。后续实际发布结果以项目根 `.nmai/releases/state.json` 和对应发布报告为准。

## 已实现

- Android 保留完整离线底包，以 SHA-256 复用未变化的文件；校验独立 RSA 签名、外壳契约和 APK 版本范围后下载。
- 当前进程固定同一资源快照，下次冷启动启用；缺失或已删除文件不会回退到另一版同名资源。保留上一版及底包恢复能力，连续两次未通过启动健康检查会回退并隔离故障版本。
- 默认非计费 Wi-Fi 自动下载，其他网络需用户同意。检查、下载和恢复与 APK 更新提示协调；恢复校验和资源清理在后台执行，账号、成绩和草稿不在资源清理目录内。
- Worker 提供独立资源发布、验签、完整性检查及下载接口；R2 保存不可变对象，D1 保存版本目录，保留旧 APK 分发接口。
- 发布入口默认 `auto`，普通资源更新使用独立 CI，原生或冻结初始化脚本变化使用完整 APK 流程。正式私钥仅由 CI Secret 提供，本机只下载小型签名清单验证结果。
- 网站、APK 和资源 CI 共用文本 CRLF→LF 的生成规则，二进制字节保持不变；原始资源文件不因规范化被重写。仍严格比对实际产物哈希。
- 已补入 Android CI 的页面健康检测测试与 4 项设备生命周期测试。快速发布沿用显式跳过测试的既有约定。

## 已完成验证

日志均位于项目根 `.nmai/tmp/resource-updates/`，不是 `growing/.nmai/`。

| 验证 | 结果与证据 |
| --- | --- |
| Android 实际编译与调试 APK | `assembleDebug`、单元测试编译、Android instrumentation 编译完成，见 `integration/android-resumed-final.log` |
| JVM 完整测试 | 7 个测试类、47 项全部通过，见 `integration/junit-all-final.log`。使用 Gradle 编译后的真实类运行 JUnitCore；Windows 中文路径导致 Gradle 原测试进程的参数文件启动失败，未将该失败称为通过 |
| APK 实际内容 | 3543 个资产文件逐项核对；底包清单覆盖 3534 个普通资源，见 `integration/debug-apk-verification.json`。验证的是调试包，不是正式签名发行包 |
| 跨产物字节一致性 | 重建本地网站课堂 staging 后，APK 3543 个文件、Android staging 3543 个文件、Worker 课堂目录 3540 个文件全部匹配规范字节，零差异；见 `integration/bytes-evidence.json`。不代表已部署或已运行完整远端 Web CI |
| 发布工具 | 资源构建/CI 20 项、发布协调 25 项、旧 APK 工具 4 项通过；见 `protocol-final/python-tests.log`、`bytes-finish/release-tests.log`、`bytes-finish/apk-tests.log` |
| Worker 行为 | 资源接口原 14 项通过，包含 3500 对象分页校验；新增时间协议的 54 项测试及子用例通过；旧 APK 接口 9 项通过。分别见 `pipeline-finish/server-final.log`、`protocol-final/worker-after.log`、`integration/apk-endpoints-final.log` |
| 页面就绪探测 | 实际执行传给 WebView 的 JavaScript，9 项通过，见 `integration/resource-health.log`；这不替代设备测试 |
| TypeScript 与跨语言协议 | TypeScript 检查通过；Python 签名与 Java 验签互通记录见 `android/interop-result.log`。三方时间格式统一为明确时区、有效日期，拒绝无时区日期、闰秒和无效日期 |
| Android Lint | `lintRelease` 最终 BUILD SUCCESSFUL，0 errors、8 warnings，见 `integration/android-lint-bounded.log`；未禁用 Lint 规则或放宽错误门槛 |

独立规格／质量复核未发现新的重要源码阻塞，报告见 `review-final/report.md`。报告中的旧网站目录换行差异已由上述后续重建和逐文件核对关闭；保留原报告及原证据，未覆盖历史检查结果。

Android Lint 首次离线执行缺少 lint-gradle 依赖，首次在线补依赖又出现下载停滞；之后设置明确网络超时、补齐依赖并完成检查，最终通过。独立报告中这项环境验证缺口也已关闭，原失败日志保留。

## 尚未完成的生产与设备验收

在上述验收快照时间，`app/src/main/assets/resource-update-config.json` 为 `enabled:false`、公钥集合为空，当时用户尚不会通过这套新增机制收到资源更新；这不是对后续发布配置的实时描述。

正式启用仍需配置本项目 R2 bucket 与 `RESOURCE_FILES` 绑定、执行 D1 迁移、配置 Worker 公钥和发布凭据，以及 GitHub CI 签名 Secret；然后发布并安装第一个支持资源更新的正式签名 APK。

本机没有已连接的验收设备或可运行模拟器（当前本地 SDK 未安装 platform-tools/emulator），未执行真实设备的冷启动、断网、杀进程、覆盖安装、回退和答题数据保留验收。4 项新增设备测试目前仅编译通过，远端 CI 也未实际触发。正式推广前，应按方案在试运行分支完成一次增量更新与一次回退，并记录实际下载量。

R2 对象完整性检查有分页上限（128 页）；对象库增长到该边界时发布会明确失败，需要先维护存储目录。公开资源当前按原始字节分发，下载体积以实际统计为准，不预先承诺压缩倍率或发布时间。

操作说明：[一键发布](one-click-release.md)。原始设计：[资源更新方案](resource-updates-plan.md)。
