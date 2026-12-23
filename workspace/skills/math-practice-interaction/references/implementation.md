# 代码接入与检查

以下路径相对项目根。先读取当前代码；路径和实现可能继续演进，不能把此文当作已运行的验证结果。

## 权威入口

| 内容 | 主要文件 |
| --- | --- |
| 数学课堂导航、入口统计、普通练习展示 | `growing/learning-ui/src/StudentMathCourse.vue` |
| 原资料三栏与应用题型、单题提交入口 | `growing/learning-ui/src/MathSourcePractice.vue` |
| 问号异步打开、门槛、详情内容 | `growing/learning-ui/src/QuestionHelp.vue` |
| 选项排版、题间与选项边框 | `growing/learning-ui/src/math-choice-layout.css` |
| 解析分段、等式、分式与安全数学渲染 | `growing/learning-ui/src/course-solution.js`、`course-math.js` |

业务脚本以 `growing/app/src/main/assets/web/app-design/` 为权威目录：

- `student-math-course.js`：普通练习控制器、`sourceCounts`、导航及统计刷新。
- `math-source-practice.js`：各入口作用域、原稿关联、`answered`、`checkAndHelp`、`submit(id)`。
- `math-source-session.js`：题组隔离、草稿、部分提交及持久化；`math-source-review.js`：有效错误与复习历史。
- `application-practice.js`、`practice-progress.js`：普通应用题目、成绩与有效错误历史。
- `handwriting-core.js`、`handwriting-ai.js`、`student-handwriting.js`：原稿、已答判断、图片生成、AI 批改与手写详情。
- `student-pages.js`：按需资源加载与缓存版本。

## 容易回归的细节

- 三栏逐题提交以字符串题 ID 区分；按钮事件对象不是题 ID。session 的 `partial` 只用于合法数学 bank 作用域，不能绕过应用完整题组记录契约。
- Vant RadioGroup 点击同一项也发出 model 更新；在更新处理器比较已选值并转换成 `null`，不要再叠加 click 做第二次切换。
- 当前草稿结果与 `review.questions[id].lastVerdict` 不同：后者控制历史反馈及入口正误计数；更改草稿不抹掉历史。
- 数学三栏答案解锁按有效历史事件顺序推导：第二次 incorrect 之后再有一次 correct/incorrect 即解锁，不能直接用 wrongCount>=3 或 attempts.length>=3。展示与 session.help 的辅助标记使用同一规则；手写有效正确结果也要进入历史，不能只记录错误。未答、待复核、重复提交不推进解锁。
- 手写门槛看实际 `doc.practiceAttempt`；`bank:` 来自三栏，数学应用采用应用门槛。URL 参数不能替代原稿校验。
- `hasAnswer` 不应仅看原稿存在。新建空稿、空页、仅橡皮已经有跳过行为；若用户反馈“擦完后仍算作答”，需真实复现后判断可见内容，不能把“曾有 pen 笔迹”当作全部擦除后的可靠证据。
- `answerPages` 曾因旧静态缓存不存在而导致整轮提交失败。加载器检测所需方法能力，不能只判断 `GrowingHandwritingAI` 对象存在；修改共享脚本时同步动态、静态缓存版本，不用吞异常伪装成功。
- 真题范围遵循 `bankExtrasOnly`；专题范围含可进入的专题资源题，按 ID 取并集。错题累计取当前单元做错过的不同题，剩余与 `wrongIds` 一致。
- **既有实现而非本次新增产品要求**：原资料错题当前用两轮不同轮次的独立复习判断移除；入口计数改动不能悄悄改成答对一次就移除。若用户明确调整移除规则，再同步列表、计划和统计。
- 短行内公式不设独立 `overflow-x:auto`。保留 KaTeX 内部根号 SVG 的必要裁切；不要全局删除所有 overflow 或仅隐藏 scrollbar。
- 本项目存在不同 Git 仓库与并行改动；不要覆盖整个资源目录或编辑生成 vendor 包。保留英语文字作答、物理及其他会话成果。

## 验证入口

在 `growing/learning-ui` 中按影响选用现有 Node 测试：

| 改动 | 相关测试 |
| --- | --- |
| 单题提交、取消、空稿跳过 | `test/math-source-single-grade.test.js` |
| 问号、解锁、Vue 行为 | `test/math-source-help-visibility.test.js`、`test/student-math-component.test.js` |
| 来源作用域、复习与历史 | `test/math-source-session.test.js`、`test/math-source-review.test.js`、`test/source-resource-practice.test.js` |
| 入口统计、普通控制器 | `test/student-math-controller.test.js` |
| 手写详情和原稿交互 | `test/student-handwriting.test.js`、`test/student-handwriting-help.test.js` |

使用当前环境实际 Node 路径运行 `node --test --test-force-exit <相关测试>`；源码字符串匹配不代替行为验证。

在项目根运行 `node growing/scripts/build-learning-ui.mjs` 完成真实构建和资源同步；它同步预览、APK assets、Worker 资源，不代表部署。不要用其他整目录同步脚本覆盖现有改动。

本机课堂沿用 `growing/scripts/start-local-course.py` 提供的 `http://127.0.0.1:8797/app-design/`，不要为验收切换 origin 丢失用户状态。浏览器使用独立存储；临时脚本、日志和截图放 `.nmai/tmp/<任务>/`。

若这次只修改技能文档，验证 frontmatter、相对链接、规则一致性及技能重载即可，不为文档变更重跑应用构建，也不把旧测试结果称作本次执行。
