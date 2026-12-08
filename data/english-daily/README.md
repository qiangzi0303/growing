# 英语每日一练题组

2026-12-08：在原 Unit 6 试点外，接入 Unit 1、2、4、5、7、8，共新增10套；每套10词、4空、2道表达、1篇阅读配4问，满分10分。

| 单元 | 题组数 | 题池说明 |
| --- | ---: | --- |
| Unit 1 Friendship | 2 | 首套及备用套 |
| Unit 2 School life | 2 | 首套及备用套；备用卷文章打印为双栏 |
| Unit 3 To be a good learner | 0 | 当前真题/专题库仅1道独立填空，无一篇配4问的阅读 |
| Unit 4 Hands-on fun | 1 | 当前7道独立填空，不足组成第二套不重复的四空题组 |
| Unit 5 Wild animals | 1 | 当前5道独立填空，不足组成第二套不重复的四空题组 |
| Unit 6 Seasons | 2 | 保留原试点数据、题组ID及存档键 |
| Unit 7 The natural world | 2 | 首套及备用套 |
| Unit 8 Safe and sound | 2 | 首套及备用套 |

下册为占位目录，本次未配置。用户已确认 Unit 3 缺题时先空着，因此保留空缺、不开放每日一练入口，不补用课堂题目、不自行编题或跨单元凑题。

## 维护入口

- `selection.json` 保存已有题库ID、独立小问编号和打印列数，不保存手写的新答案。
- `scripts/build-english-daily.cjs` 读取课堂正在使用的 `GrowingJiangnanhuiSource.bank(unitId)`、课程目录与本单元词表，输出 `learning-ui/src/english-daily-units.json`。
- 单词按教材词表顺序选取，优先与上套不同，排除本卷后续题面/选项直接展示的答案。其他题目按来源ID及小问去重，阅读保留完整文章、原选项和原答案。
- 小问有独立 `sourceQuestionId / sourcePart / sourceId / bankRevision`；题面、答案、解析随每次练习快照保存。多种现成译法保留在 `accepted` 中，未知同义表达仍走现有课堂AI评分。
- 构建流程 `node growing/scripts/build-learning-ui.mjs` 会先更新源题库，再组装每日一练、编译Vue并同步本地资源。它不发布网站或APK。
- `englishDailyUnits` 从同一配置生成并由Vue包导出，课堂控制器据此开放入口；存档键按完整单元ID隔离。Unit 6 仍用 `growing-english-daily-v1:english-8a-06`。

最新完整轮次低于6分时可换到未使用的预置题组；备用套耗尽时提示缺题并保留记录。当前没有承诺每日自动换题。直接打开本地课堂使用浏览器存储，账号课堂沿用传入的账号storage。

## 本次验证

- 英语模型、Vue实际编译组件、课堂控制器共69项测试通过；包括旧 Unit 6、计时、部分分、待复核、保存失败、账号保护、新单元隔离及题池耗尽。
- 真实本地课堂逐个检查6个新增单元：14个短输入、2个表达输入、16个阅读选项；切换TAB、刷新恢复计时与草稿；选择切换/取消、0.2分反馈、低分换题、历史保留与耗尽提示。
- Unit 7 全对得到10分、好番茄，交卷锁定，20条小题反馈，已填答案不进入空白打印卷。
- 新增10套及旧 Unit 6 两套均实际导出PDF并查看渲染图：A4纵向一页，正文11pt；手机390px无横向溢出或选项裁切。
- 此次AI单元上下文通过受控响应测试；没有再次调用真实AI服务，也没有改动真实学生成绩。

临时验证证据位于项目 `.nmai/tmp/english-daily-all/`：`tests-final.log`、`browser-report.json`、`print-final/report.json`及对应PDF/截图。`browser-report.json`的早期打印结果由最终 `print-final/report.json`取代。
