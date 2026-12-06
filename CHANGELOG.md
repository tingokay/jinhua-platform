# Changelog

本文件记录“发生了什么”，详细说明在 `docs/40-changes/`。
Harness 建立前的提交没有变更记录，只能从 Git 历史追溯。

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。

## [Unreleased]

- 待定：首页方向（服务端 Supabase 版 vs 3D 视觉版）
- 待定：移除 Supabase 硬编码 fallback（ADR-0004）
- 待办：补作品详情页、最小自动化测试、确认 Cloudflare 正式域名

## [2026-12-06] Harness 工程框架

- 建立 `docs/` 知识库（概览 / Runbook / ADR / 产品 / 变更 / 历史）
- 新增 `memory/`（当前状态、待决问题、经验教训）
- 新增 `.dsh/skills/` 5 个项目技能
- 新增 pre-commit / commit-msg / pre-push 钩子与 CI
- 迁移根目录文档与 docx 到 `docs/90-history/`
- 详细：[docs/40-changes/2026-12-06-harness-bootstrap.md](docs/40-changes/2026-12-06-harness-bootstrap.md)

## [2026-12-03]

- 提高 Server Action 上传体积上限并加固上传错误处理（`62bb6b7`）
- 登录/上传在环境变量缺失时不再抛服务端异常（`69cc4ec`）
- 按金花展览页视觉重做首页、登录与上传页（`40e1d64`）

## [2026-12-02]

- 修复依赖冲突与 ESLint/TS 配置，兼容 Cloudflare 构建（`1c11980`）
- 依赖版本对齐；新增 `@eslint/eslintrc`；修正 Supabase server client 类型
- 详细：[docs/90-history/2026-12-02-dependency-recovery.md](docs/90-history/2026-12-02-dependency-recovery.md)

## [2026-11-30]

- 接入 OpenNext Cloudflare Workers 部署
- 按展览页视觉重做首页/登录/上传
- 上线复盘：[docs/90-history/2026-11-30-launch-retrospective.md](docs/90-history/2026-11-30-launch-retrospective.md)

## [2026-11-29]

- 修正 Supabase project ref（19 → 20 位）
- 首页/登录改为服务端访问 Supabase；新增上传页
- 新增 Netlify 缓存配置
- 事故记录：[docs/90-history/2026-11-29-incident-log.md](docs/90-history/2026-11-29-incident-log.md)
