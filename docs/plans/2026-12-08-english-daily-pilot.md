# Unit 6 英语每日一练课堂接入

已在英语 Unit 6 的“应用练习”后增加“每日一练”按钮，沿用数学每日一练的计时、交卷、番茄反馈、历史和打印流程。

本地入口：http://127.0.0.1:8797/app-design/english-course.html?unit=english-8a-06&daily=1

## 范围与规则

- 仅开放 `english-8a-06`。第一套沿用已复核的 Unit 6 试点卷，另有一套内容不同的核准备用卷。
- 四板块共20小题、10分：10词默写2分、4空语法2分、2题表达2分、4题阅读4分。
- 英语使用键盘输入，备用阅读使用选择按钮。默写答案不在后续题面和选项中直接出现。
- 点击开始才计时；15分钟提醒，20分钟自动交卷。切换课堂工具或刷新保留时间、答案和题目快照。
- 交卷后答案锁定，统一批改。客观题和已核准等价表达本地判断；其他表达通过现有课堂 AI 接口评阅。
- 批改失败、结果不完整或待复核时不计错，不发番茄；重试保留已完成小题。全部批改并保存成功后，全部正确为好番茄，否则为坏番茄。
- 最新轮次严格低于6分可重新选题；新一轮先保存为待开始，旧轮次答案、题目和结果保留。恰好6分不可重选。
- 当前共2套题组，备用卷用尽明确提示，不虚构新题或覆盖历史。首轮与低分重练已覆盖，未实现无限或跨日不重复题池。
- 打印输出当前题组的空白A4卷，不包含已填写答案、成绩或解析。

## 实现位置

- `learning-ui/src/EnglishDailyPractice.vue`：在线答题、计时提醒、结果、历史、打印。
- `learning-ui/src/english-daily-practice.js`：英语小题批改、题组验证和备用题选择。
- `learning-ui/src/english-daily-unit6.json`：两套题组、评分标准、题源与原题快照。
- `learning-ui/src/math-daily-practice.js`：共享状态机增加可注入的题组校验和评分，默认数学/物理行为保留。
- `app/src/main/assets/web/app-design/student-english-course.js`、`learning-ui/src/StudentEnglishCourse.vue`：单元级入口、URL恢复与账号上下文。

记录使用课堂提供的账号保护 storage，独立键为 `growing-english-daily-v1:english-8a-06`。直接本地打开时保存于该浏览器的 localStorage；没有新增跨设备同步服务，也不写入原七次默写或普通应用练习的成绩。

## 验证结果

2026-12-08 本机验证通过：

- `scripts/build-learning-ui.mjs` 实际生产构建及资源同步成功；没有执行线上发布、APK打包或Git提交。
- 96项不同的针对性测试通过：共享数学/物理/英语引擎41项、英语控制器54项、真实编译的英语Vue组件交互1项。之后对英语引擎及组件11项复测通过。
- 实际8797课堂：按钮导航、`daily=1`刷新恢复、输入草稿、计时保留、10/10满分与锁定、20条小题反馈、其他单元隔离通过。
- 低分换题、新轮次刷新恢复、历史禁止再次生成、选择取消、备用卷耗尽保留两轮记录通过。
- 15分钟提醒、20分钟自动交卷通过。计时验证在独立测试浏览器中调整存档开始时间后刷新，不影响真实学习记录。
- 真实AI调用一次成功：以非预置措辞 `Yesterday afternoon, the children built snowmen in the park.` 作答，正确按题意获得满分；接口使用 `json_object`。
- 桌面1440px、手机390px实页检查通过，手机无横向溢出；数学原每日一练入口仍可打开。
- 两套题组均输出1页A4，空白卷不泄露作答；已实际查看PDF渲染图。初版打印受全站段落行高影响，已对打印段落明确行高并调整间距，保持11pt正文。

测试脚本与证据位于项目 `.nmai/tmp/english-daily-unit6/`：

- `classroom-verification.json`、`classroom-browser.log`：真实浏览器检查结果。
- `classroom-desktop.png`、`classroom-mobile.png`、`classroom-retry-mobile.png`：页面截图。
- `classroom-graded.png`、`classroom-real-ai.png`：批改结果。
- `classroom-print-initial.pdf`、`classroom-print-retry.pdf` 及对应第1页PNG：打印验证。
- `model-tests.log`、`controller-tests.log`、`english-final-tests.log`、`classroom-build.log`：测试与构建记录。

所有浏览器验收使用独立测试会话。云端账号及APK内实际运行未验证；AI服务异常、存储失败、并发页面与账号变更的保护由针对性自动测试覆盖。
