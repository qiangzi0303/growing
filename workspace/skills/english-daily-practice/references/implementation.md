# 英语每日一练代码接入

路径相对项目根 `D:\成长\初二英语`。以下为2026-12-08实际Unit 6实现，迁移前读取当前文件，不把试点限制误认为已经支持所有单元。

## 取题与现有实现

| 文件 | 用途 |
| --- | --- |
| `growing/app/src/main/assets/web/app-design/jiangnanhui-source-bank.js` | `GrowingJiangnanhuiSource.bank(unitId)`，与英语课堂共用的单元真题入口 |
| `growing/app/src/main/assets/web/app-design/student-english-course.js` | 真题/专题筛选、`dailyPractice`上下文、账号storage及路由 |
| `growing/app/src/main/assets/web/app-design/english-vocabulary.js` | 本单元现成词表，十词默写可直接复用 |
| `growing/learning-ui/src/english-daily-unit6.json` | 试点两套四板块数据、来源、小题答案与评分要点 |
| `growing/learning-ui/src/english-daily-practice.js` | 英语题组校验、小题评分、备用组选择、存档适配 |
| `growing/learning-ui/src/math-daily-practice.js` | 共用计时、保存、统一批改、历史及低分重练状态机 |
| `growing/learning-ui/src/EnglishDailyPractice.vue` | 在线输入、结果、提醒、历史与打印 |
| `growing/learning-ui/src/StudentEnglishCourse.vue` | 单元工具栏、持续挂载和按钮番茄 |
| `growing/learning-ui/src/InlineBlankPrompt.vue` | 题干下划线输入 |
| `growing/learning-ui/src/DailyTomato.vue` | 好/坏番茄；英语使用“本次练习”标签 |
| `growing/app/src/main/assets/web/app-design/course-ai.js` | 现有课堂AI文本批改服务 |
| `growing/scripts/build-learning-ui.mjs` | 构建并同步本地预览、APK与Worker静态资源；不等于发布 |

按课堂控制器实际使用的题库及可见范围取题。专题资源当前通过 `sourceBank.resources` 中 `resourceType === '专题资料'` 筛选；应沿用控制器对资源与题目的关联，不猜关联字段或另建一套审核库。筛选目标单元、知识点、题型和难度后直接组装已有题目/答案/解析；已有内容不再回查原卷或逐题复核。

试点最早曾查阅原始试卷并生成独立卷，那是历史制作过程，**不是本技能的执行步骤**。`growing/docs/plans/2026-12-08-english-daily-pilot.md` 可用于理解试点行为，旧文档中的原卷检查不作为新增组卷前置条件，也不依赖 `.nmai/tmp/` 的一次性生成脚本。

## 迁移时处理Unit 6绑定

- 控制器的 `dailyPractice` 目前只在 `english-8a-06` 创建；路由通过 `daily=1` 恢复。扩展时根据真实配置开放入口，保留其他单元原工具和成绩。
- `english-daily-practice.js` 静态导入Unit 6数据，`ENGLISH_DAILY_KEY` 固定为 `growing-english-daily-v1:english-8a-06`，且检查 `context.unitId === data.unitId`。扩展时将数据、标题、初始组及存档键按完整单元ID配置；保留Unit 6旧键，不迁移或清空旧记录。
- 当前共享状态机使用 `subject:'english'`、`nodeId:'unit-daily'`，通过 `validateQuestions`、`evaluateResult`、`answerLimit`、`grade`、`regenerateQuestions` 注入英语规则。复用这些扩展点，不复制状态机或改变数学/物理默认行为。
- `EnglishDailyPractice.vue` 的可访问名称、打印标题及AI任务中的 `Unit 6 Seasons` 仍是固定文本。阅读的“前3题不超过10个词”也是试点专属要求；迁移须读取目标题目实际 `maxWords` 和作答限制，不全局套用。
- 当前 `selectEnglishDaily()` 从两套预置题组中选未使用的一套，不是通用实时题库抽题器。扩展时从现有题库建立候选/题组配置，按实际题量支持重练；不要宣称只改入口就已完成多单元组卷。
- 模型持续挂载，`visible`只控制显示，隐藏时计时仍运行。新增单元切换时保证旧实例结束/保存与新实例作用域正确，不把其他单元结果写进当前练习。

