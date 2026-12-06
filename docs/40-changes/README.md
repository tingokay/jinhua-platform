# 变更记录

> **强制规则**：任何代码或配置变更，必须在同一个提交里新增一条 `YYYY-MM-DD-<slug>.md`。
> 纯文档提交（只改 `docs/`、`memory/`、`*.md`）不需要额外记录，因为文档本身就是记录。
> 模板：[`TEMPLATE.md`](TEMPLATE.md)　校验：`npm run harness:verify`　索引：`npm run harness:index`

## 一条合格的变更记录

1. 文件名：`YYYY-MM-DD-<kebab-slug>.md`，日期与 frontmatter 的 `date` 一致。
2. frontmatter 必填：`title`、`date`、`status`、`author`、`scope`。
3. `scope` 必须覆盖本次提交里所有受管的代码/配置路径（支持 `*` / `**`）。
4. 正文必须包含五个一级章节：`变更内容`、`原因`、`影响范围`、`验证方式`、`回滚方案`。
5. 提交信息里带 trailer：`Change-Doc: docs/40-changes/<文件名>.md`。

## 索引

<!-- harness:changes:start -->
| 日期 | 变更 | 状态 |
|---|---|---|
| 2026-12-06 | [建立 Harness 工程框架：知识库、记忆、技能与提交门禁](2026-12-06-harness-bootstrap.md) | done |
<!-- harness:changes:end -->

## 历史变更（Harness 建立前）

Harness 建立之前的改动没有变更记录，只能从 Git 历史与 `docs/90-history/` 追溯。不要为了“补齐”而伪造记录。
