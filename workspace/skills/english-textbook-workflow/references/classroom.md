# 英语课堂制作细则

在项目根执行。下文网页目录为 `growing/app/src/main/assets/web/app-design/`，组件目录为 `growing/learning-ui/src/`。准备内容时先读对应代码和[英语单元技能](../../english-course-study/skill.md)，旧文档中的点数和题量只作历史参考。

## 词条与复习

- 对照书后词表和课文逐条建映射，保留短语、词性、必会或选学标记、专名大小写及可接受词形。以完整单元 ID 和词条 ID 查找。按教材义复用词光插画，缺图按需补齐并查看，记下来源与授权。核图可解码、词义匹配、例句和搭配自然。可靠来源才录音标。
- 使用 `StudentWordStudy.vue`、`StudentWordFormal.vue`、`word-mastery-rules.js` 和 `english-word-review.js`。星标与掌握独立。检查计时器更新后仍可连续标记多个词、取消、筛选并刷新恢复。
- 连续七次正确，拼错清零。短语内空格保留，回车或末尾空格只消费一次草稿。七次后按需查复数，再用 `WordMasteryRules.gradeDescription` 本地核对各词类及对应教材义，模糊回答待确认，不回退 AI。有效通过并保存才记新掌握。保留旧 `seven-recalls`、`word-mastery-v2` 与旧有效口述结果。
- 复习按本地日历 1、3、7、14、30 天安排，同日最多推进一次。先到期再新词，提前答对不推迟，答错或看答案后次日再练，当日订正不升级。保留历史达标，选学词不强制加入。

## 微课与要点

以 `english-lessons.js` 中的 lesson 为微课。逐一对照 `grammar-scenes/course-registry.js` 中该课的 `practice.groups[lessonId]` 和 `lessons[lessonId].steps`。两组按索引对应，增删和调序后检查标题、例句、演示、练习、口试仍属于同一点。

| 内容 | 学生动作 | 备课检查 |
| --- | --- | --- |
| 阅读 evidence | 点击支持判断的原文，再解释理由 | 保留上下文、段落页码、指代和推断依据，说明干扰句为何不支持结论 |
| 语法 sentence | 对照两句，指出变化部分 | 说明语境、结构、意义、适用边界和错因，区分同义替换与意义改变 |
| 动作 motion | 播放、暂停或看静态关键帧 | 动作能解释过程或观察视角才使用，如看到全程与看到片段 |

例如讲过去进行时，可画出阅读的持续区间和电话响起的时点，让学生解释 “I was reading when the phone rang.” 两个动词为何不同。再换成两个并行动作，避免把 when、while 当成固定答案。按现有演示类型实现，新增渲染类型时同步扩展注册、校验和减少动态效果模式。

复用 `point-demo-data.js` 与 `course-load.js` 的校验，按[注册与混合题格式](../../english-course-study/references/point-scenes.md)先加载内容再加载填写题。演示直接展示，学生自主播放，不改练习存档。独立讲解视频按实际需求登记到 `english-lesson-videos.json`，核对媒体、封面、章节时间、字幕和互动停点。未配置专题视频不自动算要点演示缺失。数学、物理的制片例外和片尾规则不移植到英语。

## 句子闯关

核对 `english-sentence-units-*.js`、`english-sentence-data.js`、`english-sentence-progress.js` 与 `StudentSentenceFrame.vue`。按完整单元 ID 注册，topic ID 与微课 ID 一致，按实际微课顺序排列。沿用八上每微课十句，基础 6、提高 2、难题 1、综合 1。每句有稳定 ID、英文、译文、标题、提示、解析、词块及语法分组。分组须能还原整句，词汇提示核音标、词类与本句义，不泄露答案。同单元整句去重。核实键盘操作、返回位置、断点恢复和有效完成记录，游戏分与学习成绩各自保留。

## 复述与 AI 口试

1. **闭卷复述按微课**。准备含义、使用条件、自己的英文例子和易混点，阅读另备文本证据。允许中文解释。复用 `RecallChat` 和 `student-english-course.js` 的 `gradeFeynman`。一次有效评阅即可满足该微课的 `oralReady()`，无最低分。复述自身达标仍需至少 8/10 且无核心错误。草稿、取消、无效返回不解锁。
2. **口试按要点**。依 `StudentEnglishCourse.vue` 映射 rule 到 review、sentence 到 example、translation 与 explain 到 steps，并带 pitfall。用 `OralAssessment.vue`、`oral-assessment.js` 复用口试，按账号、完整单元、微课、要点隔离。保留独立报告和首次表现，不改复述、词义验证或练习成绩。
3. **每点五维十项**。概念 25% 核含义与识别，原理 20% 核解释与换表达，边界 20% 核适用和反例，易混 15% 核纠错与辨析，应用 20% 核造句与新情境回应。阅读以原文为据，语法核词形、语境和搭配，接受等价表达。语音和键盘都先反馈再单问，区分正确、错误、不全和含糊，听不清不扣分。
4. 沿用现行评分和复测逻辑。独立、追问、提示、回看、完整答案后答对分别按 100、90、80、70、60 分，有效错误为 0。提示或关键错误后需独立复测，回看或给出答案后隔两道其他有效题再测。十项均有独立证据且综合至少 95 分才通过。检查换点、回看、暂停续答和报告。
