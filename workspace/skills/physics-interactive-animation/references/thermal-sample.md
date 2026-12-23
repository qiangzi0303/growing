# 物态变化：Math-To-Manim 方法的网页改编

这份样板是原创 Vue/SVG 分幕交互，不是 Manim 视频或上游代码直接运行。依据见 [参考来源](math-to-manim.md)。借鉴实际落点：先用白话提出可观察问题；每点四幕；放大关键关系后回到全景；物体、曲线和读数共用模型；用珊瑚色指能量、蓝色指液态、浅色指冰。

## 代码与覆盖

- `growing/learning-ui/src/PhysicsThermalStory.vue`：新舞台、分幕导航、局部放大、暂停/重播、时间定位、参数和独立读数。
- `growing/learning-ui/src/thermal-story-model.js`：8点各自的分镜和参数；纯函数给出任意进度的状态，便于回看与边界检验。
- `StudentMathCourse.vue`：对8个热学节点挂载此组件，保留原题目ID与课堂记录；其余四章使用独立的 `PhysicsChapterStory.vue`，见 [五单元规范](chapter-story-standard.md)。
- 教材文字与重点卡：`physics-thermal.js` 中每点 `textbook` 保存 `concepts / examPoints / mistakes / comparison / sections`；`PhysicsTextbookReading.vue` 展示定义和蓝色/橙红色重点卡。已移除单独温度计操作、酒精灯操作和页面来源脚注，出处仍保存在数据中。

| 节点 | 画面与关键关系 |
| --- | --- |
| phy-temperature | 容器内温度计、液柱特写、等待稳定曲线；玻璃泡位置与视线条件 |
| phy-cooling | 热水向环境放热、温差柱对比、逐渐变缓的降温曲线 |
| phy-evaporation | 两杯等量液体、表面逸出特写、只改表面积/温度/空气流动之一 |
| phy-boiling | 升温、达到100 °C、内部气泡和平台、关热源后不能维持沸腾 |
| phy-liquid | 冷杯外壁、水蒸气至液滴特写、露点阈值、聚滴 |
| phy-melting | 固态、冰水界面、平台、全部相变后温度再变；熔化/凝固两向 |
| phy-sublimation | 固气直接互变、无液态中间环节、吸放热；干冰/结霜两种观察对象 |
| phy-water-cycle | 水面、高空、降水、河海；降雨与降雪融雪两条简化路径 |

## 物理与时间约定

- 熔化/凝固：标准大气压下纯冰水，冰/水比热2100/4200 J/(kg·°C)，熔化潜热334000 J/kg；分幕在开始相变、相变中点、结束相变处对齐。
- 沸腾：标准大气压纯水20→100 °C，再汽化初始质量的10%；潜热取2.26×10⁶ J/kg。关闭供热冻结当前热量，不冒充已实现随后的散热过程。
- 热量与功率决定显示的物理过程时间。播放时间32秒仅为讲解时间；时间轴按分镜分配节奏，物理时间不必匀速。
- 冷却为固定系数的牛顿冷却近似；温度计为指数响应演示。蒸发、液化、升华及水循环为定性示意，不能将演示进度、粒子数或水滴大小当作测量结果。
- 切知识点/标签时销毁动画帧；改变参数时暂停并重新计算当前分幕；到终点停止，重播从头开始；后台页面自动暂停。

## 验收入口

`node --test test/thermal-story.test.js test/student-math-component.test.js`（在 `growing/learning-ui` 下运行）。构建 `npm --prefix growing/learning-ui run build`。

浏览器逐点检查全部4幕，遍历控件边界，验证暂停与重播、390px手机布局及放大、每点10题和切标签保留选择。当前任务截图与脚本位于 `.nmai/tmp/thermal-story/` 和 `.nmai/tmp/thermal-story-browser.py`，它们是临时验收材料，未来修改需要重新验证。

入口 HTML 和 bundle 的版本号一起更新；`growing/scripts/build-learning-ui.mjs` 中物理入口的专用版本规则须同步，防止后续构建把入口改回旧版本。
