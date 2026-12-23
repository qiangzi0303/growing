# 当前项目接入线索

编辑前核实当前文件，不把此导航当作永久结构。以下是待改造系统的接入点，不是 Math-To-Manim 的实现，也不代表已经按新参考完成重做。

- 课堂：`growing/learning-ui/src/StudentMathCourse.vue`，按 `m.subject`、`m.selected` 显示物理动画；以节点 ID 作 key，避免旧状态串到下一点。
- 物态变化分幕改编：`PhysicsThermalStory.vue` 与 `thermal-story-model.js`，覆盖8个热学节点；具体约定见 [新物态变化样板](thermal-sample.md)。其余四章由 `PhysicsChapterStory.vue`、`physics-chapter-stories.js`、`physics-chapter-model.js` 按节点提供32个分幕交互；当前实际接入与验收以代码和测试结果为准。
- 统一教材与重点卡：`PhysicsTextbookReading.vue`。热学数据位于 `physics-thermal.js`；其余32点位于 `physics-story-readings.js`，在课堂HTML的 `physics-data.js` 后加载并增强原节点。保持讲课/答疑使用的 `node.review` 同步。来源元数据保留，不重复放在页面底部。
- 学科模型：`growing/app/src/main/assets/web/app-design/student-physics-labs.js`。声学用 `kind=sound`，其余用 `kind=explore`；声学 ID 映射由控制器处理，不自行臆造 mode。
- 加载：同目录 `student-pages.js` 在物理课堂挂载前加载模型；修改后同时核对入口 HTML 的缓存参数。
- 数据：`physics-data.js` 聚合五章，`curriculum.js` 决定册次及已核验范围。下册没有节点时应说明，不虚构已接入内容。
- 模型 API：`create({params})` 返回 `model / subscribe / actions / inspect / destroy`。组件卸载同时取消订阅并 `destroy()`。选择、开关、范围控件分别传合法值。
- 模型测试：`learning-ui/test/student-physics-labs.test.js`、`physics-thermal.test.js` 与全单元覆盖测试；课程题量：`scripts/application-practice.test.cjs`、`physics.test.cjs`。
- 新分幕模型测试：`learning-ui/test/physics-chapter-story.test.js`，覆盖反射/折射、透镜焦点边界、回声往返、声源停止、计时、过桥和参照物转换；热学测试为 `thermal-story.test.js`。
- 构建：`npm --prefix growing/learning-ui run build`。组件测试在 `growing/learning-ui` 工作目录运行；有些 Vite 测试依赖该目录的 package.json。
- 同步目标以 `growing/scripts/build-learning-ui.mjs` 当前规则为准。构建产物不手改；只同步本次改动相关资源，避免全量脚本改写无关入口。源码、预览、Worker 静态目录和 APK 资源均应一致。
- 浏览器临时测试、截图和日志放 `.nmai/tmp/<任务>/`。采用隔离存储，不写真实学生成绩，不自动调用付费批改服务。
