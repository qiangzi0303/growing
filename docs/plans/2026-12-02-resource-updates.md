# 资源增量更新实施清单

基于已批准的 ../resource-updates-plan.md。本轮开发与验证，不自动推广到生产。

## 共享协议（实现与测试必须一致）

- 清单 UTF-8 原始字节，schemaVersion:1，resourceVersion 为正安全整数，shellContract:1，minApkVersionCode 为正整数，可选 maxApkVersionCode，keyId、commit、createdAt、notes，files 数组：{path,sha256,sizeBytes}。
- path 相对 APK assets 目录，普通资源必须在 web/ 内。禁止重复路径、路径穿越、反斜杠、控制字符。冻结路径：web/cloud/{sync-core.js,pomodoro-sync.js,trial-question-manifest.js,trial-question-reset.js,trial-question-client.js,cloud-agent.js}。非 web/ 路径均随 APK。
- RSA SHA256withRSA (PKCS#1 v1.5)，公钥 SPKI DER base64，独立 .sig 文件存原始签名字节。签名覆盖原始 .json 字节。
- GET /updates/resources/latest?shellContract=1&apkVersionCode=N&channel=stable 返回 {resourceVersion,manifestUrl,signatureUrl}（同源绝对路径），无兼容版本 204。
- GET /updates/resources/manifests/<version>.json 与 .sig；GET /updates/resources/files/<sha256>。正文默认原始资源字节，HTTP 传输压缩交由标准实现，校验解码字节。
- 发布接口 /api/resource-releases/files/<sha256> PUT 原始字节；/api/resource-releases/publish POST {manifest:原始JSON字符串,signature:签名字节base64,channel:stable或preview}。独立 RESOURCE_PUBLISH_TOKEN，X-Growing-Client:1。先上传全部对象再验签激活。版本全局唯一且不可变；各兼容分支指针不降级。
- Worker env: RESOURCE_FILES (R2), RESOURCE_PUBLISH_TOKEN, RESOURCE_PUBLIC_KEYS (JSON keyId→SPKI DER base64)。D1 新增资源目录，不改用户或 APK 表。
- APK assets/resource-update-config.json: {enabled:false,origin:"https://007yx.com",shellContract:1,channel:"stable",publicKeys:{}}。正式启用前必须配置公钥、R2及凭据；不得伪造配置。assets/resource-base-manifest.json 用同一普通资源 files 列表描述底包。
- 限额：单文件 25 MiB，资源集合 512 MiB，最多 10000 文件，清单 4 MiB，签名 1024 字节。允许空文件但入口 web/app-design/index.html 和 web/cloud/index.html 必须存在且非空。

## 工作包

1. 客户端核心：先写清单、签名、资源存储、下载/回退测试；实现 ResourceManifest/ResourceStore/ResourceUpdater。同进程所有 WebView 固定同一资源快照，冷启动激活；下载失败保留旧版，失败版本隔离，严格404删除语义；版本与学习数据分离。
2. 服务端：先写 Miniflare 行为测试；实现 R2 上传/下载、验签、D1 不可变目录与兼容分支、公开清单和回退语义；缺配置返回明确503，不影响旧APK端点。
3. 构建发布：先写 Python 行为测试；生成底包清单、签名发布包、差异分类、auto/resources/full 发布分流及 GitHub 按需APK构建；冻结脚本变化必须full，未知变化保守分类。无配置时不激活动态更新。
4. 主代理集成：MainActivity 生命周期、固定版本加载、启动握手/原生恢复入口、Wi-Fi策略、APK更新协调与 Gradle底包生成。保护已有 course-duck.js 用户改动。
5. 验证：Android实际编译及单元测试；TypeScript与资源端点行为测试；Python发布测试；跨语言清单签名互通；可用设备/模拟器验证冷启动、离线、回退。无实际设备能力时明确记录未验证范围。
6. 两阶段复核：独立规格复核、代码质量复核；修复重要发现后更新验收记录。不要擅自提交、推送或改线上指针。
