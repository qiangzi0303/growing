# 物理每日一练：代码接入与验收

以下路径相对项目根 `D:\成长\初二英语`。样板为 `physics-8a-05 / phy-length`（物体的运动 / 刻度尺读数与单位），2026-12-08已核对；实施时以当前源码为准。

## 现有入口和共用实现

样板本机预览：`http://127.0.0.1:8797/app-design/physics-course.html?chapter=physics-8a-05&node=phy-length&daily=1`。8797是该课堂预览服务的地址，不是BackSys API地址；先核实现有服务，不猜测或更换端口。

| 项目文件 | 职责 |
| --- | --- |
| `growing/learning-ui/src/physics-daily-practice.js` | `LENGTH_SETS`首轮/重练配置、`physicsDailyQuestions`、`selectPhysicsDailyQuestions`、`PHYSICS_DAILY_KEY` |
| `growing/learning-ui/src/physics-daily-all.js` | 全部物理知识点统一入口，按真实unitId/nodeId路由；刻度尺仍转交原试点 |
| `growing/learning-ui/src/physics-daily-selector.js` | 沿用现有核验状态，校验组卷配置、构造快照、历史去重和题池耗尽 |
| `growing/learning-ui/src/physics-daily-catalog-01.js`至`05.js` | 五单元39个新增节点的来源映射、摘选、题型及评分细则 |
| `growing/learning-ui/src/math-daily-practice.js` | 共用状态机`createDailyPractice`、`browserGrade`、百分制转换`scoreResult`、计时、保存与历史 |
| `growing/learning-ui/src/math-daily-selection.js` | `sourceFingerprint`可复用；坐标系选题配置不适用于物理 |
| `growing/learning-ui/src/MathDailyPractice.vue` | 按context选择题组、题干输入、手写弹窗、统一交卷、结果与历史、打印 |
| `growing/learning-ui/src/DailyHandwriting.vue` | `context.subject/unitId`新建原稿、当前题图、绘写/清除/撤销/分页、`finish()`收齐笔迹 |
| `growing/learning-ui/src/DailyTomato.vue` | 好/坏番茄 |
| `growing/learning-ui/src/StudentMathCourse.vue` | 数学物理共用课堂、`dailyAvailable`与知识点匹配、每日一练持久挂载 |
| `growing/app/src/main/assets/web/app-design/student-math-course.js` | `dailyPractices[nodeId]`、context、账号保护storage、路由、TAB动作限制 |
| `growing/app/src/main/assets/web/app-design/physics-data.js` | 实际单元与节点顺序 |
| `growing/app/src/main/assets/web/app-design/trial-source-bank.js` | `.bank(unitId)`取得当前单元题库 |
| `growing/app/src/main/assets/web/app-design/handwriting-core.js` | 原稿`create/change/validate/draw`和学科单元校验 |
| `growing/app/src/main/assets/web/app-design/math-source-figures.js` | `questionImage(q)`将当前题图提供给视觉批改；名称含math但已有共用能力 |

不要因文件名含math而复制整套实现，也不要把数学默认值直接用于物理。

## 推广时必须处理的绑定

