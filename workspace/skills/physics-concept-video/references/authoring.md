# 制作方法与工具

**普通物理知识点视频先按[快速制作标准](fast-production.md)直接制作交付。** 使用纯中文片尾考核版样板，只执行所需的生成步骤。本文旧版样板、双语模板和预览流程仅供技术参考，不能覆盖快速制作标准。

## 持久来源与样板

蓝图风格沿用《熔化和凝固》，教学与交互参考《沸腾需要持续吸热》。新课通过 `lesson.py init` 使用技能自带的 `assets/concept/`，仅从 `assets/runtime/` 补入字体、物理道具、读音工具和渲染脚本。用 `daily-quiz.mjs` 导出片尾题和整幕回看位置，配音后用 `diagnosis.mjs` 生成本课追问和逐句回看位置。所需输入见[教学制作与错因诊断](teaching.md)。

本技能 `assets/runtime/` 提供已验证的 EduLab `engine.js`、`phys.js`、Windows 适配 `build_audio.py` / `render.mjs`、播放器与字体、读音词表；不依赖 `.nmai/tmp` 中的源码。保留根目录 `LICENSE.edulab` 与 `NOTICE`。原始参考 https://github.com/qiangzi0303/edulab ，原版权归属见 NOTICE；未声称使用 Manim 渲染。

`engine.js` 保持不变。公用物理道具可在核验后扩展 `phys.js`；本题图形、解析解、定性模型和分幕写入 `anim.js`。Windows 适配增加 FFmpeg 路径、共享 Playwright 包和 Edge 浏览器回退；配音中的滑动平均优化与原卷积数学等值。

## 正式讲练工程结构

普通概念视频只需按[快速制作标准](fast-production.md)交付 `concept/index.html` 和运行资源。下列正式映射、验收记录和独立精讲按任务范围处理，未做验收时不生成验收报告。

持久工作保存到 `物理/知识点视频/<unitId>/<nodeId>/<contentVersion>/`，ID 使用真实安全标识（仅字母、数字、短横线、下划线），不直接拼题干或用户路径。临时截图、日志与测试账号记录放 `.nmai/tmp/physics-concept-video/<任务>/`。

```text
lesson.json           知识点、题目、内容版本、资源与状态映射
source-question.json  核准的题干、选项、答案、解析、来源与题图版本
source-question.json  仅旧配套题归档时需要
concept/              中文概念讲解、独立 intro.webp 和已具备的片内考核
teaching/             教学目标及按需生成的独立审核材料，仅供制作
solution/             仅明确要求旧配套精讲时用 --with-solution 生成
verification.md       物理复核、浏览器/截图/配音验证及限制
```

`lesson.json` 的制作清单至少包含 `schemaVersion:1`、`subject:"physics"`、`unitId`、`nodeId`、`contentVersion`、`concept.entry`、`status`。仅旧配套登记 `questionId`、`solution.entry`。状态可为 `draft`、`needs-review`、`verified-local`、`pending-integration`、`integrated`；这只是制作清单，不冒充现有后台 API。保存真实文件哈希和题图版本，接后台时采用后台核准的版本算法。

纯讲解按[第十章规则](fast-production.md#第十章课堂与片头规则)使用 `--lecture-only`。以下考核与诊断仅对首轮齐全的课程适用。概念播放器固定为 `concept` 模式。片尾按[选题与计分规则](fast-production.md#片尾考核标准)导入本知识点每日一练的首轮四题。正式配套题的精讲、音轨与分幕只能放在独立的 `solution/`，权限由宿主和后端控制。根目录正式映射与 `production/lesson.json` 用途不同。交付播放器保留 `recall-voice.js`、`recall-pcm.js` 及生成的两份诊断脚本。不得将制作档案、封存题、试答结果或个人作答打入成品。

每个工程需作者创建：`episode.json`（title/output_name 等）、`script.json`、`storyboard.md`、`anim.js`；需要原题图片时添加 `problem.png`，并实际打开核对。不得把初始化出来的空工程当成已制作。

## Windows 构建

工作目录保持项目根，使用 `scripts/lesson.py`。初始化只复制运行时，不生成或冒充教学内容：

```powershell
python -P .nmai/skills/physics-concept-video/scripts/lesson.py init --project '物理/知识点视频/真实单元/真实节点/真实版本'
```

按快速制作标准执行 `audio` 和 `scripts/poster.py <版本目录>/concept`。以下预览与检查命令仅在明确要求时使用。

```powershell
python -P .nmai/skills/physics-concept-video/scripts/lesson.py check --project '<工程相对路径>'
python -P .nmai/skills/physics-concept-video/scripts/lesson.py preview --project '<工程相对路径>'
python -P .nmai/skills/physics-concept-video/scripts/lesson.py motion --project '<工程相对路径>'
python -P .nmai/skills/physics-concept-video/scripts/lesson.py stills --project '<工程相对路径>'
python -P .nmai/skills/physics-concept-video/scripts/contact_sheet.py '<工程相对路径>'
```

实际看拼图，修正遮挡、字幕、物理错误与无意义动作后，再执行 `audio`、`asr`、`motion`、`stills`。ASR 跳过不能写成通过。`preview` 会覆盖时间轴，交付前必须恢复 `audio`，确认没有 `preview_only`。只有用户需要 MP4 时运行 `video`。

当前解释器有 Edge TTS、numpy、requests、pypinyin、Pillow；共享 Node Playwright 在 `.nmai/skills/edu-math-video/lesson/node_modules/playwright`。FFmpeg 优先用已设置 `FFMPEG` 或系统 PATH，其次 imageio-ffmpeg。脚本逐项报缺失，不自动下载浏览器或重复安装。Edge 默认云希 -5%，只设当前进程环境，不改项目 `.env`。包缺失时先核对实际解释器再按缺失项安装，不重装整套依赖。

所有原生构建输出完整保存到 `.nmai/tmp/physics-concept-video/` 日志，终端仅显示结果和路径，避免 data-URI 堆栈污染对话。

用户明确指定时可用 `--engine glm`、`--voice <音色>`、`--speed <0.5到2>` 覆盖默认；GLM 需其合法配置，不能因此替换已确认的 Edge。其他引擎先补并验证对应适配，不编造支持。

题图工具为 `scripts/make_problem_png.py`（文字题生成净图和条件框）与 `scripts/problem_boxes.py`（原图裁切、网格、框线核验）。公式复杂或含实验装置时优先沿用核准原图，生成后实际查看，不只检查文件存在。

## 预览与正式接入

本地服务必须支持 Range，避免音频拖动回到零。可参照 `physics_melting_edulab/serve.py` 和独立后台启动器，但新工程只暴露其成品目录，不能暴露项目根或凭据文件。本地链接只用于验收。

正式观看时只加载便携成品，字体、图和音频相对引用齐全；不得依赖技能目录或开发机路径。先检查目标后台支持的资源形式，再选静态资源目录、独立自包含 HTML 或 MP4，避免把多文件目录塞进仅支持单文件的接口。概念和题目精讲分别发布/鉴权；交互区作答、解锁与正式复述由宿主负责。
