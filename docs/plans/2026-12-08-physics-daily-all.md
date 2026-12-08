# 物理全单元每日一练接入记录

日期：2026-12-08。范围：现有物理5单元、40知识点；按单元并行制作，主Agent统一接入和验收。

## 结果与入口

全部40知识点已接入“每日一练”TAB，共78套、312题次。每套4题10分，依次为基础选择2分、基础填空2分、基础解答2分、提高解答4分；沿用15分钟提醒、20分钟自动交卷、统一批改、番茄反馈及单页A4打印。

| 单元 | 知识点 | 可用套数 | 本机入口 |
| --- | ---: | ---: | --- |
| 声现象 | 8 | 16 | [打开](http://127.0.0.1:8797/app-design/physics-course.html?chapter=physics-8a-01&node=phy-source&daily=1) |
| 光现象 | 7 | 14 | [打开](http://127.0.0.1:8797/app-design/physics-course.html?chapter=physics-8a-02&node=phy-spectrum&daily=1) |
| 光的折射、透镜 | 10 | 18 | [打开](http://127.0.0.1:8797/app-design/physics-course.html?chapter=physics-8a-03&node=phy-refraction&daily=1) |
| 物态变化 | 8 | 16 | [打开](http://127.0.0.1:8797/app-design/physics-course.html?chapter=physics-8a-04&node=phy-temperature&daily=1) |
| 物体的运动 | 7 | 14 | [打开](http://127.0.0.1:8797/app-design/physics-course.html?chapter=physics-8a-05&node=phy-length&daily=1) |

38个知识点各有首轮及一轮重练；“望远镜与显微镜”及“不可见光”各有一套。当前配置池不足以提供这两个知识点的完整第二套，耗尽会提示，保留原成绩，不重复抽题。套数表示配置支持的完整轮次，不是每天自动无限换题；重练仍须最新轮次全部批改有效且总分严格低于6分。

按用户最新指示，直接取用已整理、已核验的题库及专题训练，不将回查原卷或重复逐题复核作为接入前提。保留原题ID、来源、版本、指纹、源题快照；摘选或转手写分析保留说明及对应评分。此前并行任务已做的审查记录予以保留，不再追加重复审查。

## 实现

- `learning-ui/src/physics-daily-catalog-01.js`至`05.js`：五单元39个新增节点配置。原刻度尺节点继续使用已有试点。
- `learning-ui/src/physics-daily-selector.js`：源库资格及配置检查、快照、按源ID和规范化题干去重、题池耗尽。
- `learning-ui/src/physics-daily-all.js`：按真实学科/单元/知识点路由首轮及重选。
- `learning-ui/src/MathDailyPractice.vue`：物理分支传入真实context，复用现有题干填空、手写、批改和打印组件。
- `app/src/main/assets/web/app-design/student-math-course.js`：40个物理节点上下文及独立存储键。沿用现有多节点实例持久挂载机制。
- 新节点键为`growing-physics-daily-v1:<unitId>:<nodeId>`；刻度尺保留`growing-physics-daily-pilot-v1:physics-8a-05:phy-length`，兼容原记录。
- 技能接入参考已更新并重载成功，BackSys返回`code:0,isOk:true`。

## 验证结果

所有测试均在隔离浏览器存储或测试数据中执行。

1. **构建通过**：`node growing/scripts/build-learning-ui.mjs`退出码0，同步本地静态资源；未发布。
2. **117项针对性测试通过**：核心/选择器/控制器/原试点75项，40节点题组目录及编译组件42项。覆盖题型分值、来源和快照、历史去重、原试点兼容、上下文和存储隔离等。
3. **全量浏览器检查通过**：40知识点、78套，真实页面四题ID正确；开始作答、空卷统一交卷、0分重选、新轮次待开始、刷新保留及最后题池耗尽均通过。无页面运行错误。
4. **全量打印及窄屏检查通过**：78套均导出真实PDF并渲染PNG，全部A4一页；题号与首行位置检查通过，图片均加载成功，390px手机无横向溢出。每套均保存1440px桌面和390px手机截图。
5. **视觉抽查**：实际查看声音首轮、平面镜重练、折射重练、温度时间图像两套、透镜实验首轮、刻度尺重练的打印PNG；查看光的色彩及光学仪器手机长页、速度桌面页。检查题图、文字、作答留白及长内容排布。其余页面完成自动布局检查和截图存档，未逐张人工视觉检查。
6. **真实AI抽测通过**：五单元各一节点，共6次真实请求，学科、单元、知识点均正确。前四个节点仅选择题答对，各2分；速度节点第一题正确、第三题只手写`30m/s`未写换算过程，第三题得1/2分，总3/10分。证明该样例保留结果分、不给缺失步骤分；不代表全部题目已逐题AI验证。
7. **跨节点行为通过**：选择可取消及切换；离开声音节点进入另一节点题组正确，返回及刷新保持原答案、同一轮次和计时起点。

## 验证文件

项目根`.nmai/tmp/physics-daily-all/`：

- `sets.json`：40节点完整首轮及重练快照、源ID、可用轮次和耗尽结果。
- `core-tests.log`、`catalog-tests.log`、`collection.log`、`build.log`。
- `browser-all.log`、`browser-results.json`：最终汇总`nodes:40,rounds:78,issues:[]`。
- `pages/`：78份PDF、打印渲染PNG及每套桌面/手机截图。
- `real-ai-results.json`、`real-ai.log`、`real-ai-speed-original.png`及五节点结果截图。
- `node-switch.json`、`node-switch.log`、`node-switch.png`。
- `unit-01`至`unit-05`：并行任务独立交付记录；物态变化原缺口已由主Agent补齐，文件顶部有补充说明。

## 边界

记录使用现有账号隔离的本机浏览器存储，不承诺云同步。纸质作答不会自动进入系统。此次为本地接入，未上线、未打APK、未提交Git；原暂停的视频任务保持暂停。
