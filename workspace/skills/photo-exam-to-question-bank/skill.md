---
name: photo-exam-to-question-bank
description: 后台拍照试卷处理入口。用于 GLM-OCR 识别、原图复核、SVG 电子净卷、账户所属单元知识点题库与个人错题关联，以及后台处理任务的恢复和维护。
---

# 拍照试卷处理技能入口

本入口与项目后台使用同一技能。执行或修改本流程前，读取[后台技能源](../../../growing/cloudflare/skills/photo-exam-to-question-bank/skill.md)，按其中契约调用项目现有处理链路。

后台运行时约束在 [policy.json](../../../growing/cloudflare/skills/photo-exam-to-question-bank/policy.json)，部署与验证说明在[操作文档](../../../growing/docs/photo-processing-agent.md)。维护规则以后台源为准，避免项目入口与服务端各保存一套不同流程。

GLM-OCR 密钥由后台配置项 `ZHIPU_API_KEY` 读取，不在技能文件、客户端或对话输出中保存明文密钥。已有成功 OCR 与阶段结果优先复用；不因重复调用技能而重复上传、重新评分或写入题库。

由 Agent 执行数学题录入任务时，在题干、题图及答案核准后，继续使用 [math-question-media](../math-question-media/skill.md) 自动评估文字/视频/二维/三维，选中题预生成并按账号、题目 ID 与版本关联后台。未核准题保持待复核；媒体失败不覆盖原题和成绩。此技能联动是 Agent 工作流程，不表示后台 OCR 队列已能自动运行本机视频或几何制作引擎。
