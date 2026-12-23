# 英语学习接入位置

项目目录 `D:\成长\初二英语`；代码仓库 `growing`。先核对当前代码，本文件用于定位，不代替现有实现。

## 源码与单元

- 网页权威源：`growing/app/src/main/assets/web/`。
- Unit 1–8：统一入口 `app-design/english-course.html`，控制器 `student-english-course.js`；基础词表 `english-vocabulary.js`，阅读语法 `english-lessons.js`。`english-unit3-data.js` 在两者之后加载，补充 Unit 3 共享格式数据。现上册这些列表按编号组织；新增册次须扩展为完整单元ID或显式册次映射，不能把同编号上册内容当下册。
- Unit 3 使用统一课堂 `english-course.html?unit=english-8a-03`，词汇和课程来自 english-unit3-data.js。
- Vue：`growing/learning-ui/src/StudentEnglishCourse.vue`、`StudentGrammarScene.vue`；复用 `StudentWordStudy.vue`、`StudentWordFormal.vue`、`StudentWordArtwork.vue`。动画讲练详见 [要点接入](point-scenes.md)。
- 间隔引擎：`app-design/english-word-review.js`。掌握判定：`word-mastery-rules.js`；课程积分与句子闯关见 `english-engine.js`、`english-score.js`、`english-sentence-progress.js`。
- 素材：`app-design/word-study-scenes/`；来源记录在该目录及单元子目录的 `SOURCES.md`。

## 词卡数据与加载

`english-word-study-data.js` 保留 Unit 1 的 `{unitId,words}`。其他单元文件为 `english-word-study-units-245.js`、`english-word-study-units-3678.js`；注册到 `GrowingEnglishWordStudyData.units[fullUnitId]={words:[...]}`。每张卡形如：

```js
{
  id: '稳定词条ID', word: '教材拼写',
  art: 'word-study-scenes/unit2/example.webp',
  scene: '简洁且与画面相符的中文图注',
  example: 'A meaningful example sentence.', translation: '对应的准确译文。',
  collocation: '常见搭配及含义', ipa: '可靠音标（可选）',
  artSource: '原图链接' // 真实生成图使用 generated:true，不能冒称词光原图
}
```

先加载基础词卡数据，再加载单元注册文件；`student-pages.js` 的统一英语课堂分支负责加载。增加文件时更新加载器和 `growing/scripts/build-learning-ui.mjs` 的资源清单。当前 Unit 3 也位于 `app-design` 入口，图片按相同基准解析。

## 存档和调用契约

- 共享课堂key：`growing-english-course-v1:<fullUnitId>`。`words[id].practice` 保存正式练习；`wordReview`、`wordReviewSession` 保存复习；`activeWordRecall` 恢复正式默写。
- 共享正式输入先调用 `recallInput(text)`，再无参数 `submitRecall()`；提交从模型草稿消费答案，不把已经处理的参数再提交一次。
- “词义和词类描述”仍调用控制器 `gradeOral()`，内部用 `word-mastery-rules.js` 的 `gradeDescription(word, answer)` 本地判定；新结果标记 `grader: 'local-description-v1'`，沿用 `word-mastery-v2` 存档及保存重试流程。旧有效 AI 结果继续兼容，不重算或清除。规则测试见 `growing/scripts/word-description-local.test.cjs`，包含全词表标准描述及错误/歧义边界。
- Unit 3 当前 key 同其他单元：`growing-english-course-v1:english-8a-03`；不导入旧 `wordops_8A_unit3`。不要将旧独立课堂判分例外重新带回统一流程。句子成绩另有按完整单元ID隔离的存档。

## 本地构建和同步

从 `growing/learning-ui` 工作目录运行 `node node_modules/vite/bin/vite.js build`。产物是 `dist/learning-ui.js` 和 `dist/learning-ui.css`。

三个本地网页目录：

1. `growing/app/src/main/assets/web/`
2. 项目根的 app-design/（发布机）
3. `growing/cloudflare/public/learn/`

定向同步本次修改的源码、词卡数据、图片和 `app-design/vendor/learning-ui/` 两个产物。更新英语及 Unit 3 入口、动态加载器的资源版本。存在其他会话改动时勿全量覆盖或自动提交、发布。

统一课堂回归请运行 growing/scripts/english-unit3-shared.test.cjs、english-word-study-data.test.cjs 和 student-english-course.test.cjs。