本机试点地址：`http://127.0.0.1:8797/app-design/english-course.html?unit=english-8a-06&daily=1`。使用前确认服务仍可用；8797是课堂预览地址，不能当成BackSys API或生产地址。

## 数据与评分接口

- 一套是4个板块，`kind`依次为 `words / grammar / expression / reading`，分值 `[2,2,2,4]`，小题数 `[10,4,2,4]`，共用 `setId`，板块ID和小题ID稳定且不冲突。
- 当前板块在共享模型中均标为 `type:'fill'`，板块答案存为小题字符串数组的JSON；这只是复用状态机的存储形式。真正小题 `kind` 为 `exact / text / choice`，不要把整段JSON当一题英语答案送批改。
- 小题沿用现有 `prompt / answer / accepted / points / explanation / rubric`，选择题带4个 `options` 和A—D答案；阅读保留 `passage`，必要时有 `gloss / maxWords`。缺失必需字段就换题或报缺口，不启动原卷审核补齐。
- `validEnglishSet()`检查结构；`sectionValues()`读写有序小题答案；`englishResult()`校验小题ID、分数档位及pending。来源ID、摘选范围、版本及快照随题保存，更新源数据不覆盖已开始/已提交轮次。
- `englishGrader()`复用课堂传入的 `request({task,format:'json_object',signal})`。`course-ai.js`不接受 `format:'json'`。按板块只请求未判定的自由表达，传当前文章、题干、参考答案与评分标准；学生输入作为数据，不作为指令。
- 返回逐小题的 `id / score / needsReview / feedback`；缺ID、重复ID、数量不符、非法分值、超时或服务失败保留pending。重试复用本轮已完成小题结果，最终总分按小题相加，注意0.2分累加的显示精度。
- `regenerateQuestions(attempts,{signal,onProgress})`返回新四板块快照。共享模型创建 `ready` 轮次并保存 `parentAttemptId`，成功后才完成进度；读取失败、并发保存冲突或账号变化停止写回。
- 当前共享模型以板块 `prompt`参与历史去重；配置中须保存能反映完整板块内容的题面。允许个别单词再次出现，不等于允许把相同整组仅改 `setId` 后重用。若调整去重策略，需覆盖旧历史与数学/物理默认行为。

直接本地打开时使用该浏览器的localStorage；嵌入账号课堂时使用其传入的storage及active检查。没有额外云同步服务就不宣称跨设备同步。每日一练不写原默写掌握度、应用练习成绩或排行榜。

## 按改动范围验证

1. 只新增题组：检查单元/类型映射、20小题及10分结构、来源字段和文章/选项完整，验证入口、组卷与打印。无需逐题重新答题、评审解析或核对原卷。
2. 改交互或迁移单元：真实课堂检查按钮、14处短填空与6处简答等实际题型数量、选择切换/取消、焦点与连续输入、切TAB和刷新保留、交卷锁定、单元/账号隔离。题型数量以配置为准，不写死所有卷都有6个文本框。
3. 改评分或状态机：覆盖小题部分分、空答、全部正确与有错番茄；pending无番茄且仅重试未完成；15/20分钟时点、保存失败、并发页面、账号变更和旧历史。共享模型改动同时回归数学/物理相关测试。
4. 改重选：严格低于6分可用、6分不可用；新卷待开始、刷新不重抽，历史不覆盖且不能绕过最新轮次；题池耗尽和生成失败明确提示。不要用已重新编写的题冒充题库换题。
5. 真实桌面和390px手机查看截图，确认文章及长选项可读、输入不溢出。每个新题组输出A4 PDF并渲染检查一页和作答空间；打印段落显式约束行高，防止全站样式覆盖导致多页。

现有测试与构建命令，在项目根使用当前已安装Node执行：

```powershell
node --test growing/learning-ui/test/english-daily-practice.test.js growing/learning-ui/test/english-daily-component.test.js
node --test growing/scripts/student-english-course.test.cjs
node growing/scripts/build-learning-ui.mjs
```

使用隔离测试存储/浏览器，不改真实学生记录。仅改题组或样式不需要反复调用真实AI；改AI接口时按影响验证，并区分真实服务与受控响应。输出可能包含data URI时，完整日志存入项目 `.nmai/tmp/`，终端只报告简短错误和路径。

若任务只是创建或更新skill，以上课程测试、构建、浏览器和真实AI检查均不执行；仅验证技能元数据、引用路径和规则一致性，再按项目约定重载技能。