1. **全节点路由。** 已通过`physics-daily-all.js`接入5单元40节点；`MathDailyPractice.vue`首轮和重选都显式传context。新增或维护节点时修改对应catalog，保持原ID和快照；不能只开放TAB却返回其他节点题目。`LENGTH_SETS`仍仅服务原刻度尺试点。
2. **context与存储。** 控制器提供`subject/unitId/nodeId/title/key/bank/storage/active/now`。使用现有账号保护storage；试点键`growing-physics-daily-pilot-v1:physics-8a-05:phy-length`保持兼容，新增节点使用独立键。`createDailyPractice`的nodeId默认coordinates；`browserGrade`和原稿默认math / math-8a-04，物理调用必须显式传入全部真实上下文。
3. **入口范围。** 控制器的dailyPractices、daily路由与TAB动作，以及Vue可用性均匹配节点。`StudentMathCourse.vue`通过visitedDaily保留访问过的实例，显隐切换时保留运行中的旧节点计时。每个实例使用独立打印和弹窗标记；不将旧原稿、番茄或成绩显示到新节点。
4. **原稿与批改。** `beforeSubmit`调用手写编辑器`finish()`；保存后才统一批改。`browserGrade`拒绝学科/单元不匹配的原稿并检查可见笔迹；继续核对节点、当前题干/题图及修订。不要把撤销栈加进严格原稿schema。
5. **源题资格。** 物理试点源题的`application`均为true，这不表示不合格；不要套用排除application题的数学过滤。核对实际入口可见性、subject/unit/topic、reviewStatus、来源与内容指纹。原题变更时失败关闭，保留已有历史。
6. **摘选与改编。** 快照保留sourceQuestionId、sourceLevel、sourcePart、sourceContentFingerprint、sourceSnapshot、bankRevision、selectionMethod、rubric。摘选后清理原整题的fillRule等不再适用的批改字段；改为解答题时type与评分同步更新，不改源库。
7. **图片。** 试点裁图在`growing/app/src/main/assets/web/app-design/jiangnanhui-source-assets/physics/`，`diagram`与`questionImages`同步指向裁图，figureCrop记录裁框与原图哈希。Vant ImagePreview使用questionImages；其内容不能残留无关子题。宽图可使用现有`printWide`，不能所有题图一律缩到48mm。
8. **重选。** 共用模型校验完整四题的choice/fill/solution/solution、2/2/2/4分和basic/basic/basic/improved。返回新快照；生成ready轮次，parentAttemptId关联旧轮次。源ID与规范化题干去重由物理选题器负责。保留题池耗尽错误，不把固定两套当成已支持无限变式。

## 按改动影响验收

在隔离浏览器context或测试存储中运行，不修改学生真实成绩。

- 内容：信任现有已核验题库和专题训练，直接取用；不回查原卷或逐题重复核验。检查组卷的源ID、知识点匹配、摘选范围、分值、重复及评分字段对应；摘选改编仅处理改编部分，源库保持原样。发现具体矛盾再局部处理。
- 交互：选择取消切换、题干多空、手机看图放大、工作台显示同图、手写分页、清当前页及撤销顺序、保存刷新、交卷后只读。
- 计时与隔离：开始前不计时；跨TAB/节点/刷新不重置；15分钟提醒、20分钟收齐未松笔自动交卷；账号变化、存储失败及多页面冲突不覆盖；原数学样板回归。
- 批改：空题0分、只写结果的部分分、单位/精度与等价解法、全对/有错番茄；失败/复核无番茄，可仅重试未完成题。新增物理评分或请求链路时，用真实AI至少验一个有部分步骤的样例，核对学科、单元、节点、题图与原稿；明确区分模拟验证和真实结果，不把失败服务写成已通过。
- 重选：5.5分可用、6分不可；历史低分不得绕过最新状态；四题均更新，ready刷新保持，不覆盖父轮次及原稿；耗尽与保存失败保留记录。若只修改题组，复核新题/重选和相关入口；修改状态机才扩大计时/并发测试。
- 展示与打印：桌面及390px手机实际操作、无横向溢出；每套题导出真实PDF并渲染检查A4一页、题图可读、题号分值首行对齐和足够作答空间。

项目根可运行已有针对性测试与构建：

```powershell
node --test growing/learning-ui/test/physics-daily-practice.test.js growing/learning-ui/test/math-daily-practice.test.js growing/learning-ui/test/student-math-controller.test.js
node --test growing/learning-ui/test/physics-daily-selector.test.js growing/learning-ui/test/physics-daily-catalog.test.js growing/learning-ui/test/math-daily-component.test.js
node growing/scripts/build-learning-ui.mjs
```

核对各命令退出码。构建同步APK、本地预览和Worker的静态资源目录，不等于打APK或上线。仅写技能时无需运行课程构建或真实AI；校验技能名称、frontmatter、相对链接和实际接入说明，再按项目管理流程重载。

## 样板证据与边界

试点记录：`growing/docs/plans/2026-12-08-physics-length-daily-pilot.md`，含首轮和重练8题ID、裁图说明与验收范围。它是参考，不要求复制这8题到其他节点。

样例真实评分：选择C、填0.0000001与70各得2分；只写33.75cm得1/2分；只写6.50−3.50=3.00cm得2/4分，共7分。证明步骤和结果可分开计分，不是其他知识点通用答案或评分模板。

历史浏览器/PDF证据位于项目`.nmai/tmp/physics-daily/`；可参考其中verify.py、real-ai.py、final-visual.py，临时文件不是技能运行依赖，缺失时按当前入口重建必要检查。试点验收不能代替新知识点的内容、真实评分或打印验收。
