# 要点动画讲练接入

权威源：`growing/app/src/main/assets/web/app-design/`。以下路径相对该目录。

## 数据与入口

- `english-course.html?unit=<完整单元ID>` 是统一英语课堂；Unit 3 数据另存于 `english-unit3-data.js`，使用同一控制器与 Vue 组件。
- `grammar-scenes/course-registry.js` 提供 `GrowingEnglishPointCourses.define(unitId,{lessons})`、`get(unitId)` 及 `assets` 加载清单。新增单元必须更新明确清单，不能把 URL 参数直接拼成任意脚本路径。
- `grammar-scenes/unitN-content.js` 是单元内容。`lessons` 的键要与原课程 lesson ID 一致；每课 `{tab,points:[...]}`。

```js
{
 id: '稳定要点ID', title: 'TAB标题', rule: '一条核心规则',
 pitfall: '容易混淆之处', sentence: '英文例句', translation: '准确译文',
 explain: '简明解释',
 animation: {
  kind: 'sequence', actors: ['角色'],
  labels: ['分镜一', '分镜二', '分镜三']
 },
 rows: [ /* 恰好10项：[题干, '正确选项|干扰项|干扰项', 解析] */ ]
}
```

文本使用纯文本，不传 HTML。注册器轮换选项位置并生成 `<unit>-<lesson>-<point>-<序号>` 稳定题号，题号已使用后不能换成不同题意。当前 `rows` 仅表示原创题；若引入核实真题，应明确扩展题源字段和验证，不能通过该接口冒称真题。

现有十题已采用混合题型：`unitN-fill.js` 调用 `GrowingEnglishPointCourses.mix(unitId,data)`，按 `lessonId.pointId` 配置五道填写题，保留原前五道选择题。每行 `题干|答案|解析`，`___` 与答案一一对应；多空答案用分号分隔，等价形式用斜杠分隔。新题使用独立 `-fill-v1-6` 至 `-fill-v1-10` 题号，原后五道选择题留在 `legacyQuestions` 供读旧档。加载按 `assets` 顺序执行，不能并发先加载填写题再加载单元。

默认演示由 `point-demo-data.js` 按完整单元ID、lesson ID、point ID配置，`point-demo.js` 渲染，样式在 `point-demo.css`。当前86点采用20个情境证据演示、64个词句对照和2个有教学意义的过桥动作演示。`course-load.js` 校验每点有对应配置。原 `animation` 元数据保留兼容，统一入口不再加载 `course-scenes.js` 的通用小人模板。

`evidence` 提供 prompt、conclusion 和 lines（英文、译文、判断理由、是否相关）；点击句子解释其作用，再显示归纳。`sentence` 提供 before / after、两句译文和 note，用方括号标出需要观察的词句；逐步显示对照与解释。两者均用纯文本渲染，交互不计分、不写练习存档；不能用已完成演示冒充做对十题。对照句可以表达不同意思，必须准确说明变化，不能把逻辑不等价的两句称为同义改写。

仅 `motion` 使用原版 MIT `stick.js` 场景，当前为 Unit 5 的 see-do / see-doing。保留播放、暂停、当前分镜范围、减少动态效果的静态关键帧、LICENSE及来源记录。新增动作演示必须能解释动作或观察关系，不将无法测量的品质编成数值，不用无关动作代替知识表达。

`english-point-scenes.html` 按完整ID加载课程；`course-load.js` 完成后发送 `english-points-ready`。`StudentGrammarScene.vue` 连接父课堂动作 `pointRead`、`pointSave`。Unit 5 原资源、题号、`english-unit5-scenes.html` 与旧接口别名保留兼容。

## 存档与计分

统一 key：`growing-english-course-v1:<完整单元ID>`。记录在 `pointPractice[lessonId][pointId]`：

```js
{version:1,index:0,answers:{'稳定题号':{choice:0,checked:true}},best:0,total:10}
```

只有提交且正确才计1分，10/10才通过。父控制器读取最新整档，仅更新本要点，保留未知字段及其他历史；比较期望旧值避免跨页面覆盖。best按实际答案重新计算，拒绝伪造分数/外来题号。保存失败锁住离开与切题，重试成功后解除；账户生命周期检查仍执行。

填写题答案为 `{texts:['每空输入'],checked:false}`，草稿逐次保存。混合题记录带 `questionSet:'mixed-fill-v1'`；`practice.savedRecord` 重新计算本版成绩，将旧选择题最好成绩保存在 `legacyBest`，并保留原答案。掌握判断使用 `practice.best` / `practice.score`，不能直接拿旧 `best:10` 当作新填空已通过。英文大小写及首尾空格规范化，其他等价形式仅以题库明确列出的答案为准。

Unit 3 使用新的共享存档，不导入原 `wordops_8A_unit3`；这是用户本次明确的重整要求，不作为其他迁移默认。

## 验收与本地同步

- 验证每点10题、6/2/1/1、ID唯一、选项唯一、答案与解析一致、课堂全部lesson有映射。
- 注册器与共享控制器测试覆盖单元隔离、空答案不计分、旧档保留、保存失败/重试、并发冲突及账户失效。
- 运行 `growing/learning-ui` 的真实 Vite 构建。桌面和手机浏览器检查所有入口、TAB对应内容、动画关键帧及播放暂停、题目反馈和恢复。实际看截图；文字断言不替代视觉检查。
- 定向同步受影响文件和 Vue bundle 到项目根、Android web根、`growing/cloudflare/public/learn`。更新 `build-learning-ui.mjs` 清单；有其他会话工作时不全量stage覆盖。技能修改后调用项目技能重载接口，不自动发布。
