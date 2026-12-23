# 当前项目接入

这些是本项目定位线索，开工时核对实际文件、入口、局部 AGENTS.md 和 package.json；不要把版本或旧目录结构当永久事实。

| 范围 | 定位线索 |
| --- | --- |
| 学习页面 Vue/Vant 源码 | `growing/learning-ui/src/` |
| 网页入口、旧页面脚本及样式 | `growing/app/src/main/assets/web/app-design/` |
| 管理后台 | `growing/console-web/`，有独立目录约定 |
| 平台壳 | `growing/platform-web/` |
| 服务端 | `growing/cloudflare/src/` |

## 改对源文件

- `growing` 是嵌套仓库，根目录也是仓库。Git 操作先确认对应仓库；不因技能执行自动提交。
- 新旧学习入口并存，可能同时存在 `student-english-course.js` / `english-course.js`、`student-math-course.js` / `math-course.js`。先追踪当前运行入口，防止只改到未使用文件。
- `vendor/learning-ui/learning-ui.js` 和 CSS 是构建产物，不手改。Vue 构建同步入口为 `node growing/scripts/build-learning-ui.mjs`，从项目根执行；先读脚本核对其当前行为。`--stage-only` 仅同步，不能称编译验证。
- 网页存在 `growing/app/src/main/assets/web/`、根 `app-design/`、`growing/cloudflare/public/learn/app-design/` 等副本。沿用构建同步机制；某些旧脚本存在例外时核对来源和内容一致性，不盲目覆盖整目录。
- Vue scoped 样式不能阻止外部父级选择器影响子组件。尺寸异常时检查 computed style 和选择器来源，尤其按钮 min-height、padding 与字体继承。

## 不破坏学习状态

本机课堂预览统一使用 `python growing/scripts/start-local-course.py`，默认端口为 8797；已有页面使用其他端口时加 `--port <原端口>`。涉及 AI 评测的课堂不要用 `python -m http.server`：静态服务器没有同源 AI 配置接口，会显示“本地 AI 服务未就绪”。验收前确认当前页面所在端口的 `/api/local-course-ai/health` 返回 `service: growing-local-course`，并在独立浏览器存储中验证 AI 配置可用。

保留用户正在使用的主机名和端口，避免更换 origin 后看不到原有草稿及进度。替换旧预览服务前，核对监听 PID、命令行和公开目录均属于本项目；不要停止未知进程。启动器遇到其他服务占用端口会报错，不会自动结束该进程。

视觉修改不得意外重置答案、草稿、画布、计时、展开状态或成绩。定时刷新曾触发答案重新初始化：对 watch、key、组件挂载和模型替换的修改，要验证“作答后继续计时/刷新局部数据，答案仍保留”。

涉及课程题量、批改计分或记录存储时，再读取相应业务技能；单纯样式调整不需要全部加载：

- [course-practice](../../course-practice/skill.md)：练习分层、计分及历史成绩兼容。
- [english-course-study](../../english-course-study/skill.md)：英语课程、默写及复习流程。
- [minimal-learning-ui](../../minimal-learning-ui/skill.md)：试卷作答、AI解答/批改和画布。
- [photo-exam-to-question-bank](../../photo-exam-to-question-bank/skill.md)：拍照识别和题库归属。

本项目倾向简洁、任务优先，减少不影响操作的解释小字；这不等于隐藏字段标签、校验错误或必要反馈。先判断文字作用，再删除。

构建、同步、浏览器验证与线上发布是不同操作。只有当前任务已授权发布才执行发布流程；技能自身不授予部署、改账号或改全局设置权限。
