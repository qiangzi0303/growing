# 接入数学每日一练

路径均相对项目根 `D:\成长\初二英语`。以下为2026-12-08已核对的案例结构；实施时先读当前文件，以代码实际状态为准。

## 可复用实现

| 文件 | 作用 |
| --- | --- |
| `growing/learning-ui/src/math-daily-practice.js` | 选题快照、日记录、计时状态机、保存冲突、统一批改与计分 |
| `growing/learning-ui/src/math-daily-selection.js` | 真实题库候选审核配置、来源指纹、可见范围、摘选小问、难度匹配与历史去重 |
| `growing/learning-ui/src/MathDailyPractice.vue` | 每日一练、题干内输入、手写弹窗、计时提醒、结果、历史、打印 |
| `growing/learning-ui/src/DailyHandwriting.vue` | 笔迹编辑、按页清除与撤销、保存、只读原稿 |
| `growing/learning-ui/src/DailyTomato.vue` | 好/坏番茄显示 |
| `growing/learning-ui/src/InlineBlankPrompt.vue`、`inline-blanks.js` | 题干内下划线填空与打印空位 |
| `growing/learning-ui/src/math-choice-layout.css` | 选择题响应式排列 |
| `growing/learning-ui/src/StudentMathCourse.vue` | TAB可用性、每日一练挂载和知识点导航显隐 |
| `growing/app/src/main/assets/web/app-design/student-math-course.js` | 课堂context、题库、账号storage、路由与操作范围 |
| `growing/app/src/main/assets/web/app-design/handwriting-core.js` | `GrowingHandwriting`原稿schema与画布渲染 |
| `growing/docs/plans/2026-12-08-coordinate-daily-pilot.md` | 原案例题组、评分和验收背景；界面与清除行为以现有代码及技能入口为准 |

案例入口：`http://127.0.0.1:8797/app-design/math-course.html?chapter=math-8a-04&node=coordinates&daily=1`。这是本机预览地址，先确认服务可用；不要把端口当成生产地址。

## 通用接入（2026-12-08更新）

数学课堂现已为11单元68个知识点提供每日一练上下文。通用选题入口为 `math-daily-all.js`，题组映射分别位于 `math-daily-catalog-a.js` 至 `math-daily-catalog-d.js`；`math-daily-source-selector.js` 处理组卷、历史去重和必要的数据完整性检查。坐标系继续沿用原案例键与历史；其他节点使用 `growing-math-daily-v1:{unitId}:{nodeId}`。缺题节点显示明确提示、禁止空卷开练，入口存在不等于题组已齐备。

直接沿用现有已整理题库与专项训练的题目、答案、解析和难度标签。用户已明确不需要回查原卷、重复逐题复核或重新计算答案；新增映射只做选题与功能验证。旧版下述逐题核准流程不再作为已核验题目复用的前置条件。现有指纹检查用于发现配置与源数据版本不一致，不代表再次审题。具体可用节点数以实际组卷结果为准，不写死为全部可用。

## 原案例绑定与迁移背景（历史说明）

以下是扩展前的单知识点样板限制，通用接入已处理这些绑定；维护时用于防止回退：

- `dailyQuestions` 中固定四个题目ID、摘选小问逻辑及评分细则。用目标知识点配置取代这些绑定，校验题目属于正确单元且核验状态可用。
- `DAILY_KEY` 默认是 `growing-math-daily-pilot-v1:math-8a-04:coordinates`；`createDailyPractice` 可传 `key`，但attempt ID仍包含 `coordinates`。为目标单元/知识点提供独立键与记录标识，保留原案例旧键及历史兼容。继续使用课堂传入的账号保护storage，不退回裸全局localStorage。
- `browserGrade` 请求写死 `unitId: math-8a-04`、`nodeIds: ['coordinates']`；`DailyHandwriting` 新建原稿也写死单元ID。扩展时必须传真实上下文，核对题目、原稿、请求与返回结果属于同一节点和修订。
- 控制器的 `dailyPractice`、`daily`路由、tab动作，以及 `StudentMathCourse.vue` 的 `dailyAvailable` 都有单元/节点限制。只为有合格题组的节点开放入口，不能全局去掉条件却只留下坐标系题组。
- `MathDailyPractice.vue` 的可访问名称、打印标题及部分图形打印调整绑定坐标系；杨辉三角字体调整只绑定其来源ID，不按图序号套用。标题取目标节点，图形按实际内容调整。
- `MathDailyPractice` 当前随课堂持久挂载，跨TAB仍计时。扩展多节点时明确模型实例的作用域，确保切节点展示对应题组、草稿、番茄和历史；旧节点运行中的计时与保存不能因换页丢失，也不能把旧题结果写进新节点。

建议将目标配置集中为：单元ID、节点ID、标题、题组版本、4个题目ID、摘选范围、分值和评分细则。复用组件与模型，不复制整份代码；这只是建议的数据组织方式，不是当前已存在的API。

