# 金花平台知识库

> 这是本项目唯一的“可继续工作”入口。代码回答“是什么”，这里回答“为什么、怎么用、坏了怎么办”。
> 目标：任何人（或任何 AI Agent）在隔了几个月之后，仍能只靠仓库里的文件恢复上下文并安全地继续开发。

## 30 秒上手

```bash
npm install                 # 会自动安装 Git 钩子（prepare）
cp .env.example .env.local  # 填入 Supabase URL / anon key
npm run dev                 # http://localhost:3000
npm run verify              # 提交前的完整校验（harness + lint + typecheck）
```

## 目录导航

| 目录 | 内容 | 什么时候看 |
|---|---|---|
| [`00-overview/`](00-overview/project-brief.md) | 项目定位、架构、术语 | 第一次接触项目；改动前确认边界 |
| [`10-runbooks/`](10-runbooks/local-development.md) | 本地开发、Supabase、Cloudflare 部署、排障 | 要执行具体操作时 |
| [`20-decisions/`](20-decisions/README.md) | 架构决策记录（ADR） | 想改技术方案、或疑惑“为什么这么做”时 |
| [`30-product/`](30-product/roadmap.md) | 路线图、合规与资质 | 做产品/商业/合规判断时 |
| [`40-changes/`](40-changes/README.md) | **每次代码变更的说明（强制）** | 提交前；回溯某次改动时 |
| [`90-history/`](90-history/README.md) | 历史记录与原始材料（只读） | 考古、复盘；不要在这里改现状 |
| [`../memory/`](../memory/README.md) | 当前状态、待决问题、经验教训 | 每轮工作开始时先读 |

## 按角色阅读

**新接手的开发者 / AI Agent**

1. [`memory/current-state.md`](../memory/current-state.md) —— 现在到底处于什么状态
2. [`00-overview/architecture.md`](00-overview/architecture.md) —— 系统怎么跑
3. [`10-runbooks/local-development.md`](10-runbooks/local-development.md) —— 怎么跑起来
4. [`../AGENTS.md`](../AGENTS.md) —— 本仓库的强制工作流

**部署 / 运维**

1. [`10-runbooks/deploy-cloudflare.md`](10-runbooks/deploy-cloudflare.md)
2. [`10-runbooks/supabase.md`](10-runbooks/supabase.md)
3. [`10-runbooks/troubleshooting.md`](10-runbooks/troubleshooting.md)

**产品 / 合规**

1. [`30-product/roadmap.md`](30-product/roadmap.md)
2. [`30-product/compliance.md`](30-product/compliance.md)
3. [`../memory/open-questions.md`](../memory/open-questions.md)

## 维护规则（强约束）

- **代码 / 配置变更**：必须在 `docs/40-changes/` 新增 `YYYY-MM-DD-<slug>.md`，并在同一提交里带上。模板见 [`40-changes/TEMPLATE.md`](40-changes/TEMPLATE.md)。
- **架构或技术选型变化**：新增/更新 [`20-decisions/`](20-decisions/README.md) 下的 ADR，不要只改代码。
- **操作步骤变化**：更新对应 runbook；不要只写在聊天记录里。
- **当前事实变化**（部署地址、环境变量、已知故障、未提交工作）：更新 [`memory/current-state.md`](../memory/current-state.md)。
- **历史材料**：放进 `90-history/`，标注“历史快照”，不要当作当前事实引用。
- **纯文档提交**不需要额外的变更记录，因为文档本身就是记录；但代码/配置提交没有变更记录会被 Git 钩子拒绝。

## 校验与索引

```bash
npm run harness:verify   # 结构、变更记录、技能、链接、密钥、索引
npm run harness:index    # 重新生成 40-changes/README.md 的索引表
npm run harness:doctor   # 检查钩子是否已安装、环境是否就绪
```

修改知识库后请运行 `npm run harness:index`，并把生成的索引一起提交。
