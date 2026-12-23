# 成品打包与后台保存

## 生成清单

源文件使用实际课堂原题对象，不使用填入学生草稿后的展示对象。原资料题取 `bank.questions` 中该题，传其 `bank.revision`；普通应用题保留 topic 和应用题 ID。拍照题选入应用后，使用包含 `sourcePhoto` 的完整应用题对象，保留外层槽位 ID、知识点、原题 UUID、题面及题图修订号。

共享指纹实现位于 `growing/shared/question-media.mjs`，不要自行实现第二种哈希算法。动态草稿不进入指纹；题干、答案、解析、图示与版本进入。引用图片在原 URL 下替换内容时，必须同时更新原题 `mediaRevision` 或 `mediaFigureHashes`；拍照题更新 `figureVersion`。否则客户端不会主动重新下载题图来检测变化。

数学/浏览器/可移植性验收后，保存真实 `verification.json`，至少包含 `math`、`browser`、`portable` 三个值为 `passed` 的字段，并记录实际检查和报告路径。不为通过打包伪造验收结果。

从项目根执行（占位路径换成本次真实文件）：

```powershell
node growing/scripts/prepare-question-media.mjs --question '.nmai/tmp/math-question-media/本次/原题.json' --file '本次成品.html' --mode interactive-2d --unit math-8a-04 --bank '实际题库revision' --title '等面积动点' --reason '拖动点观察面积变化与两个解' --verification '.nmai/tmp/math-question-media/本次/verification.json'
```

交互讲题视频使用 `--mode video` 和自包含 `lesson.html`（`text/html`，上限 25 MiB）。内联播放器、音频、字幕时间轴、动画、题目、公式库和字体。验收片内考核与回看后再打包。明确指定的线性 MP4 上限 100 MiB，不能承载作答。三维用 `--mode interactive-3d`。普通应用没有源题库版本时省略 `--bank`。私人拍照应用题必须加 `--student 实际学生UUID`。

脚本只读取项目内文件，默认生成 `数学/题目讲解/<身份哈希>/<内容指纹>/<文件哈希>/`，包含 `manifest.json`、`question.json` 和 `lesson.html/mp4`，状态为 `pending-upload`。它检查静态依赖、计算真实文件 SHA256 和大小，不替代浏览器验收，也不自动上传。

## 保存与启用

目标后台部署新接口及迁移后，管理员打开 `/console/question-media`（菜单“题目讲解”）：

1. 选择打包得到的 `manifest.json` 和对应 `lesson.html/mp4`。
2. “保存成品”创建题目关联并上传文件；前后端均核对真实 SHA256 和大小。失败保留输入，重试复用相同成品。
3. “预览”检查保存后的文件，再点“发布”让该题问号显示资源标识。“发布”在此指启用一条讲解资源，不等于部署网站。
4. 需要撤回时“停用”。相同内容版本可保留不同形式；新内容版本发布时停用旧版本所有形式，迟到的旧任务不得重新覆盖。

Agent 可在已授权目标服务与管理员会话下调用同一组 API，不能把后台登录凭据写进清单、脚本或成品，也不能使用 NumaAI BackSys 地址冒充本项目后台。没有可用登录上下文/目标尚未部署时，交付待上传包并说明实际状态，不能猜端口、假称已保存或自动部署。

学生看到标识不等于已解锁。现有应用练习未提交前不显示问号的规则不变；三栏题可提前看到资源类型。播放前同步学习记录，服务端复核解锁。独立拍照试卷页沿用其原有 AI 解答入口，本次逐题媒体入口覆盖课程问号及相应手写详情；拍照题被选入应用练习时按原题私有身份关联。