原案例目前按上海时区划分日期，首次提交不覆盖；最新轮次低于6分时可追加重练。原稿和历史保存在本机账号空间，未接云同步、总榜或应用练习成绩。扩展时如实保留或按明确需求接入，不能在文案中假称已同步。

`createDailyPractice` 的异步 `regenerateQuestions(attempts, {signal,onProgress})` 回调接收历史副本，返回4道新题；模型校验题型、分值、难度及旧题干重复，并在异步选题完成后再次检查跨页存储冲突。`regenerate()` 创建 `ready` 记录，`start()` 将其变成 `running`；`parentAttemptId` 保留关联，历史追加而不覆盖，存储version 1兼容旧轮次。`snapshot.canRegenerate` 决定按钮状态，历史轮次不能冒充最新低分轮次。`generation` 提供弹窗状态、阶段百分比与说明，`yieldProgress` 让浏览器实际绘制阶段；只有最终保存成功才100%。账号变更/组件销毁停止写回。

坐标系当前核准12道真实来源候选，每槽3题，可追加3组互不重复的重练题；历史已用题会减少可用轮数。选题依据是当前真题/专项入口可见性、coordinates知识点、verified审核状态、题型和内容指纹，以及逐题核准的小问难度。按来源ID和规范化题干排除历史；来源原文改变、题图缺失、题量不足时明确失败，不降难度、改参数或重复凑题。题库中的variant编号指资料原有的“变式”题，不是运行时自动改数字。

点击重新生成时不调用联网LLM。扩充候选直接复用现有已核验题库和专题训练，仅在分类缺失时按需用AI辅助知识点匹配，不再逐题审题或回查原卷。迁移其他知识点时提供对应配置及回调，不复用坐标系题目。旧版自编题的历史快照仍可读取，后续重练不再走参数生成器。

## 手写与批改连接

- 原稿通过 `GrowingHandwriting.create/change/validate/draw` 维护；不要将撤销栈等临时UI字段塞入严格原稿schema。
- `DailyHandwriting` 的 `change` 交给模型深拷贝保存；`beforeSubmit` 调用编辑器 `finish()`，收齐当前笔迹后交卷。不能因重构破坏这个顺序。
- 保留实际可见笔迹检查，清除/橡皮后没有有效内容应计未答。编辑只读原稿的入口和事件都需拦截。
- `browserGrade` 复用 `GrowingHandwritingAI`。测试可以模拟返回值，真实服务失败要明确报告；模拟成功不代表真实模型已验收。
- 本地预览已有 `growing/scripts/local-course-preview.py` 及 `local-course-handwriting.mts` 的AI桥接，只有调试真实本地批改服务时才需检查，不为新增题组重建服务或改模型配置。

## 按影响范围验收

1. 内容：4题、3基础+1提高、2/2/2/4分；来源与题图完整，目标知识点及摘选答案正确。
2. 交互：选择取消/切换，题干下划线输入，手写返回与保存；清除当前页、撤销恢复、清除后写新笔的撤销顺序、多页隔离；刷新仍显示已保存结果。
3. 状态：开始前不计时；15分钟提醒、20分钟自动保存交卷（含未松笔）；跨TAB、刷新、切知识点不丢记录或串数据；同日不覆盖已提交结果。
4. 评分：空题0分、部分步骤得分、全对好番茄、有错坏番茄；失败/待复核无番茄，可重试；只读原稿无编辑按钮；账号变化或保存冲突不覆盖记录。
5. 展示：桌面和390px手机实页操作，选项四/两列、无横向溢出；查看实际截图。导出A4 PDF，核验一页且有足够作答区。
6. 重练：5.5分可生成、6分不可；失败/复核不可生成，历史低分不能绕过最新轮次。四题均更新、难度与分值不变，生成后不计时、刷新保留题组、原成绩/原稿可查看。多轮ID不重复，保存失败或多页面冲突不覆盖；新题重新批改与A4打印正常，题池耗尽明确提示。

使用隔离浏览器context及测试存储，不修改学生真实成绩。只改选题配置时检查目标题组和相关入口；修改共享状态机时覆盖计时、保存隔离与原案例回归，不机械重跑无关全站测试。

现有针对性测试：`growing/learning-ui/test/math-daily-practice.test.js`；课堂接入另有 `student-math-controller.test.js`。在项目根可执行：

```powershell
node --test growing/learning-ui/test/math-daily-practice.test.js growing/learning-ui/test/student-math-controller.test.js
node growing/scripts/build-learning-ui.mjs
```

构建脚本会将资源同步到本地预览、APK与Worker静态目录，**不代表上线**。检查各命令退出码。浏览器验收可参考 `.nmai/tmp/daily-coordinates/` 的历史脚本，但临时文件不是技能运行依赖；不存在时按上面的行为检查重建必要检查。Windows输出可能包含data URI的异常时，将完整日志写入项目临时文件，只报告路径和简短原因。
