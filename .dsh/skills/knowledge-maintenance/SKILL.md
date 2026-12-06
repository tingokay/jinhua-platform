---
name: knowledge-maintenance
description: Use after a change to decide which docs, ADRs, memory files, and skills must be updated, then regenerate the change index and verify links and structure.
---

# 知识库维护

> 目标：让仓库在几个月后仍能“自己解释自己”。
> 入口：[`docs/README.md`](../../../docs/README.md)　记忆：[`memory/README.md`](../../../memory/README.md)

## 决策树：这次该更新什么？

| 你改了什么 | 必须更新 |
|---|---|
| 页面/接口/业务逻辑 | `docs/40-changes/YYYY-MM-DD-*.md` |
| 技术选型/数据模型/部署方式 | 新增或更新 `docs/20-decisions/` ADR |
| 操作步骤（安装/部署/配置） | 对应 `docs/10-runbooks/` |
| 当前部署地址/版本/已知问题 | `memory/current-state.md` |
| 待拍板的问题 | `memory/open-questions.md` |
| 踩坑/事故教训 | `memory/lessons.md` + 必要时 runbook |
| 新目录/脚本/命令 | `AGENTS.md`、`docs/README.md`、`README.md` |
| 新技能 | `.dsh/skills/<name>/SKILL.md` + `.dsh/README.md` |

## 写完后的固定动作

```bash
npm run harness:index     # 重新生成变更记录索引
npm run harness:verify    # 结构、frontmatter、链接、技能、密钥
```

如果 `harness:verify` 报链接失败：

- 相对路径以**当前文件所在目录**为基准
- 目录链接要指向 `README.md` 或具体文件
- 外部链接（http/https）不检查
- 改了文件名要全局搜索旧引用

## 文风

- 中文为主，技术名词保留英文。
- 先结论，后细节；能用表格就不用长段落。
- 每条事实带日期或“以 Dashboard 为准”。
- 不写“应该可以”“大概”；写实际验证结果。
- 历史文件标注“历史快照”，不要偷偷改历史结论；用“事后修正”小节补充。

## 防止腐烂

- 每季度跑一次 `npm run harness:verify`，修复失效链接。
- 部署/版本变更时，优先更新 `memory/current-state.md`。
- 发现文档与代码不一致：以代码为准，改文档；如果代码是错的，先修代码并写变更记录。
- 不要保留“三份互相矛盾”的同一份说明：保留一份当前版 + 历史归档。
