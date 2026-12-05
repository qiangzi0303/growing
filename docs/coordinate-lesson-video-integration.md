# 平面直角坐标系知识点视频接入

2026-12-05：已接入本地课堂并同步静态资源，未上传后台、未部署线上、未打包 APK。

本地入口：<http://127.0.0.1:8797/app-design/math-course.html?chapter=math-8a-04&node=coordinates>

## 范围和学习流程

仅对 `math-8a-04` 的 `coordinates / quadrants / translation / reflection` 四节点启用已确认的白板配音视频（内容版本 `20261205-video-v1`）。其他数学单元及物理课堂保持各自原有主讲。

讲解页先显示知识要点，再显示视频，随后可进入闭卷复述和应用练习。支持直接进入复述或练习，不要求看满视频。原概念、步骤、例题和易错点全部直接显示在视频上方，不折叠。该单元主讲区不再展示旧拖点交互和重复“小鸭讲课”按钮。

点击“打开视频讲解”才请求本节点媒体。视频使用隔离 iframe，含中文配音、字幕、进度、倍速、段落跳转和全屏；去掉独立课件中的四课导航。进入其他步骤、切换节点或离开课堂会销毁播放器；页面隐藏或小鸭开始讲课会暂停。加载失败可重试，文字与练习仍可使用。

播放不提交成绩，也不自动标记已读或掌握。“开始复述”继续调用原学习记录流程，只将本次学习记录的展示文案改为“视频讲解”。未新增观看时长门槛或续播记录。

## 文件与构建

- 原批准视频：项目根 `数学/知识点视频/math-8a-04/`，保留原成品及验收记录。
- 适配脚本：`scripts/prepare-math-lesson-videos.mjs`，校验原视频清单 SHA-256，移除重复导航、添加课堂播放消息与自适应高度，生成四个嵌入版 HTML。
- 映射：`learning-ui/src/math-lesson-video-catalog.json`，使用单元、知识点、版本关联，记录每课成品哈希。
- 播放组件：`learning-ui/src/MathLessonVideo.vue`。
- 课堂挂载：`learning-ui/src/StudentMathCourse.vue`。
- 静态资源：`app/src/main/assets/web/app-design/math-lesson-videos/math-8a-04/20261205-video-v1/`。
- `scripts/build-learning-ui.mjs` 沿用原构建方式，将嵌入媒体同步至本地预览副本与 Worker 静态目录；没有新增后台媒体接口。

从项目根执行（使用已安装 Node/Python）：

```text
node growing/scripts/prepare-math-lesson-videos.mjs
node growing/scripts/build-learning-ui.mjs
python growing/scripts/start-local-course.py
python growing/scripts/check-math-lesson-videos.py
```

准备脚本需要项目根中已批准的视频源；普通 UI 构建直接使用已生成的嵌入资源。

## 验证

- Vite 实际编译及静态同步通过；三个输出目录的四课哈希一致。
- 真实课堂浏览器 15 项检查通过，页面脚本错误为 0：四课播放/暂停、倍速、段落跳转、音频互斥、播放中退出、加载中切课取消、失败重试、全屏、自由切换学习步骤、草稿刷新保留、非目标单元隔离。
- 实际查看桌面、390px 手机和手机横屏全屏截图；没有横向溢出或播放器裁切。手机观看板书建议横屏全屏。
- 浏览器使用独立存储，阻断外部网络请求，没有调用真实 AI 批改或更改学生成绩。
- 现有组件、课堂控制器、奖励及番茄任务回归：55 项中 46 项通过、9 项失败。对照撤去本次控制器文案变更的隔离基线，同样出现这 9 项失败（54 项中 45 项通过；另 1 项 Vue 组件检查在本次版本通过）。失败涉及既有题量/番茄任务/奖励断言，不是本次新增；未修改相关业务或放宽测试。

本轮证据保存在项目根 `.nmai/tmp/math-video-integration/`：`report.json`、`desktop.png`、`mobile.png`、`mobile-fullscreen.png`、`build.log`、`regression-bounded.log` 和 `baseline-regression.log`。测试进程用 `--test-force-exit` 避免旧失败用例遗留计时器阻塞退出。

## 知识要点常显后的缓存修复

2026-12-05：针对仍显示“视频下方折叠区”的反馈，发现数学入口未更新资源版本，以及小鸭控件会并行加载另一旧缓存键的 UI 包。数学课堂现在将入口、控制器、界面 JS/CSS 标记为 `mathLesson=20261205-notes-above-1`；小鸭控件共用课堂的 UI 加载 Promise，课堂也不再直接复用可能残留的旧全局 UI。构建同步保留这些版本参数。

真实浏览器检查注入旧 UI 对象，再进入课堂及普通刷新，两次均显示四课知识要点常显且位于视频上方；资源请求无旧缓存键、无页面错误。证据：`cache-check.json` 和 `cache-fixed.png`。页面加载的 25 项测试通过；小鸭控件 6 项测试在 `growing/learning-ui` 工作目录下通过（最初从项目根运行因 Vite 找不到包名失败，改正运行目录后通过）。本次仍仅更新本地，未部署线上。
