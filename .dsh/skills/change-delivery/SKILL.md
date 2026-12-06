---
name: change-delivery
description: Use for any code or config change in the jinhua-platform repository. Enforces the change-record, verification, commit-message, and knowledge-base update workflow before committing.
---

# 变更交付（Change Delivery）

> 这是本仓库的强制流程。任何 `app/`、`src/`、`package.json`、配置文件的改动都适用。
> 纯文档提交可跳过“变更记录”，但仍要跑链接校验。

## 0. 先读上下文

1. [`memory/current-state.md`](../../../memory/current-state.md)
2. 本任务相关的 `docs/10-runbooks/` 或 `docs/20-decisions/`
3. `git status` / `git log -3`，确认工作区里有没有别人的未提交改动（尤其 `app/page.tsx`）

## 1. 建变更记录

从 [`docs/40-changes/TEMPLATE.md`](../../../docs/40-changes/TEMPLATE.md) 复制：

```bash
cp docs/40-changes/TEMPLATE.md "docs/40-changes/$(date +%F)-<slug>.md"
```

填 frontmatter：

```yaml
---
title: 一句话说明
date: 2026-12-06          # 必须与文件名日期一致
status: draft             # draft | done | reverted | superseded
author: <名字>
scope: app/**, src/**, package.json   # 逗号分隔的 glob，必须覆盖所有受管改动
related: docs/20-decisions/000X-...md  # 可选
---
```

正文必须有五个章节：`变更内容`、`原因`、`影响范围`、`验证方式`、`回滚方案`。

> **scope 是门禁的依据**：提交里所有不在豁免清单内的文件，都必须被 scope 中至少一个 glob 匹配。宁可写宽一点，也不要漏。

## 2. 实现改动

- 保持改动聚焦；不要顺手重构无关文件。
- 不要提交 `.env.local`、`.dev.vars`、`.next`、`.open-next`、`.wrangler`。
- 不要新增硬编码密钥；需要配置就读环境变量。
- 如果改了架构/数据模型/流程，同步新增或更新 ADR。

## 3. 验证

按风险选择，最低要求：

```bash
npm run harness:verify     # 必须
npm run lint               # 改了 TS/TSX
npm run typecheck          # 改了 TS/TSX
npm run build              # 改了构建/依赖/页面
npm run preview            # 改了服务端/部署相关
```

把**实际执行的命令与结果**写进变更记录的「验证方式」。不要写“应该可以”。

## 4. 更新知识库

- 操作步骤变了 → 改对应 runbook
- 当前状态/部署地址/已知问题变了 → 改 `memory/current-state.md`
- 产生新教训 → 补 `memory/lessons.md`
- 新决策 → 加 ADR
- 新技能/改技能 → 改 `.dsh/skills/`
- 运行 `npm run harness:index` 更新变更记录索引

## 5. 提交

```bash
git add <files> docs/40-changes/<your-record>.md docs/40-changes/README.md
git commit -m "feat(scope): 一句话说明" -m "Change-Doc: docs/40-changes/$(date +%F)-<slug>.md"
```

提交信息要求：

- 类型：`feat|fix|docs|refactor|chore|test|ci|perf|style|build|revert`
- 格式：`type(scope): subject`
- 如果提交包含受管代码/配置，正文必须有 `Change-Doc: docs/40-changes/<file>.md`
- 该文件必须已在本次提交中暂存

钩子会自动检查；失败时按提示修，不要用 `--no-verify`。

## 6. 推送

- `pre-push` 会再跑 harness + typecheck。
- 推送到 `main` 会触发 Cloudflare 构建（如果已连接）。
- 推送后按 [`deploy-cloudflare`](../deploy-cloudflare/SKILL.md) 验证线上。

## 完成定义（DoD）

- [ ] 变更记录已建、frontmatter 完整、scope 覆盖
- [ ] 五个章节都有实质内容
- [ ] 验证命令实际跑过，结果写进记录
- [ ] 相关 runbook / ADR / memory 已更新
- [ ] `npm run harness:index` 已执行
- [ ] 提交信息合规，`Change-Doc:` trailer 存在
- [ ] 钩子全绿（没有 `--no-verify`）

## 失败处理

| 钩子报错 | 处理 |
|---|---|
| 找不到变更记录 | 按模板新建并 `git add` |
| scope 未覆盖某文件 | 在 frontmatter 的 scope 里补 glob |
| 缺章节 | 补 `变更内容/原因/影响范围/验证方式/回滚方案` |
| 文件名/日期不匹配 | 改名或改 frontmatter |
| 索引过期 | `npm run harness:index` 后 `git add docs/40-changes/README.md` |
| 检测到疑似密钥 | 删除密钥，改用环境变量；不要加入白名单除非确认是公开值 |
| 文件过大 | 用 Git LFS 或放到对象存储；不要硬塞进仓库 |
