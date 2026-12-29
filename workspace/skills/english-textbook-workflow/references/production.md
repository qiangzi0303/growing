# 制作、续做与验收

本文示例以外层项目为根。独立克隆时从仓库根执行，命令和文档中的路径去掉开头的 `growing/`。未建立技能联接时用 `workspace/skills/english-textbook-workflow/scripts/status.mjs` 运行检查。

## 教材与清单

先查项目根、`教材/` 和 `英语/` 的真实教材及现有清单。用 `pdf-analysis` 或本地 PyMuPDF 核对版权页、目录、正文、附录词表，分别登记书页和 PDF 页。缺书时按 [textbook-download](../../textbook-download/skill.md) 的版本确认流程处理，不能从上册同号单元推断下册内容。

按实书核对导入、阅读、语法、听说、综合技能、写作、项目、复习及词表。逐项登记独立入口、并入的微课或保留在教材中的原因。阅读记录证据段落，听说记录素材与任务，写作保留交际对象、示例和评价要点。缺音频标待补，不能把自制配音标作原版录音。册级语法闯关按实际适用范围关联，不重复登记为每课演示。

实际开始制作才创建或复用 `英语/整册制作/<教材版次与册次>/`，已有其他清单则沿用。总表记教材路径、版本、范围、目录页码、单元 ID、单元清单路径、覆盖数及下次起点。单元清单可按下表分组，随每批产物更新。

| 记录粒度 | 依据与身份 | 产物证据 |
| --- | --- | --- |
| 单元 | unitId、主题、教材范围、题源 ID 与授权 | 词表和插画覆盖、真题和专题、应用题量、日练首套与备用、专题视频、目录入口 |
| 词条 | wordId、书页、词类与教材义、必会或选学 | 图源和文件、词卡、发音、词形与本地验证依据 |
| 微课 | lessonId、页码、目标、前置与合并去向 | 复述依据、原整课检测、句子 topic 与十句、答疑上下文 |
| 要点 | pointId、规则、例句、易混项 | 演示类型及配置、口试五维十项依据、题号及版本、选择与填写数量、分层实数 |

各行分别记已制作、已接入、已验收、发布状态和相应证据路径，另列待核项、缺失原因、下一步。沿用稳定 ID。修订题意时保留旧题、旧版本和历史快照。词义变化时查关联词卡、复数、例句和日练，微课调序时查演示、口试和句子，题源变化时只重核相关题组。材料已生成但未接入时从接入继续。

## 只读检查

在项目根使用项目 Node 环境运行[检查脚本](../scripts/status.mjs)，按需选一条。只读本地课程源数据，无需账号、网络、构建或学生存档。

```powershell
$tool = '.nmai/skills/english-textbook-workflow/scripts/status.mjs'
node $tool english-8a
node $tool english-8a-06
node $tool english-8a-01 forms
node $tool english-8a-01 forms spelling
node $tool english-8a | Select-String '"(daily|summary|error|status)"'
```

输出每行一个 JSON 对象，末行为 summary。选微课或要点仍保留所属单元的词卡、题源、日练和视频信息。句子数按选中微课统计，questions 只计选中要点的练习。筛选大册时在终端按需保留 summary、error 和目标行，不把全量数据放入上下文。

- 册 ID 取已注册单元 ID 去掉末尾数字段。未核目录标 unverified，不能将跳过后的零计数解释为已核实缺失。未登记的教材内容另与总表核对。找不到指定范围或加载失败时看退出码和 error，先解决读取问题再判断缺口。
- `missingCards` 查词条 ID、图像文件非空、图注、例句、译文与搭配。需另核图义、发音和真实渲染。微课行检查 points 与 steps 数量对齐、quiz、recallBasis 和 sentences。要点行检查 demo、missing、revision、questions、fill 和 levels。oralKey 和 oralMaterials 仅表明口试材料映射，实际入口、语义和判分需另验。
- `daily.first / reserve` 用正式选题函数在空历史、用过首套两种情形取题。未配置、备用耗尽和结构异常分开登记。两套都能选出后还需比对来源、内容去重和打印。脚本不评卷。资源条数不能直接证明基础与提高分类达标。
- `media` 只查已登记的单元视频。普通视频检查 MP4 和封面，Unit 6 的 `u6-linking` 由 `LinkingFilm.vue` 绘制，按场景、提示及反馈检查分段语音。册级闯关另查目录和实际入口。
- `issues` 记录映射和演示校验问题。没有报错也不等于全册通过。检查脚本沿用当前八上加载顺序。新增数据文件、跨册索引或更换注册器时同时维护脚本，重新比对实际课堂。

## 备题及接入

