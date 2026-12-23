# 知识点课堂接入

只有用户要求新增课程、接入已有课堂或替换相关讲解时执行。独立演示和技能编写不自动进入生产课堂。

## 先核对现有实现

阅读 [course-practice 的项目接入说明](../../course-practice/references/project-integration.md)，再核对实际文件：

- 权威课程源码为 `growing/app/src/main/assets/web/app-design/`；对应静态资源为 `growing/cloudflare/public/learn/app-design/`。项目根旧 `app-design/` 不是覆盖来源。
- 查 `curriculum.js`、`math-upper.js`、`math-lower.js`、`math-data.js` 及目标页面确认真实单元与节点。当前数学入口 `math-course.html?chapter=<unitId>&node=<nodeId>` 经 `student-pages.js`、`student-math-course.js` 挂载 `growing/learning-ui/src/StudentMathCourse.vue`；旧 `math-course.js` 是回退实现，不能只改它就称接入成功。专用单元仍需确认实际入口。
- 当前知识点讲解由 `growing/learning-ui/src/math-study-guides.js` 按节点 ID 配置；`guide.lab` 对应 `MathInlineExperiment.vue` 所查的 `GrowingMathLab.experiments`，使用其 `defaults/evaluate` 等契约。独立 HTML 不会自动进入此渲染链，接入时需明确资产与节点、组件的映射。
- 以真实 `unitId` 和知识点节点 ID 接入，保留现有概念、复述、练习、原稿、掌握度和返回路径。入口跳转和懒加载要跟随当前知识点，不串用上一节点模型或状态。
- 已有例子：`math-8a-04` 下为 `coordinates/quadrants/translation/reflection`；前两点可共享 `coordinates` 实验，但仍保留两个教学节点。当前部分映射和学习记录使用裸节点 ID，新增学段/单元先检查冲突，必要时适配命名空间和兼容读取，不能覆盖旧节点。这里的例子不能成为其他单元的硬编码 ID。
- 对课程新增/补充练习同时使用 [course-practice](../../course-practice/skill.md)。普通课程每知识点的十题及分层沿用其规范；原资料或可变题量路径不擅自改题量。单纯替换互动讲解不重新生成练习。
- 更改作答、问号或答案解锁时读取 [math-practice-interaction](../../math-practice-interaction/skill.md)，不在本技能重定义成绩和解锁规则。

## 知识点资产与逐题媒体不同

`math-question-media` 的题目身份、内容指纹、`prepare-question-media.mjs` 和 `/console/question-media` 服务逐道题目，不能给知识点伪造题目 ID 后复用成课堂资源接口。

知识点资产使用真实单元/知识点/内容版本关联。先查项目是否已有相应资产机制：有则沿用；没有时，独立演示交付持久本地文件及清单，课堂接入按用户授权范围补足所需适配。后台保存另需确认实际接口能力，不能将题目媒体功能或本机 NumaAI BackSys 当成现成知识点后台。

沿用原系统的资源策略。大资源按需加载，不在课程首页一次下载全单元媒体；用户未要求 APK 打包或发布时不自行执行。已授权后台上传时记录真实成功回执和读取校验结果；没有成功回执则保留待上传状态。

## 接入验证

- 从课程目录进入目标单元，切换知识点、刷新及返回后对应内容正确；模型加载失败有可理解的重试入口，原有文字与练习仍可访问。
- 操作演示不提交成绩，不清空草稿，不改变已有奖励或掌握条件。用隔离测试存储验证，避免写真实学生记录。
- 按改动选用现有构建与测试：纯互动内容验证对应模型和页面；改共享课堂/目录/题组时运行受影响的课程、路由及练习测试，不机械重跑无关全站流程。
- 同步静态输出按当前构建规则执行并核对源与输出；同步文件不等于部署。最终明确本地生成、课堂接入、后台保存和线上部署各自状态。
