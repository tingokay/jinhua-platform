# Harness 工程框架

> 目标：把“每次变更都要有说明、提交前必须校验”从口号变成可执行的 Git 钩子与 CI。
> 入口：[`AGENTS.md`](../AGENTS.md)　知识库：[`docs/README.md`](../docs/README.md)

## 组成

| 路径 | 作用 |
|---|---|
| `.harness/config.json` | 受管路径、必填字段/章节、密钥规则、大小上限、必需文件/脚本 |
| `.harness/scripts/lib.mjs` | 公共库：git、glob、frontmatter、链接、密钥、索引 |
| `.harness/scripts/pre-commit.mjs` | 提交前：变更记录 + scope + 密钥 + 大文件 |
| `.harness/scripts/commit-msg.mjs` | 提交信息：Conventional Commits + `Change-Doc:` trailer |
| `.harness/scripts/verify.mjs` | 全量：结构、变更记录、技能、链接、密钥、索引、脚本 |
| `.harness/scripts/index.mjs` | 生成 `docs/40-changes/README.md` 索引表 |
| `.harness/scripts/doctor.mjs` | 检查钩子、Node、环境文件、依赖 |
| `.harness/scripts/install-hooks.mjs` | 设置 `core.hooksPath=.githooks` 并 chmod |
| `.githooks/` | 实际钩子：`pre-commit`、`commit-msg`、`pre-push`、`_node.sh` |
| `.github/workflows/ci.yml` | CI：harness + lint + typecheck + build |

## 提交时发生什么

```text
git commit
  │
  ├─ .githooks/pre-commit
  │    ├─ 找出本次暂存的代码/配置文件
  │    ├─ 必须有 docs/40-changes/YYYY-MM-DD-*.md（同一次提交）
  │    ├─ frontmatter 完整、scope 覆盖所有受管文件
  │    ├─ 五个章节都有内容
  │    ├─ 暂存的新增行里没有高置信度密钥
  │    └─ 没有 >2MB 的文件
  │
  ├─ .githooks/commit-msg
  │    ├─ type(scope): subject
  │    └─ 有受管文件时必须有 Change-Doc: docs/40-changes/<file>.md
  │
  └─ 提交成功
        │
        └─ git push
              ├─ verify.mjs（全量）
              └─ eslint + tsc
```

## 什么需要变更记录

- **需要**：`app/`、`src/`、`package.json`、`next.config.ts`、`wrangler.jsonc`、`public/`、`.npmrc`、`.gitignore`、`.env.example` 等代码/配置。
- **不需要**：`docs/**`、`memory/**`、`.dsh/**`、`.harness/**`、`.githooks/**`、`.github/**`、根目录 `*.md`。
- 规则在 `.harness/config.json` 的 `exemptFromChangeRecord` 中，修改规则本身需要变更记录。

## 常用命令

```bash
npm run harness:install   # 手动安装/修复钩子（prepare 会自动跑）
npm run harness:doctor    # 检查环境与钩子
npm run harness:verify    # 全量校验
npm run harness:index     # 重新生成变更记录索引
npm run verify            # harness + lint + typecheck
```

## 绕过

设计上**没有**提供静默绕过。紧急情况下可用 `git commit --no-verify`，但：

- 必须在事后补变更记录并说明原因；
- 不得用于“先提交再修”；
- 不得用于跳过密钥/大文件检查。

## 新增规则

1. 改 `.harness/config.json` 或脚本。
2. 在临时仓库/临时分支验证正反例。
3. 写变更记录（这是代码/配置改动）。
4. 更新本文件与 `docs/20-decisions/0003-harness-engineering.md`（如果改变了流程）。
