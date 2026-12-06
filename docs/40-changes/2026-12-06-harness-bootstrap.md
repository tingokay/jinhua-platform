---
title: 建立 Harness 工程框架：知识库、记忆、技能与提交门禁
date: 2026-12-06
status: done
author: lead
scope: package.json, .gitignore, .env.example, .dev.vars.example, .nvmrc, README.md, AGENTS.md, CLAUDE.md, CHANGELOG.md, docs/**, memory/**, .dsh/**, .harness/**, .githooks/**, .github/**
related: docs/20-decisions/0003-harness-engineering.md
---

# 建立 Harness 工程框架

## 变更内容

- **知识库**：把根目录散落的 5 个 md 与 2 个 docx 归档到 `docs/`，按概览、Runbook、ADR、产品、变更、历史分层；新增知识库索引 `docs/README.md`。
- **新文档**：
  - `docs/00-overview/`：项目简介、架构、术语表
  - `docs/10-runbooks/`：本地开发、Supabase、Cloudflare 部署、排障
  - `docs/20-decisions/`：ADR 索引、模板、0001–0004
  - `docs/30-product/`：路线图（原长期规划）、合规与资质
  - `docs/40-changes/`：模板、索引、本条记录
  - `docs/90-history/`：事故记录、Netlify 清单、Cloudflare 旧笔记、依赖修复记录、上线复盘、原始 docx
- **记忆**：新增 `memory/current-state.md`、`open-questions.md`、`lessons.md`、`README.md`。
- **技能**：新增 `.dsh/skills/` 下 5 个项目技能：`change-delivery`、`deploy-cloudflare`、`supabase-ops`、`incident-triage`、`knowledge-maintenance`。
- **入口**：重写 `README.md`；新增 `AGENTS.md`（Agent 强制工作流）；新增 `CLAUDE.md` 指向 `AGENTS.md`；新增 `CHANGELOG.md`。
- **门禁**：
  - `.harness/scripts/`：`pre-commit`、`commit-msg`、`verify`、`index`、`doctor`、`install-hooks`、公共库
  - `.githooks/`：`pre-commit`、`commit-msg`、`pre-push`
  - `.harness/config.json`：受管路径、必填章节、密钥规则、文件大小上限
  - `package.json`：新增 `prepare`、`harness:*`、`typecheck`、`verify` 脚本
  - `.github/workflows/ci.yml`：harness + lint + typecheck + build
- **配置**：新增 `.env.example`、`.dev.vars.example`；更新 `.gitignore` 忽略本地缓存与钩子生成物（如有）。
- **不改运行时代码**：`app/`、`src/` 的业务逻辑本次不动；工作区里未提交的 `app/page.tsx` 改版保持原样，不纳入本次提交。

## 原因

- 项目在短时间内反复出现“修好又坏”的循环：文档散落、结论过时、排障经验留在聊天里、部署平台与站点身份混淆。
- 没有变更记录与门禁，任何提交都可能悄悄破坏构建或部署；AI Agent 接手时缺少稳定上下文。
- 需要一个可执行的框架，而不是“请大家记得写文档”：用 Git 钩子 + CI 把规则变成拒绝。

## 影响范围

- **开发者流程**：代码/配置提交前必须新增变更记录，提交信息必须符合 Conventional Commits 并带 `Change-Doc:` trailer。
- **运行时**：无行为变化；仅 `package.json` 脚本增加，`prepare` 会在 `npm install` 时安装 Git 钩子。
- **部署**：CI 新增校验；Cloudflare 构建流程不变。
- **文档**：根目录旧文档被移动到 `docs/`，Git 历史保留（`git mv`）。如果外部有链接指向旧路径，需要更新。
- **未提交工作**：`app/page.tsx` 的 3D 改版仍在工作区，未被本次提交覆盖；其引用的 `/art1.jpg` 等资源缺失，见 `memory/open-questions.md`。

## 验证方式

- `npm run harness:verify`：结构、变更记录、技能、链接、密钥、索引全部通过。
- `npm run lint`：通过（`app/page.tsx` 有 1 个 `<img>` warning，非阻断）。
- `npm run typecheck`：通过。
- `npm run build`：**未通过**。本机 Node 20.18.0 下 Tailwind 4.3.5 依赖 ESM-only `magic-string@1.x`，报 `ERR_REQUIRE_ESM`；已记录为已知问题，CI 使用 Node 22，待验证。
- 在本仓库暂存区验证钩子：
  - 无变更记录的代码提交被 `pre-commit` 拒绝
  - 有变更记录但 scope 未覆盖时被拒绝
  - 提交信息缺 `Change-Doc:` trailer 时被 `commit-msg` 拒绝
  - 合规提交通过
- 本次提交本身通过全部钩子，作为端到端验证。

## 回滚方案

- 代码/文档：`git revert <本次提交 sha>`，一次性恢复根目录文档与删除新增目录。
- 钩子：`git config --unset core.hooksPath` 可立即停用本地钩子；或删除 `.githooks/`。
- CI：删除/禁用 `.github/workflows/ci.yml`。
- 无数据库、Storage、Cloudflare 线上变更，回滚不影响线上数据。
- 回滚后需通知协作者重新执行 `npm install`（`prepare` 会重新安装钩子）。

## 后续 / 待办

- 决定首页方向（服务端 Supabase 版 vs 3D 视觉版），补缺失图片或改数据源。
- 实施 [ADR-0004](../20-decisions/0004-env-only-supabase-config.md)：移除 Supabase 硬编码 fallback。
- 确认 Cloudflare 实际 Worker 域名并写入 `memory/current-state.md`。
- 补最小自动化测试（至少 Server Action 的纯函数/错误分支）。
