# 项目记忆（Memory）

> 代码是“事实”，`memory/` 是“当前上下文”。它帮助下一轮工作快速恢复状态，不替代文档。
> 更新原则：**短、准、可核对、带日期**。不要把整篇文档复制进来。

## 文件

| 文件 | 用途 | 更新时机 |
|---|---|---|
| [`current-state.md`](current-state.md) | 当前仓库/部署/数据/环境的快照 | 每次合并、部署、环境变更后 |
| [`open-questions.md`](open-questions.md) | 需要人拍板的问题 | 出现/解决时 |
| [`lessons.md`](lessons.md) | 可复用的经验教训 | 事故复盘后 |

## 给 AI Agent 的读取顺序

1. `memory/current-state.md` —— 先知道现在处于什么状态
2. `docs/README.md` —— 找对应主题
3. 对应 runbook / ADR
4. `.dsh/skills/change-delivery/SKILL.md` —— 动手前确认强制流程

## 什么不该写在这里

- 密钥、token、密码、用户隐私
- 可以从代码直接看出的实现细节（写进架构文档）
- 长篇历史（放 `docs/90-history/`）
- 未经验证的猜测（标记为“待确认”或放 `open-questions.md`）

## 过期处理

- 每条事实尽量带日期；超过一个月的“当前状态”要重新核对。
- 被推翻的结论不要静默删除：在 `lessons.md` 里保留“当时为什么错”。
- 部署地址、版本号、域名变化时，优先更新 `current-state.md`，再更新 runbook。
