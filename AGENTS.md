# AGENTS.md

> 本文件是本仓库对所有 AI Agent 与开发者的**唯一入口**。
> 目标：任何人隔了几个月回来，仍能只靠仓库文件恢复上下文并安全继续。
> 如果不能遵守下面的“硬约束”，不要提交代码。

## 项目一句话

金花：面向独立艺术家的作品展示与投递平台（Next.js 15 + Supabase + Cloudflare Workers）。
当前是可运行的最小闭环：首页浏览、邮箱登录/注册、登录后上传单图。没有支付、订单、审核、小程序、App。

## 开始任何工作前

按顺序读：

1. [`memory/current-state.md`](memory/current-state.md) —— 现在是什么状态（含未提交改动与已知问题）
2. [`docs/README.md`](docs/README.md) —— 知识库导航
3. 与本任务相关的 runbook / ADR
4. 如果要做代码变更，加载技能 [`change-delivery`](.dsh/skills/change-delivery/SKILL.md)

遇到部署/白屏/权限问题，先加载 `incident-triage`、`deploy-cloudflare` 或 `supabase-ops`，不要凭记忆改。

## 硬约束（会被钩子强制）

1. **代码/配置变更必须有变更记录**
   - 路径：`docs/40-changes/YYYY-MM-DD-<slug>.md`
   - 必须与代码在**同一个提交**里
   - frontmatter：`title`、`date`、`status`、`author`、`scope`
   - 正文：`## 变更内容`、`## 原因`、`## 影响范围`、`## 验证方式`、`## 回滚方案`
   - `scope` 必须覆盖本次提交所有受管文件
2. **提交信息必须是 Conventional Commits**
   - `type(scope): subject`
   - 有受管文件时，正文必须有：`Change-Doc: docs/40-changes/<file>.md`
3. **提交前跑校验**
   - 最低：`npm run harness:verify`
   - 改了 TS/TSX：`npm run lint && npm run typecheck`
   - 改了构建/页面/服务端：`npm run build`，必要时 `npm run preview`
4. **更新知识库**
   - 操作变化 → runbook
   - 架构/选型变化 → ADR
   - 当前事实变化 → `memory/current-state.md`
   - 新教训 → `memory/lessons.md`
   - 改完运行 `npm run harness:index`
5. **禁止**
   - 提交 `.env.local`、`.dev.vars`、`.next`、`.open-next`、`.wrangler`
   - 把 `service_role` key 放进客户端/仓库/日志
   - `git push --force` 到 `main`（除非用户明确要求且已备份）
   - 用 `--no-verify` 绕过门禁来“先提交再说”
   - 覆盖工作区里别人的未提交改动（尤其 `app/page.tsx` 的 3D 改版）

## 当前工作区注意事项

`app/page.tsx` 有一份**未提交**的 3D 动效改版（客户端组件 + 本地 mock 图片），它引用的 `/art1.jpg`–`/art4.jpg` 不在 `public/`。
在用户明确决定首页方向前：

- 不要把它提交、不要删除、不要覆盖
- 不要基于它推断“线上已经是这个页面”
- 详见 [`memory/open-questions.md`](memory/open-questions.md) 第 1 条

## 常用命令

| 命令 | 作用 |
|---|---|
| `npm install` | 安装依赖并自动安装 Git 钩子（`prepare`） |
| `npm run dev` | 本地开发 |
| `npm run build` | 标准构建（需要 Node >= 20.19） |
| `npm run preview` | OpenNext 构建 + 本地 Workers 运行时 |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm run verify` | harness + lint + typecheck |
| `npm run harness:verify` | 只跑知识库/变更记录/技能/链接/密钥校验 |
| `npm run harness:index` | 重新生成变更记录索引 |
| `npm run harness:doctor` | 检查钩子、Node、依赖、环境文件 |
| `npm run harness:install` | 手动安装/修复 Git 钩子 |
| `npm run deploy` | OpenNext 构建 + `wrangler deploy` |

## 仓库地图

```text
app/                     页面、Server Actions、API
src/utils/supabase/      Supabase 客户端
docs/                    知识库（概览/Runbook/ADR/产品/变更/历史）
memory/                  当前状态、待决问题、经验教训
.dsh/skills/             DSH 项目技能
.harness/                校验脚本与配置
.githooks/               Git 钩子
.github/workflows/       CI
```

## 一次标准交付

```text
读 memory/current-state
  → 建 docs/40-changes/YYYY-MM-DD-*.md
  → 改代码
  → npm run verify（必要时 build/preview）
  → 更新 runbook / ADR / memory
  → npm run harness:index
  → git add <代码> <变更记录> docs/40-changes/README.md
  → git commit（pre-commit + commit-msg 自动校验）
  → git push（pre-push 再校验）
  → 部署并验证（如涉及线上）
```

## 遇到不确定

- 不要猜部署地址、密钥、线上状态；去 Dashboard / `wrangler tail` / Supabase 查。
- 不确定的结论写进 `memory/open-questions.md`，标注“待确认”。
- 发现文档与代码冲突：以代码为准修文档；若代码是错的，先修代码并写变更记录。
- 任何“看起来很奇怪”的历史决定，先看 `docs/20-decisions/`，不要直接推翻。