1. **真题来源**。完整单元制作按[江南汇规则](../../jiangnanhui-paper-download/skill.md)先复用已核题库、存档和来源清单。目标为同版同单元最新基础 2 套、提高 2 套、相关专题合计 2 份。新增原卷按[复核与入库](../../jiangnanhui-paper-download/references/import-closed-loop.md)核来源、题图、答案解析和去重，原卷只留本地。扣点按已有授权，未授权列候选与标价。个人错题不得混入公共库。
2. **要点讲练与应用练习**。按[课程练习](../../course-practice/skill.md)和英语专项约定，普通新要点十题按 6 基础、2 提高、1 难题、1 综合，前五选择后五填写，多空全对得 1 分。综合题可用短语篇。十题全对只代表该点通过。试点和按真题核准的可变题组保留实际数量及版本，零题标缺口，不补旧题冒充通过。通过 `GrowingJiangnanhuiSource.bank(unitId)` 分别查 resources、专题资料、questions 和有 application 标记的题，核对节点关联和课堂可见性。
3. **单元日练**。按[英语每日一练](../../english-daily-practice/skill.md)直接复用现有单元真题、专题和教材词表，不为组卷重下或重审原卷。默写 10 词、语法 4 空、表达 2 题、阅读一篇 4 题，板块依次 2、2、2、4 分。排除后文泄露默写答案，保留文章与设问关系。开始才计时，15 分钟提醒、20 分钟统一交卷。最新一轮有效批改保存且低于 6 分才能换题，保留原卷、历史与番茄反馈。首套和备用逐套检查空白单页 A4。缺题按板块列出，不能只换 ID 或顺序。

### 新册时容易漏的入口

网页目录为 `growing/app/src/main/assets/web/app-design/`，组件和日练配置在 `growing/learning-ui/src/`。下列为八上实现线索，先查当时的实际文件。

- `curriculum.js` 的英语 terms、目录、成绩汇总、`english-course.html?unit=<完整ID>`、`student-pages.js`、`student-english-course.js` 与 `StudentEnglishCourse.vue` 的返回链接。排查 `terms.upper`、按单元数字取词表或微课、上册白名单。新册用完整 ID 或明确册次映射，入口数据齐备后再开放。
- Unit 3 由 `english-unit3-data.js` 补充。Unit 1 的 `trial-english-bank.js` 先于微课加载，保留版本和空题组。Unit 5 有独立注册文件。查 `grammar-scenes/course-registry.js` 的 assets 顺序与 `point-demo-data.js` 的册次限制。词卡、句子分包和番茄目录同步核对。
- 日练查 `english-daily-practice.js` 实际合并的 `english-daily-units.json` 和 `english-daily-unit6.json`、`englishDailyUnits`、课堂 dailyPractice 和批改支持范围。保留 `growing-english-course-v1:<unitId>`、独立日练、句子、口试存档及未知字段。核对换账号、同号跨册与同名词隔离。

## 验收与交付

改界面前读[专业前端](../../professional-frontend/skill.md)、`apple-design` 和相关 HIG。遵守[根目录规则](../../../../AGENTS.md)。后台保存、离线队列和重试静默，学习页不出现上传同步状态或占位。禁止右上斜箭头及等价图标。浅底判对用 `#166534`、判错用 `#B42318`，图标文字同色且有非颜色提示，深色底保证对比度，待确认保持中性。

从根目录按影响选测，新增册次另加覆盖新 ID 和旧册回归的用例。示例命令如下。

```powershell
node --test growing/scripts/student-english-course.test.cjs growing/scripts/english-word-study-data.test.cjs growing/scripts/word-description-local.test.cjs growing/scripts/english-word-review.test.cjs
node --test growing/scripts/trial-english-bank.test.cjs growing/scripts/english-points-678.test.cjs growing/scripts/english-sentence-units.test.cjs
node --test growing/learning-ui/test/oral-assessment.test.js growing/learning-ui/test/english-daily-practice.test.js
npm.cmd --prefix growing/learning-ui run build
```

改要点注册或演示时另运行 `node --test growing/scripts/english-point-registry.test.cjs growing/learning-ui/test/english-point-demonstrations.test.js`，对比改动前后。已观察到两种基线冲突：注册测试在未加载试点库时用八上 Unit 1 作为普通样例，缺失的两个版本值相等会误入试点分支；演示测试曾假设全册 860 题且每点 5 道填写。先查实际加载顺序、版本和题型，区分新回归和已有失败，不能为通过旧断言补假题。

本地多端同步前查 `growing/scripts/build-learning-ui.mjs` 的覆盖范围和缓存版本，保留并行改动。桌面和手机浏览器用隔离数据走目标单元与旧单元，核对入口、媒体、学习到练习的切换、正误两态、复述与口试门槛、历史恢复、处理中、离线、失败重试、成功和换账号。区分模拟与真实服务、手机模拟与真机、数据检查与行为验收。交付清单和未验收范围，不以脚本统计代替真实课堂验收。
