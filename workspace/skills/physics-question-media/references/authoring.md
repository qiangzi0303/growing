# 工程制作、打包与验收

## 依赖与单题工程

当前可复用的持久运行时是 [physics-concept-video/assets/runtime](../../physics-concept-video/assets/runtime/)，包含 `engine.js`、`phys.js`、`player.js`、`index.html`、字体、配音和渲染程序。沿用 [制作工具说明](../../physics-concept-video/references/authoring.md)，保留该技能根目录的 `NOTICE` 和 `LICENSE.edulab`。不要从 `.nmai/tmp/edulab-native/` 加载运行时，也不默认另装整套上游。

先核对解释器与依赖。本机已验证解释器为 `D:\AI\numa\python313\python.exe`；实际运行时检查 Node、FFmpeg 和共享 Playwright。不要因系统 `python` 缺包而重装整套工具。PowerShell 版本先查，不执行上游 Bash/macOS 命令。

单题目录建议：

```text
<安全题目键>/<contentHash>/
  source-question.json    原始题目、题图版本、来源
  manifest.json           选型、身份、状态、成品校验信息
  solution-card.md        独立解题卡与复核
  solution/              单份题目精讲源工程与构建结果
  artifacts/<sha256>/     已验收的便携成品
  verification.md         物理、画面、声音、浏览器与接入记录
  NOTICE / LICENSE.edulab
```

首次制作时把完整 `assets/runtime/` 复制到尚不存在的 `solution/`，再独立编写 `episode.json`、`script.json`、`storyboard.md`、`anim.js`，添加原题图（需要时）。复制前验证目标在项目内、不会覆盖已有工作。`lesson.py init` 固定生成 concept/solution 双工程，**没有单题初始化开关**；本技能直接复制持久运行时，不制造空 concept 冒充知识点成品。

`engine.js` 保持原样；本题模型、图形和分幕写入 `anim.js`。共享道具仅在确有复用需求且验证后修改 `phys.js`。不要把熔化/斜面示例改标题当成新题。

写动画前读取 [引擎接口](../../physics-concept-video/references/animation.md)、[脚本格式](../../physics-concept-video/references/script-writing.md)、[读音规范](../../physics-concept-video/references/pronunciation.md)；分镜参考 [视觉动作](../../physics-concept-video/references/visual-design.md)。上游高中题仅供技术参考，解题方法按本技能初中规范。

## 构建顺序

保持工作目录为项目根。以下命令中的工程路径须替换为已核实的单题 `solution/` 相对路径，每步独立检查退出码：

```powershell
& 'D:\AI\numa\python313\python.exe' -P '.nmai/skills/physics-concept-video/scripts/lesson.py' check --project '<单题solution相对路径>'
& 'D:\AI\numa\python313\python.exe' -P '.nmai/skills/physics-concept-video/scripts/lesson.py' preview --project '<单题solution相对路径>'
& 'D:\AI\numa\python313\python.exe' -P '.nmai/skills/physics-concept-video/scripts/lesson.py' motion --project '<单题solution相对路径>'
& 'D:\AI\numa\python313\python.exe' -P '.nmai/skills/physics-concept-video/scripts/lesson.py' stills --project '<单题solution相对路径>'
& 'D:\AI\numa\python313\python.exe' -P '.nmai/skills/physics-concept-video/scripts/contact_sheet.py' '<单题solution相对路径>'
```

实际打开拼图并检查每幕及关键转折。修正后运行同一 `lesson.py` 的 `audio`（默认 Edge 云希）、`asr`（环境支持时）、`motion`、`stills`，重新生成并查看拼图。命令接口均为 `<阶段> --project <工程路径>`。`preview` 会覆盖时间轴；最终必须是真实音频版本且没有 `preview_only`。配音失败不得静默降级为无声成品；保留源工程和失败日志。

`tts` 使用能自然朗读的中文，数字和单位口语化；`zh` 保留规范公式与单位。处理多音字，脚本与读音检查修到通过。按句时间点驱动画面，真实配音后重新校准，不能硬写秒数。工程无需额外背景音乐时不添加，以免干扰题目讲解。

工具当前把完整构建日志写在 `.nmai/tmp/physics-concept-video/`；在本题记录中引用实际路径，不假称已使用本技能专属日志目录。其余临时截图/检查记录使用本技能任务目录。禁止将完整 data URI 或二进制内容打印到终端。

## 成品与真实验收

- 源工程 `index.html` 可本地预览，但上传成品必须自包含 HTML 或目标服务实际支持的格式。内联/打包音频、字体、图片、时间轴和脚本；不依赖盘符、临时目录、技能目录、localhost 或外部 CDN。
- 项目当前 `growing/scripts/package-physics-media.py` 固定处理物态变化知识点双视频，还会重写知识点目录清单，**不可直接用于通用单题**。未来制作需要从中抽取并验证通用打包能力，不能仅修改固定路径后批量运行。新技能本身不声称已提供单题打包器。
- 在隔离静态目录和实际目标沙盒播放器中检验便携性，验证音频播放/暂停、拖动、重播、静音、字幕同步、手机可读性、无横向溢出；原题过长时分幕放大关键区域，不能缩成看不清的截图。
- 有沙盒限制时验证播放器 URL/history 操作、资源策略与消息协议；父页面检查消息来源窗口、类型、当前题目/版本，切题切账号销毁旧实例。纯播放成品不能自带批改/解锁权威状态。
- 查看真实关键帧，重点核对读数、受力、光路、电路和图像转折；动画检查通过不代表物理正确。浏览器技术播放通过也不代表已人工试听；ASR跳过单独记明，不能写“听写通过”。
- 只有用户要求 MP4，或已明确的目标交付必须采用且支持 MP4 时才导出，核对时长、声画、字幕和文件校验。当前物理知识点接口只接受 HTML，不能把 MP4 当作现成可上传格式。
- 固化成品 SHA256、字节数、依赖来源、验证环境和未验证项；复用已验收版本，失败仅重试缺失步骤，不重复合成未改动句子。
